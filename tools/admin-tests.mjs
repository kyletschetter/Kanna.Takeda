// Isolated test suite for the admin panel's server side (Pages Functions) and
// the language toggle. No network, no GitHub, no wrangler: GitHub is never
// reached because every failing-path test stops before a commit, and the KV
// rate limiter is exercised with a fake binding. Real WebCrypto, real
// Request/Response (native in Node).
//
//   node tools/admin-tests.mjs
//
// Every test here is a regression test for a failure seen in the wild or a
// boundary the protocol names: empty input, bad types, unauthorized, forged
// cookies, brute force, traversal, magic bytes, size caps.

import {
  signSession,
  verifySession,
  hmacHex,
  passwordOk,
  originOk,
  rateLimit,
  inboxName,
  looksLikeImage,
  validateSite,
  MAX_UPLOAD_BYTES,
} from "../functions/_lib.js";
import { onRequestPost as loginPost } from "../functions/api/admin/login.js";
import { onRequestPut as contentPut } from "../functions/api/admin/content.js";
import { onRequestPost as imagePost } from "../functions/api/admin/image.js";
import { toggleTargets } from "../src/lib/lang.ts";
import { arrayMove } from "../src/lib/admin/reorder.ts";
import { readFile } from "node:fs/promises";

const SECRET = "test-secret-not-production";
const PW = "test-password";

