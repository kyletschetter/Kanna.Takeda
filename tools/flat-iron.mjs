// Flat-iron batch: raw shots in, uniform site images out.
// Implements the IMAGE.md recipe in script: white balance (optional reference card),
// gentle levels, optional background cut via rembg, composite onto the fixed field
// color, fixed-ratio crop with fixed margins, unsharp, AVIF+WebP+JPEG at fixed widths.
//
// Usage:
//   node tools/flat-iron.mjs --in DIR --out DIR --field "#f5e39a" [--ratio 4:5|1:1]
//        [--work|--product] [--widths 800,1600] [--card x,y,w,h] [--cut]
// Rules: one field per run, one margin and ratio per run — never per-image tweaks.

import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const arg = (name, fallback) => {
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
};
const has = (name) => process.argv.includes(`--${name}`);

const IN = arg("in", null);
const OUT = arg("out", null);
const FIELD = arg("field", "#FAF6EF");
const RATIO = arg("ratio", null);
const WIDTHS = arg("widths", "800,1600").split(",").map(Number);
const CARD = arg("card", null); // x,y,w,h region of the reference card
const CUT = has("cut");
const MARGIN = 0.06; // fixed fraction of the frame, same for every image in a run

if (!IN || !OUT) {
  console.log("usage: node tools/flat-iron.mjs --in DIR --out DIR --field COLOR [--ratio 4:5|1:1] [--widths 800,1600] [--card x,y,w,h] [--cut]");
  process.exit(2);
}

const ratio = RATIO ?? (has("product") ? "1:1" : "4:5");
const [rw, rh] = ratio.split(":").map(Number);

// White balance: sample the reference card and scale channels so its mean is neutral.
async function cardGains(file) {
  if (!CARD) return null;
  const [x, y, w, h] = CARD.split(",").map(Number);
  const { data, info } = await sharp(file)
    .extract({ left: x, top: y, width: w, height: h })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let r = 0, g = 0, b = 0;
  const n = info.width * info.height;
  for (let i = 0; i < n; i++) {
    r += data[i * 3];
    g += data[i * 3 + 1];
    b += data[i * 3 + 2];
  }
  const target = (r + g + b) / (3 * n);
  return [target / (r / n), target / (g / n), target / (b / n)];
}

async function run(file) {
  await mkdir(OUT, { recursive: true });
  const slug = path.basename(file, path.extname(file)).toLowerCase();
  let img = sharp(file).autoOrient();
  const gains = await cardGains(file);
  if (gains) {
    img = img.modulate({ brightness: 1 }).linear([gains[0], gains[1], gains[2], [0, 0, 0]]);
  }
  // Gentle levels: stretch then soften so nothing crushes or blows.
  img = img.normalize().gamma(1.04);

  let subject = img;
  if (CUT) {
    const tmp = path.join(OUT, `.cut-${slug}.png`);
    await mkdir(OUT, { recursive: true });
    execFileSync("rembg", ["i", file, tmp], { stdio: "ignore" });
    const [base, alpha] = await Promise.all([
      sharp(file).autoOrient().normalize().gamma(1.04).png().toBuffer(),
      sharp(tmp).png().toBuffer(),
    ]);
    subject = sharp(base).composite([{ input: alpha, blend: "dest-in" }]);
  }

  for (const width of WIDTHS) {
    const height = Math.round((width * rh) / rw);
    const inner = Math.round(width * (1 - MARGIN * 2));
    const innerH = Math.round(height * (1 - MARGIN * 2));
    const fitted = await sharp(await subject.toBuffer())
      .resize(inner, innerH, { fit: "inside" })
      .sharpen({ sigma: 0.8 })
      .toBuffer();
    const canvas = sharp(
      await sharp({
        create: { width, height, channels: 3, background: FIELD },
      }).png().toBuffer()
    );
    const outBase = path.join(OUT, `${slug}-${width}`);
    const fittedMeta = await sharp(fitted).metadata();
    await canvas
      .composite([
        {
          input: fitted,
          left: Math.round((width - fittedMeta.width) / 2),
          top: Math.round((height - fittedMeta.height) / 2),
        },
      ])
      .jpeg({ quality: 88 })
      .toFile(`${outBase}.jpg`);
    await sharp(await canvas.composite([
      { input: fitted },
    ]).png().toBuffer())
      .webp({ quality: 86 })
      .toFile(`${outBase}.webp`);
    await sharp(fitted).avif({ quality: 80 }).toFile(`${outBase}.avif`);
    console.log(`${slug}-${width}: ${width}x${height} jpg+webp+avif, field ${FIELD}, ratio ${ratio}`);
  }
}

// Build-safe: a missing input folder (no raw shots yet) is a no-op, not a failure.
if (!existsSync(IN)) {
  console.log(`no input directory ${IN}; nothing to iron, continuing`);
  process.exit(0);
}
const files = (await readdir(IN)).filter((f) => /\.(jpe?g|png)$/i.test(f));
if (!files.length) {
  // Build-safe: an empty folder is a no-op, not a failure.
  console.log(`no images in ${IN}; nothing to iron, continuing`);
  process.exit(0);
}
for (const f of files) await run(path.join(IN, f));
console.log(`done: ${files.length} images -> ${OUT}`);