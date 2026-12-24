// POST /api/admin/promote — copy site.json (and any raw/inbox images that exist
// on dev but not main) from dev to main. Production picks them up on its build.
// Guards: auth, Origin, rate limit; copied inbox names re-slugged before they
// become paths.
import {
  requireAuth,
  readFile,
  listDir,
  commitFile,
  b64encode,
  originGuard,
  clientIp,
  rateLimit,
  tooMany,
  inboxName,
  json,
  CONTENT_PATH,
  INBOX_DIR,
  BRANCH,
  LIMITS,
} from "../../_lib.js";

const MAX_IMAGES = 20;

export async function onRequestPost({ request, env }) {
  const bad = originGuard(request);
  if (bad) return bad;
  const rate = await rateLimit(env, `rl:promote:${clientIp(request)}`, LIMITS.promote.limit, LIMITS.promote.windowMs);
  if (!rate.ok) return tooMany(rate);
  const check = await requireAuth(request, env);
  if (!check.session) return json({ error: check.error }, { status: 401 });
  const from = BRANCH.dev;
  const to = BRANCH.prod;
  const promoted = { content: false, images: [] };
  try {
    // Content.
    const devFile = await readFile(env, from, CONTENT_PATH);
    await commitFile(env, to, CONTENT_PATH, b64encode(devFile.content), "admin: promote content dev -> production");
    promoted.content = true;

    // Images: copy anything in dev's raw/inbox that main doesn't have.
    const devFiles = await listDir(env, from, INBOX_DIR);
    const mainFiles = new Set(await listDir(env, to, INBOX_DIR));
    const missing = devFiles.filter((f) => !mainFiles.has(f)).slice(0, MAX_IMAGES);
    for (const raw of missing) {
      const named = inboxName(raw);
      if (named.error) continue; // a name that won't slug is not copied
      const file = await readFile(env, from, `${INBOX_DIR}/${named.name}`);
      await commitFile(env, to, `${INBOX_DIR}/${named.name}`, b64encode(file.content), `admin: promote ${named.name} (raw/inbox)`);
      promoted.images.push(named.name);
    }
    return json({ ok: true, ...promoted });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300), ...promoted }, { status: 502 });
  }
}