// POST /api/admin/image { env, name, data } — commit a raw shot to raw/inbox/
// on the branch. The next build flat-irons it into public/images/works/ as
// <slug>-800.jpg / <slug>-1600.jpg (+ webp/avif).
// Guards: auth, Origin, rate limit, slugged filename (no traversal), extension
// whitelist, magic-byte sniff (JPEG/PNG only), 20MB decoded cap.
import {
  requireAuth,
  commitFile,
  originGuard,
  clientIp,
  rateLimit,
  tooMany,
  inboxName,
  looksLikeImage,
  MAX_UPLOAD_BYTES,
  json,
  INBOX_DIR,
  BRANCH,
  LIMITS,
} from "../../_lib.js";

export async function onRequestPost({ request, env }) {
  const bad = originGuard(request);
  if (bad) return bad;
  const rate = await rateLimit(env, `rl:image:${clientIp(request)}`, LIMITS.image.limit, LIMITS.image.windowMs);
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
  const named = inboxName(body.name);
  if (named.error) return json({ error: named.error }, { status: 400 });
  const { name, slug, ext } = named;
  // data: base64 (no data: prefix required; strip one if present).
  const data = String(body.data || "").replace(/^data:[^;]+;base64,/, "");
  if (!data) return json({ error: "data (base64) required" }, { status: 400 });
  if (data.length > (MAX_UPLOAD_BYTES * 4) / 3) {
    return json({ error: `file over ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB` }, { status: 400 });
  }
  if (!looksLikeImage(data)) {
    return json({ error: "not a JPEG or PNG (magic bytes did not match)" }, { status: 400 });
  }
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