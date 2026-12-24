// GET /api/admin/github/start — begin GitHub OAuth. State goes in a short-lived
// httpOnly cookie; the callback verifies it.
import { githubEnabled, randomHex, json } from "../../../_lib.js";

export async function onRequestGet({ request, env }) {
  if (!githubEnabled(env)) return json({ error: "GitHub sign-in is not configured" }, { status: 501 });
  const state = randomHex(16);
  const origin = new URL(request.url).origin;
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${origin}/api/admin/github/callback`);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "Set-Cookie": `kt_oauth_state=${state}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}