// GET /api/admin/images — list the image library (public/images/works and
// raw/inbox) on a branch, for the picker and the upload panel.
import { requireAuth, listDir, json, IMAGES_DIR, INBOX_DIR, BRANCH } from "../../_lib.js";

export async function onRequestGet({ request, env }) {
  const check = await requireAuth(request, env);
  if (!check.session) return json({ error: check.error }, { status: 401 });
  const url = new URL(request.url);
  const branch = BRANCH[url.searchParams.get("env")] ? BRANCH[url.searchParams.get("env")] : BRANCH.prod;
  try {
    const [works, inbox] = await Promise.all([listDir(env, branch, IMAGES_DIR), listDir(env, branch, INBOX_DIR)]);
    return json({ branch, works, inbox });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300) }, { status: 502 });
  }
}