// POST /api/admin/image { env, name, data } — commit a raw shot to raw/inbox/
// on the branch. The next build flat-irons it into public/images/works/ as
// <slug>-800.jpg / <slug>-1600.jpg (+ webp/avif).
import { requireAuth, commitFile, json, INBOX_DIR, BRANCH } from "../../_lib.js";

export async function onRequestPost({ request, env }) {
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
  // Slug the filename: keep extension jpg/jpeg/png, lowercase, dashes.
  const raw = String(body.name || "upload.jpg");
  const m = raw.match(/^(.*)\.(jpe?g|png)$/i);
  if (!m) return json({ error: "name must end in .jpg or .png" }, { status: 400 });
  const slug = m[1].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "upload";
  const ext = m[2].toLowerCase() === "png" ? "png" : "jpg";
  const name = `${slug}.${ext}`;
  // data: base64 (no data: prefix required; strip one if present).
  const data = String(body.data || "").replace(/^data:[^;]+;base64,/, "");
  if (!data) return json({ error: "data (base64) required" }, { status: 400 });
  const path = `${INBOX_DIR}/${name}`;
  try {
    const sha = await commitFile(env, branch, path, data, `admin: upload ${name} to raw/inbox (${body.env})`);
    return json({
      ok: true,
      branch,
      path,
      slug,
      // What flat-iron will produce on the next build:
      outputs: [800, 1600].map((w) => `images/works/${slug}-${w}.${ext === "png" ? "jpg" : ext}`),
      hint: `After the build, reference the image as images/works/${slug}-800.jpg`,
    });
  } catch (e) {
    return json({ error: String(e.message).slice(0, 300) }, { status: 502 });
  }
}