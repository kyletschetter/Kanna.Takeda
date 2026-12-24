// POST /api/admin/login — password path. Body: { password }.
// Sets the signed session cookie on success.
import { passwordOk, signSession, sessionCookie, json } from "../../_lib.js";

export async function onRequestPost({ request, env }) {
  const result = await passwordOk(request, env);
  if (!result.ok) {
    const status = result.error === "no password configured" ? 501 : result.error === "bad body" ? 400 : 401;
    return json({ error: result.error || "wrong password" }, { status });
  }
  const token = await signSession("kanna", env.SESSION_SECRET);
  return json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(token) } });
}