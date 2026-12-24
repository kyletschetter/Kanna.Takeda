// GET /api/admin/session — who is signed in, and what the panel may offer.
import { requireAuth, getCookie, COOKIE, githubEnabled, json } from "../../_lib.js";

export async function onRequestGet({ request, env }) {
  const check = await requireAuth(request, env);
  const base = {
    github: githubEnabled(env),
    passwordConfigured: Boolean(env.ADMIN_PASSWORD || env.ADMIN_PASSWORD_HASH),
    prodUrl: env.ADMIN_PROD_URL || "",
    devUrl: env.ADMIN_DEV_URL || "",
    repo: `${env.GITHUB_OWNER || "kyletschetter"}/${env.GITHUB_REPO || "Kanna.Takeda"}`,
  };
  if (check.error && !check.session) return json({ authed: false, ...base });
  return json({
    authed: true,
    user: check.session.user,
    expires: check.session.exp,
    ...base,
  });
}