let pass = 0;
let fail = 0;
async function t(name, fn) {
  try {
    await fn();
    pass++;
    console.log(`PASS  ${name}`);
  } catch (e) {
    fail++;
    console.log(`FAIL  ${name}  â€” ${e.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg || "assertion failed");
}
function eq(a, b, msg) {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(msg || `expected ${jb}, got ${ja}`);
}

const req = (url, init) => new Request("https://admin.example.test" + url, init);
const post = (url, body, headers = {}) =>
  req(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

// ---------- toggle targets (the JP trap, regression) ----------

await t("toggle: EN root", () => eq(toggleTargets("/", "/"), { en: "/", ja: "/jp/" }));
await t("toggle: JP root maps back", () => eq(toggleTargets("/jp/", "/"), { en: "/", ja: "/jp/" }));
await t("toggle: EN page under subpath base", () =>
  eq(toggleTargets("/work/", "/Kanna.Takeda"), { en: "/Kanna.Takeda/work/", ja: "/Kanna.Takeda/jp/work/" }));
await t("toggle: JP deep page maps back (the trap)", () =>
  eq(toggleTargets("/jp/work/characters/valentine-unicorn/", "/Kanna.Takeda"), {
    en: "/Kanna.Takeda/work/characters/valentine-unicorn/",
    ja: "/Kanna.Takeda/jp/work/characters/valentine-unicorn/",
  }));
await t("toggle: bare /jp without slash", () => eq(toggleTargets("/jp", "/"), { en: "/", ja: "/jp/" }));

// ---------- sessions ----------

await t("session: sign/verify round trip", async () => {
  const tok = await signSession("kanna", SECRET);
  const s = await verifySession(tok, SECRET);
  eq(s?.user, "kanna");
});
await t("session: tampered mac rejected", async () => {
  const tok = await signSession("kanna", SECRET);
  const bad = tok.slice(0, -4) + "dead";
  eq(await verifySession(bad, SECRET), null);
});
await t("session: forged expired token with valid mac rejected", async () => {
  const exp = Math.floor(Date.now() / 1000) - 10;
  const mac = await hmacHex(SECRET, `kt-admin:${exp}:kanna`);
  eq(await verifySession(`${exp}.kanna.${mac}`, SECRET), null);
});
await t("session: garbage and empty rejected", async () => {
  eq(await verifySession("", SECRET), null);
  eq(await verifySession("junk", SECRET), null);
  eq(await verifySession("a.b", SECRET), null);
});

// ---------- password ----------

const envPw = { SESSION_SECRET: SECRET, ADMIN_PASSWORD: PW };
await t("password: correct", async () => {
  const r = await passwordOk(post("/api/admin/login", { password: PW }), envPw);
  eq(r.ok, true);
});
await t("password: wrong", async () => {
  const r = await passwordOk(post("/api/admin/login", { password: "nope" }), envPw);
  eq(r.ok, false);
});
await t("password: empty body", async () => {
  const r = await passwordOk(req("/api/admin/login", { method: "POST" }), envPw);
  eq(r.error, "bad body");
});
await t("password: nothing configured", async () => {
  const r = await passwordOk(post("/api/admin/login", { password: PW }), { SESSION_SECRET: SECRET });
  eq(r.error, "no password configured");
});
await t("password: hash form accepts", async () => {
  const dig = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kt-admin-v1:" + PW));
  const hex = [...new Uint8Array(dig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await passwordOk(post("/api/admin/login", { password: PW }), { SESSION_SECRET: SECRET, ADMIN_PASSWORD_HASH: hex });
  eq(r.ok, true);
});

// ---------- origin / CSRF ----------

await t("origin: absent allowed (non-browser)", () => eq(originOk(req("/x", { method: "POST" })), true));
await t("origin: same host allowed", () => eq(originOk(req("/x", { method: "POST", headers: { Origin: "https://admin.example.test" } })), true));
await t("origin: foreign host blocked", () => eq(originOk(req("/x", { method: "POST", headers: { Origin: "https://evil.test" } })), false));
await t("origin: garbage blocked", () => eq(originOk(req("/x", { method: "POST", headers: { Origin: "not a url" } })), false));
await t("login: cross-origin 403", async () => {
  const r = await loginPost({ request: post("/api/admin/login", { password: PW }, { Origin: "https://evil.test" }), env: envPw });
  eq(r.status, 403);
});

// ---------- rate limiting ----------

await t("ratelimit: memory path counts to the limit", async () => {
  const env = { SESSION_SECRET: SECRET };
  const k = `rl:test:${Math.random()}`;
  let last;
  for (let i = 0; i < 3; i++) last = await rateLimit(env, k, 3, 60_000);
  eq(last.ok, true);
  const over = await rateLimit(env, k, 3, 60_000);
  eq(over.ok, false);
});
await t("ratelimit: separate keys independent", async () => {
  const env = {};
  const k = Math.random();
  await rateLimit(env, `rl:a${k}`, 1, 60_000);
  await rateLimit(env, `rl:a${k}`, 1, 60_000);
  const other = await rateLimit(env, `rl:b${k}`, 1, 60_000);
  eq(other.ok, true);
});
await t("ratelimit: KV binding used when present", async () => {
  const store = new Map();
  const kv = {
    get: async (k) => store.get(k) ?? null,
    put: async (k, v) => void store.set(k, v),
  };
  const env = { ADMIN_KV: kv };
  const k = "rl:kv";
  const a = await rateLimit(env, k, 2, 60_000);
  const b = await rateLimit(env, k, 2, 60_000);
  const c = await rateLimit(env, k, 2, 60_000);
  eq([a.ok, b.ok, c.ok], [true, true, false]);
  assert(store.has(k), "KV should hold the counter");
});
await t("ratelimit: broken KV falls back to memory", async () => {
  const kv = { get: async () => { throw new Error("kv down"); }, put: async () => { throw new Error("kv down"); } };
  const env = { ADMIN_KV: kv };
  const k = `rl:fb:${Math.random()}`;
  await rateLimit(env, k, 5, 60_000);
  const r = await rateLimit(env, k, 5, 60_000);
  eq(r.ok, true);
});
await t("login: 11th wrong password is 429", async () => {
  const env = { SESSION_SECRET: SECRET, ADMIN_PASSWORD: PW };
  const ip = "203.0.113.9";
  let last;
  for (let i = 0; i < 11; i++) {
    last = await loginPost({ request: post("/api/admin/login", { password: "wrong" }, { "CF-Connecting-IP": ip }), env });
  }
  eq(last.status, 429);
});

// ---------- upload validation ----------

await t("inboxName: slugs and lowercases", () => eq(inboxName("My Photo (Final).JPG"), { name: "my-photo-final.jpg", slug: "my-photo-final", ext: "jpg" }));
await t("inboxName: traversal neutralized", () => {
  const r = inboxName("../../etc/passwd.png");
  eq(r.name, "etc-passwd.png");
});
await t("inboxName: bad extension rejected", () => assert(inboxName("shell.gif").error, "gif should fail"));
await t("inboxName: no usable characters rejected", () => assert(inboxName("---.png").error, "empty slug should fail"));
await t("magic bytes: JPEG accepted", () => {
  const b64 = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]).toString("base64");
  eq(looksLikeImage(b64), true);
});
await t("magic bytes: PNG accepted", () => {
  const b64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]).toString("base64");
  eq(looksLikeImage(b64), true);
});
await t("magic bytes: zip named .jpg rejected", () => {
  const b64 = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00, 0x08, 0x00]).toString("base64");
  eq(looksLikeImage(b64), false);
});
await t("magic bytes: garbage rejected", () => eq(looksLikeImage("AAAA"), false));
await t("image handler: non-image 400 before any GitHub call", async () => {
  const env = { SESSION_SECRET: SECRET };
  const tok = await signSession("kanna", SECRET);
  const r = await imagePost({
    request: post("/api/admin/image", { env: "dev", name: "x.jpg", data: Buffer.from("hello world, not an image").toString("base64") }, { Cookie: `kt_admin=${tok}` }),
    env,
  });
  eq(r.status, 400);
  const body = await r.json();
  assert(/not a JPEG or PNG/.test(body.error), body.error);
});
await t("image handler: oversize rejected before magic bytes", async () => {
  const env = { SESSION_SECRET: SECRET };
  const tok = await signSession("kanna", SECRET);
  const huge = "A".repeat(Math.ceil((MAX_UPLOAD_BYTES * 4) / 3) + 10);
  const r = await imagePost({
    request: post("/api/admin/image", { env: "dev", name: "x.jpg", data: huge }, { Cookie: `kt_admin=${tok}` }),
    env,
  });
  eq(r.status, 400);
  const body = await r.json();
  assert(/20MB/.test(body.error), body.error);
});
await t("image handler: unauthorized 401", async () => {
  const r = await imagePost({ request: post("/api/admin/image", { env: "dev", name: "x.jpg", data: "AAAA" }), env: { SESSION_SECRET: SECRET } });
  eq(r.status, 401);
});

// ---------- site validation ----------

const site = JSON.parse(await readFile(new URL("../src/content/site.json", import.meta.url), "utf8"));
const clone = () => JSON.parse(JSON.stringify(site));

await t("validate: real site.json passes", () => eq(validateSite(site), null));
await t("validate: array root rejected", () => assert(validateSite([]), "array should fail"));
await t("validate: bad tint", () => {
  const j = clone();
  j.series[0].tint = "mauve";
  assert(/tint/.test(validateSite(j)));
});
await t("validate: orphan work series", () => {
  const j = clone();
  j.work[0].series = "ghost-series";
  assert(/does not exist/.test(validateSite(j)));
});
await t("validate: duplicate series slug", () => {
  const j = clone();
  j.series.push({ ...j.series[0] });
  assert(/duplicate series slug/.test(validateSite(j)));
});
await t("validate: traversal image path", () => {
  const j = clone();
  j.work[0].image = "images/works/../../secret.jpg";
  assert(/image path/.test(validateSite(j)));
});
await t("validate: http storeUrl", () => {
  const j = clone();
  j.commerce.storeUrl = "http://payhip.com/x";
  assert(/https/.test(validateSite(j)));
});
await t("validate: bad backend", () => {
  const j = clone();
  j.commerce.backend = "woocommerce";
  assert(/backend/.test(validateSite(j)));
});
await t("validate: bad note date", () => {
  const j = clone();
  j.notes[0].date = "22-12-2026";
  assert(/date/.test(validateSite(j)));
});
await t("validate: products not an array", () => {
  const j = clone();
  j.products = "none";
  assert(/products must be an array/.test(validateSite(j)));
});
await t("validate: item cap", () => {
  const j = clone();
  j.notes = Array.from({ length: 501 }, (_, i) => ({ ...j.notes[0], slug: `note-${i}` }));
  assert(/exceeds/.test(validateSite(j)));
});
await t("validate: missing ja half", () => {
  const j = clone();
  j.work[0].title = { en: "x" };
  assert(/en and ja/.test(validateSite(j)));
});

// ---------- content PUT boundary ----------

await t("content PUT: invalid json 400 before any GitHub call", async () => {
  const env = { SESSION_SECRET: SECRET };
  const tok = await signSession("kanna", SECRET);
  const j = clone();
  j.commerce.backend = "woocommerce";
  const r = await contentPut({
    request: post("/api/admin/content", { env: "dev", json: j }, { Cookie: `kt_admin=${tok}` }),
    env,
  });
  eq(r.status, 400);
});
await t("content PUT: unknown env 400", async () => {
  const env = { SESSION_SECRET: SECRET };
  const tok = await signSession("kanna", SECRET);
  const r = await contentPut({
    request: post("/api/admin/content", { env: "staging", json: clone() }, { Cookie: `kt_admin=${tok}` }),
    env,
  });
  eq(r.status, 400);
});

// ---------- reorder core (admin client) ----------

await t("arrayMove moves an item down", () => {
  eq(arrayMove(["a", "b", "c", "d"], 0, 2), ["b", "c", "a", "d"]);
});
await t("arrayMove moves an item up", () => {
  eq(arrayMove(["a", "b", "c", "d"], 3, 1), ["a", "d", "b", "c"]);
});
await t("arrayMove same index is a no-op", () => {
  eq(arrayMove(["a", "b", "c"], 1, 1), ["a", "b", "c"]);
});
await t("arrayMove clamps out-of-range targets", () => {
  eq(arrayMove(["a", "b", "c"], 0, 9), ["b", "c", "a"]);
  eq(arrayMove(["a", "b", "c"], 2, -4), ["c", "a", "b"]);
});
await t("arrayMove ignores a bad source index", () => {
  eq(arrayMove(["a", "b"], 5, 0), ["a", "b"]);
  eq(arrayMove(["a", "b"], -1, 1), ["a", "b"]);
});
await t("arrayMove does not mutate the source list", () => {
  const src = ["a", "b", "c"];
  arrayMove(src, 0, 2);
  eq(src, ["a", "b", "c"]);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);