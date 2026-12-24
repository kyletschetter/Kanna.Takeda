// POST /api/admin/logout — clears the session cookie.
import { clearSessionCookie, originGuard, clientIp, rateLimit, tooMany, json, LIMITS } from "../../_lib.js";

export async function onRequestPost({ request, env }) {
  const bad = originGuard(request);
  if (bad) return bad;
  const rate = await rateLimit(env, `rl:logout:${clientIp(request)}`, LIMITS.logout.limit, LIMITS.logout.windowMs);
  if (!rate.ok) return tooMany(rate);
  return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}