// GET /api/admin/session — who is signed in, and what the panel may offer.
// Rate limited: an unauthenticated caller learns only config flags, not values.
import {
  requireAuth,
  githubEnabled,
  clientIp,
  rateLimit,
  tooMany,
  json,
  LIMITS,
} from "../../_lib.js";

export async function onRequestGet({ request, env }) {
  const rate = await rateLimit(env, `rl:session:${clientIp(request)}`, LIMITS.session.limit, LIMITS.session.windowMs);
  if (!rate.ok) return tooMany(rate);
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