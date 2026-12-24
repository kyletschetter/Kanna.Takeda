// GET  /api/admin/content?env=dev|prod — read site.json from the branch.
// PUT  /api/admin/content { env, json, message? } — commit site.json to the branch.
// Guards: auth on both; Origin + rate limit + full shape validation on the PUT
// (it is the only write path into the repo, and everything it commits is served).
import {
  requireAuth,
  readFile,
  commitFile,
  b64encode,
  originGuard,
  clientIp,
  rateLimit,
  tooMany,
  validateSite,
  json,
  CONTENT_PATH,
  BRANCH,
  LIMITS,
} from "../../_lib.js";

export async function onRequestGet({ request, env }) {
  const rate = await rateLimit(env, `rl:content:${clientIp(request)}`, LIMITS.content.limit, LIMITS.content.windowMs);
  if (!rate.ok) return tooMany(rate);
  const check = await requireAuth(request, env);
  if (!check.session) return json({ error: check.error }, { status: 401 });
  const url = new URL(request.url);
  const branch = BRANCH[url.searchParams.get("env")] ? BRANCH[url.searchParams.get("env")] : BRANCH.prod;
  try {
    const file = await readFile(env, branch, CONTENT_PATH);
    return json({ branch, sha: file.sha, json: JSON.parse(file.content) });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300) }, { status: 502 });
  }
}

export async function onRequestPut({ request, env }) {
  const bad = originGuard(request);
  if (bad) return bad;
  const rate = await rateLimit(env, `rl:content:${clientIp(request)}`, LIMITS.content.limit, LIMITS.content.windowMs);
  if (!rate.ok) return tooMany(rate);
  const check = await requireAuth(request, env);
  if (!check.session) return json({ error: check.error }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad body" }, { status: 400 });
  }
  const branch = BRANCH[body.env] ? BRANCH[body.env] : null;
  if (!branch) return json({ error: "env must be dev or prod" }, { status: 400 });
  const invalid = validateSite(body.json);
  if (invalid) return json({ error: invalid }, { status: 400 });
  const message = String(body.message || `admin: update content (${body.env})`)
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 200);
  try {
    const sha = await commitFile(env, branch, CONTENT_PATH, b64encode(JSON.stringify(body.json, null, 2) + "\n"), message);
    return json({ ok: true, branch, sha });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300) }, { status: 502 });
  }
}