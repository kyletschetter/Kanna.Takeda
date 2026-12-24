// POST /api/admin/promote — copy site.json (and any raw/inbox images that exist
// on dev but not main) from dev to main. Production picks them up on its build.
import {
  requireAuth,
  ghJson,
  readFile,
  listDir,
  commitFile,
  b64encode,
  json,
  CONTENT_PATH,
  INBOX_DIR,
  BRANCH,
} from "../../_lib.js";

const MAX_IMAGES = 20;

export async function onRequestPost({ request, env }) {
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
    for (const name of missing) {
      const file = await readFile(env, from, `${INBOX_DIR}/${name}`);
      await commitFile(env, to, `${INBOX_DIR}/${name}`, b64encode(file.content), `admin: promote ${name} (raw/inbox)`);
      promoted.images.push(name);
    }
    return json({ ok: true, ...promoted });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300), ...promoted }, { status: 502 });
  }
}