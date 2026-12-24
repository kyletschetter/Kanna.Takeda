// Shared helpers for the /admin Pages Functions (Cloudflare Pages).
// Files starting with _ are not routes; they are importable modules.
//
// Auth model: one signed cookie covers both login paths —
//   password  (ADMIN_PASSWORD secret, or ADMIN_PASSWORD_HASH for the strict route)
//   GitHub    (OAuth app, login must be in ADMIN_GITHUB_LOGINS)
// Writes go to GitHub through the Git Blobs/Trees/Commits API so images up to
// tens of MB commit fine (the Contents API caps at 1MB).

export const REPO_OWNER = "kyletschetter";
export const REPO_NAME = "Kanna.Takeda";
export const CONTENT_PATH = "src/content/site.json";
export const INBOX_DIR = "raw/inbox";
export const IMAGES_DIR = "public/images/works";
export const BRANCH = { dev: "dev", prod: "main" };
export const COOKIE = "kt_admin";
export const OAUTH_COOKIE = "kt_oauth_state";
export const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days
const GH_API = "https://api.github.com";

const REPO = `${REPO_OWNER}/${REPO_NAME}`;

// ---------- GitHub ----------

export async function gh(env, path, init = {}) {
  return fetch(GH_API + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "kt-admin",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
  });
}

export async function ghJson(env, path, init = {}) {
  const r = await gh(env, path, init);
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`GitHub ${init.method || "GET"} ${path} -> ${r.status}: ${body.slice(0, 300)}`);
  }
  return r.json();
}

// UTF-8-safe base64 (Workers have no Buffer).
export function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function b64decode(b64) {
  const clean = b64.replace(/\s/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// Commit one file to a branch via blobs -> tree -> commit -> ref, with one
// retry on a non-fast-forward race.
export async function commitFile(env, branch, path, base64Content, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const head = await ghJson(env, `/repos/${REPO}/git/ref/heads/${branch}`);
    const headSha = head.object.sha;
    const commit = await ghJson(env, `/repos/${REPO}/git/commits/${headSha}`);
    const blob = await ghJson(env, `/repos/${REPO}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({ content: base64Content, encoding: "base64" }),
    });
    const tree = await ghJson(env, `/repos/${REPO}/git/trees`, {
      method: "POST",
      body: JSON.stringify({
        base_tree: commit.tree.sha,
        tree: [{ path, mode: "100644", type: "blob", sha: blob.sha }],
      }),
    });
    const newCommit = await ghJson(env, `/repos/${REPO}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message, tree: tree.sha, parents: [headSha] }),
    });
    const ref = await gh(env, `/repos/${REPO}/git/refs/heads/${branch}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: newCommit.sha }),
    });
    if (ref.ok) return newCommit.sha;
    if (ref.status === 409 || ref.status === 422) continue; // race; rebuild on fresh head
    const body = await ref.text();
    throw new Error(`ref update ${branch} -> ${ref.status}: ${body.slice(0, 300)}`);
  }
  throw new Error(`ref update ${branch}: lost the race twice`);
}

// Read a file (Contents API is fine for reads under 1MB; site.json is ~30KB).
export async function readFile(env, branch, path) {
  const data = await ghJson(env, `/repos/${REPO}/contents/${path}?ref=${encodeURIComponent(branch)}`);
  return { content: b64decode(data.content), sha: data.sha };
}

// List a directory; missing dir -> [].
export async function listDir(env, branch, dir) {
  try {
    const entries = await ghJson(env, `/repos/${REPO}/contents/${dir}?ref=${encodeURIComponent(branch)}`);
    return Array.isArray(entries) ? entries.map((e) => e.name) : [];
  } catch (e) {
    if (String(e.message).includes("-> 404")) return [];
    throw e;
  }
}

// ---------- Sessions ----------

async function hmacHex(secret, data) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(str) {
  const dig = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Token format: `${exp}.${user}.${mac}` with mac over `kt-admin:${exp}:${user}`.
export async function signSession(user, secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const mac = await hmacHex(secret, `kt-admin:${exp}:${user}`);
  return `${exp}.${user}.${mac}`;
}

export async function verifySession(value, secret) {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [expStr, user, mac] = parts;
  const exp = Number(expStr);
  if (!exp || exp < Math.floor(Date.now() / 1000) || !user) return null;
  const want = await hmacHex(secret, `kt-admin:${expStr}:${user}`);
  if (want.length !== mac.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ mac.charCodeAt(i);
  return diff === 0 ? { user, exp } : null;
}

export function sessionCookie(value, maxAge = SESSION_TTL) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

// ---------- Response helpers ----------

export function json(body, init = {}) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json; charset=utf-8", ...(init.headers || {}) },
  });
}

export function unauthorized() {
  return json({ error: "not signed in" }, { status: 401 });
}

export function requireAuth(request, env) {
  const secret = env.SESSION_SECRET;
  if (!secret) return Promise.resolve({ error: "SESSION_SECRET is not set" });
  return verifySession(getCookie(request, COOKIE), secret).then((s) => (s ? { session: s } : { error: "not signed in" }));
}

// ---------- Password ----------

export async function passwordOk(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { ok: false, error: "bad body" };
  }
  const password = String(body.password ?? "");
  if (!password) return { ok: false, error: "password required" };
  if (env.ADMIN_PASSWORD_HASH) {
    const got = await sha256Hex("kt-admin-v1:" + password);
    return { ok: got === env.ADMIN_PASSWORD_HASH };
  }
  if (env.ADMIN_PASSWORD) {
    if (password.length !== env.ADMIN_PASSWORD.length) return { ok: false };
    let diff = 0;
    for (let i = 0; i < password.length; i++) diff |= password.charCodeAt(i) ^ env.ADMIN_PASSWORD.charCodeAt(i);
    return { ok: diff === 0 };
  }
  return { ok: false, error: "no password configured" };
}

export function githubEnabled(env) {
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
}

export function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}