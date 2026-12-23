# Image pipeline — how photos become "flat-ironed and professional"

Goal: every work and product image on the site looks like the same hand shot the same
way: one field color, one exposure, one crop. Kanna photographs real pieces (or scans
paper originals); a free local pipeline makes them uniform before they enter the repo.

## Why this pipeline (research summary)

| Option | Cost | Verdict |
|---|---|---|
| **rembg + sharp/ImageMagick batch (local)** | $0, unlimited, private | **Chosen.** Free open-source background removal (rembg, local Python) plus scripted normalization (sharp via Node, or ImageMagick). Reproducible, no per-image fees, nothing uploads. |
| Remove.bg / PhotoRoom free tiers | $0 but credit-capped, uploads photos | Backup only for one-off cleanups. |
| GIMP batch scripts | $0 | Works but slow to set up; no advantage over the script. |
| Photoshop / Lightroom | Paid | Not needed for flat-lay uniformity. |

## The flat-iron recipe (per session)

1. **Shoot flat.** One backdrop sheet: cream paper (`--paper` #FAF6EF) for works, or one
   pastel tint per series. Daylight from a window, or one lamp at 45°. Phone camera is fine.
2. **Shoot straight on.** Tripod or a stack of books over the piece; same height every time
   so perspective never changes.
3. **Shoot a reference card first.** A white paper or gray card in frame sets white balance
   and exposure for the whole session in one correction.
4. **Cut the subject.** `rembg` removes whatever background the piece was shot against.
5. **Normalize.** Script (proposed `tools/flat-iron.mjs`, run before build):
   - white-balance from the reference card,
   - gentle levels/curve to flatten exposure (no crushed blacks, no blown highlights),
   - composite the subject onto the fixed field color,
   - crop to a fixed ratio with fixed margins: 4:5 for work, 1:1 for products,
   - light unsharp mask for print crispness,
   - export AVIF + WebP + JPEG fallback at 800 / 1600 / 2400 px widths.
6. **Name and place.** `<slug>.jpg` into `public/images/works/` or `public/images/products/`;
   `data.ts` references the path; components prefix the deploy base via `asset()`.

## Consistency rules

- One field color per series (mapping lives in `data.ts` tints).
- Same margin and crop ratio inside a series; never per-image tweaking.
- Placeholder tint cards stay in the UI until a real processed image exists — no fake photos.
- Current live images are Instagram-derived 640px placeholders; the photo session replaces
  them one by one, keeping slugs stable so nothing else changes.

## Status

- Pipeline design: done (this file).
- Batch script: DONE (2026-12-24) as `tools/flat-iron.mjs` — `--in DIR --out DIR --field
  COLOR [--ratio 4:5|1:1] [--widths 800,1600] [--card x,y,w,h] [--cut]`. Tested on 11 real
  images (33 files: jpg+webp+avif per width); `--cut` shells out to `rembg` when installed.