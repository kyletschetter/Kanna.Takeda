// Smoke test for the admin Pages Functions, run directly in Node (Workers globals
// are native there: Request, Response, fetch, crypto.subtle). Exercises auth +
// the content read path against the real GitHub API. The write path (PUT) is
// tested last and needs the dev branch to exist.
//
//   $env:GH_TOKEN = gh auth token
//   node tools/admin-smoke.mjs          # auth + read
//   node tools/admin-smoke.mjs --put    # also PUT identical JSON to dev
//
// Never prints the token. The password here is test-only; production uses the
// Cloudflare secrets.

import { onRequestGet as sessionGet } from "../functions/api/admin/session.js";
import { onRequestPost as loginPost } from "../functions/api/admin/login.js";
import { onRequestGet as contentGet, onRequestPut as contentPut } from "../functions/api/admin/content.js";
import { signSession } from "../functions/_lib.js";

const ORIGIN = "https://admin.example.test";
const TOKEN = process.env.GH_TOKEN;
if (!TOKEN) {
  console.error("set GH_TOKEN (e.g. $env:GH_TOKEN = gh auth token)");
  process.exit(2);
}
// Test fixture, not a production secret: override with SMOKE_SESSION_SECRET.
const SMOKE_SECRET = process.env.SMOKE_SESSION_SECRET || "smoke-test-secret-not-production";

const env = {
  GITHUB_TOKEN: TOKEN,
  SESSION_SECRET: SMOKE_SECRET,
  ADMIN_PASSWORD: "smoke-test-password",
  ADMIN_GITHUB_LOGINS: "kyletschetter",
  GITHUB_OWNER: "kyletschetter",
  GITHUB_REPO: "Kanna.Takeda",
};

const req = (path, init) => new Request(ORIGIN + path, init);
const cookieOf = (r) => (r.headers.getSetCookie ? r.headers.getSetCookie()[0] : r.headers.get("Set-Cookie")).split(";")[0];
const j = (r) => r.json();

let pass = 0;
let fail = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  ok ? pass++ : fail++;
}

// 1. session, no cookie -> not authed
{
  const r = await sessionGet({ request: req("/api/admin/session"), env });
  const d = await j(r);
  check("session (anonymous)", d.authed === false, `authed=${d.authed}`);
}

// 2. login, wrong password -> 401
{
  const r = await loginPost({ request: req("/api/admin/login", { method: "POST", body: JSON.stringify({ password: "wrong" }) }), env });
  check("login (wrong password)", r.status === 401, `status=${r.status}`);
}

// 3. login, right password -> ok + cookie
let cookie = "";
{
  const r = await loginPost({ request: req("/api/admin/login", { method: "POST", body: JSON.stringify({ password: "smoke-test-password" }) }), env });
  const d = await j(r);
  cookie = cookieOf(r);
  check("login (correct password)", d.ok === true && cookie.startsWith("kt_admin="), cookie.slice(0, 24) + "…");
}

// 4. session with cookie -> authed
{
  const r = await sessionGet({ request: req("/api/admin/session", { headers: { Cookie: cookie } }), env });
  const d = await j(r);
  check("session (cookie)", d.authed === true && d.user === "kanna", `user=${d.user}`);
}

// 5. tampered cookie -> not authed
{
  const r = await sessionGet({ request: req("/api/admin/session", { headers: { Cookie: "kt_admin=9999999999.kanna.deadbeef" } }), env });
  const d = await j(r);
  check("session (tampered cookie)", d.authed === false);
}

// 6. content GET on main -> the real site.json
let mainJson = null;
{
  const r = await contentGet({ request: req("/api/admin/content?env=prod", { headers: { Cookie: cookie } }), env });
  const d = await j(r);
  mainJson = d.json;
  check(
    "content GET (prod)",
    r.status === 200 && d.json?.work?.length === 9 && d.json?.commerce?.backend === "payhip",
    `works=${d.json?.work?.length} products=${d.json?.products?.length} notes=${d.json?.notes?.length}`
  );
}

// 7. content GET without auth -> 401
{
  const r = await contentGet({ request: req("/api/admin/content?env=prod"), env });
  check("content GET (no auth)", r.status === 401, `status=${r.status}`);
}

// 8. optional: PUT identical JSON to dev (proves the write path; needs the branch)
if (process.argv.includes("--put")) {
  const r = await contentPut({
    request: req("/api/admin/content", {
      method: "PUT",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ env: "dev", json: mainJson, message: "admin: smoke test (identical content)" }),
    }),
    env,
  });
  const d = await j(r);
  check("content PUT (dev, identical)", d.ok === true, `sha=${String(d.sha).slice(0, 8)}${d.error ? " err=" + d.error : ""}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);