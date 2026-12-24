// GET  /api/admin/content?env=dev|prod — read site.json from the branch.
// PUT  /api/admin/content { env, json, message? } — commit site.json to the branch.
import { requireAuth, ghJson, readFile, commitFile, b64encode, json, CONTENT_PATH, BRANCH } from "../../_lib.js";

export async function onRequestGet({ request, env }) {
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
  if (!body.json || typeof body.json !== "object") return json({ error: "json required" }, { status: 400 });
  // Validate the shape the site expects before committing.
  for (const key of ["commerce", "series", "work", "products", "notes"]) {
    if (!Array.isArray(body.json[key]) && key !== "commerce") {
      return json({ error: `json.${key} must be an array` }, { status: 400 });
    }
  }
  if (!body.json.commerce || typeof body.json.commerce !== "object") {
    return json({ error: "json.commerce must be an object" }, { status: 400 });
  }
  const message = String(body.message || `admin: update content (${body.env})`).slice(0, 200);
  try {
    const sha = await commitFile(env, branch, CONTENT_PATH, b64encode(JSON.stringify(body.json, null, 2) + "\n"), message);
    return json({ ok: true, branch, sha });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300) }, { status: 502 });
  }
}