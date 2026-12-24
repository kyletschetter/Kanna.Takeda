// GET /api/admin/github/callback — exchange the code, check the login against
// ADMIN_GITHUB_LOGINS (comma-separated; required), set the session cookie.
import {
  getCookie,
  OAUTH_COOKIE,
  signSession,
  sessionCookie,
  clearSessionCookie,
  ghJson,
  json,
} from "../../../_lib.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const want = getCookie(request, OAUTH_COOKIE);
  const clear = { "Set-Cookie": `${OAUTH_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` };
  const back = (target) => new Response(null, { status: 302, headers: { Location: target, ...clear } });

  if (!code || !state || !want || state !== want) return back("/admin?err=oauth-state");
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return back("/admin?err=oauth-config");

  let token;
  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "kt-admin" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/admin/github/callback`,
      }),
    });
    token = (await r.json()).access_token;
  } catch {
    return back("/admin?err=oauth-exchange");
  }
  if (!token) return back("/admin?err=oauth-exchange");

  let login;
  try {
    const user = await ghJson(env, "/user", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "kt-admin" },
    });
    login = user.login;
  } catch {
    return back("/admin?err=oauth-user");
  }

  const allow = (env.ADMIN_GITHUB_LOGINS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (allow.length && !allow.includes(String(login).toLowerCase())) return back("/admin?err=oauth-allowlist");

  const session = await signSession(String(login), env.SESSION_SECRET);
  return back("/admin");
}