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

export async function hmacHex(secret, data) {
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

// ---------- Request guards ----------

// CSRF: browsers send Origin on every cross- AND same-origin POST/PUT;
// non-browser clients (curl, smoke tests) omit it. When present it must match
// the request host. SameSite=Lax already blocks cross-site cookie sends on
// unsafe methods; this is the second lock.
export function originOk(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export function originGuard(request) {
  return originOk(request) ? null : json({ error: "origin mismatch" }, { status: 403 });
}

export function clientIp(request) {
  const fwd = request.headers.get("X-Forwarded-For");
  return (
    request.headers.get("CF-Connecting-IP") ||
    (fwd ? fwd.split(",")[0].trim() : "") ||
    "local"
  );
}

// ---------- Rate limiting ----------
// KV binding ADMIN_KV when present (shared across isolates in production);
// a per-isolate Map otherwise (local dev, or a broken binding). Windowed
// counters: key -> { n, reset }.

const memBuckets = new Map();

export async function rateLimit(env, key, limit, windowMs) {
  const now = Date.now();
  if (env.ADMIN_KV && typeof env.ADMIN_KV.get === "function") {
    try {
      const raw = await env.ADMIN_KV.get(key);
      const b = raw ? JSON.parse(raw) : { n: 0, reset: now + windowMs };
      if (!b || typeof b.n !== "number" || now > b.reset) {
        b.n = 0;
        b.reset = now + windowMs;
      }
      b.n += 1;
      await env.ADMIN_KV.put(key, JSON.stringify(b), {
        expirationTtl: Math.ceil(windowMs / 1000) + 60,
      });
      return { ok: b.n <= limit, remaining: Math.max(0, limit - b.n), reset: b.reset };
    } catch {
      // broken binding or KV hiccup: fall through to memory
    }
  }
  let b = memBuckets.get(key);
  if (!b || now > b.reset) {
    b = { n: 0, reset: now + windowMs };
    memBuckets.set(key, b);
  }
  b.n += 1;
  return { ok: b.n <= limit, remaining: Math.max(0, limit - b.n), reset: b.reset };
}

export function tooMany(rate) {
  return json(
    { error: "too many requests" },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, Math.ceil((rate.reset - Date.now()) / 1000))),
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    }
  );
}

// Limits (per IP): login is the brute-force target; writes are human-paced.
export const LIMITS = {
  login: { limit: 10, windowMs: 15 * 60 * 1000 },
  content: { limit: 60, windowMs: 10 * 60 * 1000 },
  image: { limit: 30, windowMs: 10 * 60 * 1000 },
  promote: { limit: 20, windowMs: 10 * 60 * 1000 },
  logout: { limit: 60, windowMs: 10 * 60 * 1000 },
  session: { limit: 120, windowMs: 10 * 60 * 1000 },
};

// ---------- Upload validation ----------

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

// Magic bytes, not the extension: JPEG starts FF D8 FF, PNG starts 89 50 4E 47.
export function looksLikeImage(b64) {
  try {
    const bin = atob(b64.slice(0, 16));
    const c0 = bin.charCodeAt(0);
    const c1 = bin.charCodeAt(1);
    const c2 = bin.charCodeAt(2);
    if (c0 === 0xff && c1 === 0xd8 && c2 === 0xff) return true; // JPEG
    // PNG: 89 50 4E 47 — the 0x89 byte is char 0, so the letters start at 1.
    if (c0 === 0x89 && bin.slice(1, 4) === "PNG") return true;
  } catch {
    // bad base64 -> not an image
  }
  return false;
}

// Slug an upload filename: keep .jpg/.jpeg/.png, lowercase, dashes only.
export function inboxName(raw) {
  const name = String(raw || "upload.jpg");
  const m = name.match(/^(.*)\.(jpe?g|png)$/i);
  if (!m) return { error: "name must end in .jpg or .png" };
  const slug = m[1].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  if (!slug) return { error: "name has no usable characters" };
  const ext = m[2].toLowerCase() === "png" ? "png" : "jpg";
  return { name: `${slug}.${ext}`, slug, ext };
}

// ---------- Site content validation ----------
// The admin PUT is the only write path into the repo; everything it commits
// gets rebuilt and served, so the boundary validates the whole shape.

