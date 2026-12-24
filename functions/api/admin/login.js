// POST /api/admin/login — password path. Body: { password }.
// Sets the signed session cookie on success.
// Guards: Origin check (CSRF), per-IP rate limit (brute force), timing-safe
// password compare inside _lib.
import {
  passwordOk,
  signSession,
  sessionCookie,
  originGuard,
  clientIp,
  rateLimit,
  tooMany,
  json,
  LIMITS,
} from "../../_lib.js";

export async function onRequestPost({ request, env }) {
  const bad = originGuard(request);
  if (bad) return bad;
  const rate = await rateLimit(env, `rl:login:${clientIp(request)}`, LIMITS.login.limit, LIMITS.login.windowMs);
  if (!rate.ok) return tooMany(rate);
  const result = await passwordOk(request, env);
  if (!result.ok) {
    const status = result.error === "no password configured" ? 501 : result.error === "bad body" ? 400 : 401;
    return json({ error: result.error || "wrong password" }, { status });
  }
  const token = await signSession("kanna", env.SESSION_SECRET);
  return json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(token) } });
}