const TINTS = new Set(["lilac", "butter", "sky", "petal"]);
const BACKENDS = new Set(["payhip", "ecwid", "kofi", "none"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_RE = /^(images|raw)\/[a-z0-9-]+\/[a-z0-9-]+\.(jpe?g|png|webp|avif)$/i;
const MAX_JSON_CHARS = 2 * 1024 * 1024;
const MAX_ITEMS = 500;

const isStr = (v, max = 20000) => typeof v === "string" && v.length <= max;
const isPair = (v) => Boolean(v) && typeof v === "object" && isStr(v.en) && isStr(v.ja);
const isStrings = (v) => Array.isArray(v) && v.length <= 100 && v.every((s) => isStr(s, 4000));
const isPairLines = (v) => Boolean(v) && typeof v === "object" && isStrings(v.en) && isStrings(v.ja);
const isTint = (v) => TINTS.has(v);
const isSlug = (v) => typeof v === "string" && SLUG_RE.test(v);
const isImageRef = (v) => v === undefined || v === "" || (typeof v === "string" && IMAGE_RE.test(v));

export function validateSite(json) {
  if (!json || typeof json !== "object" || Array.isArray(json)) return "json must be an object";
  if (JSON.stringify(json).length > MAX_JSON_CHARS) return "json too large";
  const c = json.commerce;
  if (!c || typeof c !== "object") return "commerce must be an object";
  if (!BACKENDS.has(c.backend)) return "commerce.backend must be payhip, ecwid, kofi or none";
  if (!isStr(c.storeUrl, 500)) return "commerce.storeUrl must be a string";
  if (c.storeUrl && !/^https:\/\//.test(c.storeUrl)) return "commerce.storeUrl must be https";
  for (const key of ["series", "work", "products", "notes"]) {
    if (!Array.isArray(json[key])) return `${key} must be an array`;
    if (json[key].length > MAX_ITEMS) return `${key} exceeds ${MAX_ITEMS} items`;
  }
  const seriesSlugs = new Set();
  for (const s of json.series) {
    if (!isSlug(s?.slug)) return "series slug must be lowercase-dashed";
    if (seriesSlugs.has(s.slug)) return `duplicate series slug ${s.slug}`;
    seriesSlugs.add(s.slug);
    if (!isPair(s.title)) return `series ${s.slug}: title must have en and ja`;
    if (!isPair(s.blurb)) return `series ${s.slug}: blurb must have en and ja`;
    if (!isTint(s.tint)) return `series ${s.slug}: tint must be lilac, butter, sky or petal`;
  }
  for (const w of json.work) {
    if (!isSlug(w?.slug)) return "work slug must be lowercase-dashed";
    if (!seriesSlugs.has(w.series)) return `work ${w.slug}: series "${w.series}" does not exist`;
    if (!isPair(w.title)) return `work ${w.slug}: title must have en and ja`;
    if (!isStr(w.year, 10)) return `work ${w.slug}: year must be a short string`;
    if (!isPair(w.role)) return `work ${w.slug}: role must have en and ja`;
    if (!isPair(w.client)) return `work ${w.slug}: client must have en and ja`;
    if (!isPairLines(w.story)) return `work ${w.slug}: story must have en and ja arrays`;
    if (!isTint(w.tint)) return `work ${w.slug}: tint invalid`;
    if (!isPair(w.alt)) return `work ${w.slug}: alt must have en and ja`;
    if (!isImageRef(w.image)) return `work ${w.slug}: image path invalid`;
  }
  const productSlugs = new Set();
  for (const p of json.products) {
    if (!isSlug(p?.slug)) return "product slug must be lowercase-dashed";
    if (productSlugs.has(p.slug)) return `duplicate product slug ${p.slug}`;
    productSlugs.add(p.slug);
    if (!isPair(p.name)) return `product ${p.slug}: name must have en and ja`;
    if (!isStr(p.jpy, 20)) return `product ${p.slug}: jpy must be a short string`;
    if (!isStr(p.usd, 20)) return `product ${p.slug}: usd must be a short string`;
    if (!isTint(p.tint)) return `product ${p.slug}: tint invalid`;
    if (!isPair(p.description)) return `product ${p.slug}: description must have en and ja`;
    if (!isPairLines(p.sizes)) return `product ${p.slug}: sizes must have en and ja arrays`;
    if (!isPair(p.materials)) return `product ${p.slug}: materials must have en and ja`;
    if (!isPair(p.shipping)) return `product ${p.slug}: shipping must have en and ja`;
    if (!isPair(p.alt)) return `product ${p.slug}: alt must have en and ja`;
    if (!isImageRef(p.image)) return `product ${p.slug}: image path invalid`;
    if (!isStr(p.commerceId, 100)) return `product ${p.slug}: commerceId must be a short string`;
  }
  for (const n of json.notes) {
    if (!isSlug(n?.slug)) return "note slug must be lowercase-dashed";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(n.date || ""))) return `note ${n.slug}: date must be YYYY-MM-DD`;
    if (!isPair(n.category)) return `note ${n.slug}: category must have en and ja`;
    if (!isPair(n.title)) return `note ${n.slug}: title must have en and ja`;
    if (!isPair(n.excerpt)) return `note ${n.slug}: excerpt must have en and ja`;
    if (!isPairLines(n.body)) return `note ${n.slug}: body must have en and ja arrays`;
    if (!isTint(n.tint)) return `note ${n.slug}: tint invalid`;
  }
  return null;
}