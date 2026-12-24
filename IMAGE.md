# Image pipeline — how photos become "flat-ironed and professional"

Goal: every work and product image on the site looks like the same hand shot the same
way: one field color, one exposure, one crop. Kanna photographs real pieces (or scans
paper originals); a free local pipeline makes them uniform before they enter the repo.

Pipeline choice: **rembg + sharp, scripted** — $0, unlimited, private, reproducible.
(Remote cutout services are credit-capped and upload the photos; GIMP/Lightroom add
nothing here.)

## The flat-iron recipe (per session)

1. **Shoot flat.** One backdrop sheet: cream paper (`--paper` #FAF6EF) for works, or one
   pastel tint per series. Daylight from a window, or one lamp at 45°. Phone camera is fine.
2. **Shoot straight on.** Tripod or a stack of books over the piece; same height every time
   so perspective never changes.
3. **Shoot a reference card first.** A white paper or gray card in frame sets white balance
   and exposure for the whole session in one correction.
4. **Cut the subject.** `rembg` removes whatever background the piece was shot against.
5. **Normalize.** `tools/flat-iron.mjs`, run in `prebuild` on every build:
   - white-balance from the reference card,
   - gentle levels/curve to flatten exposure (no crushed blacks, no blown highlights),
   - composite the subject onto the fixed field color,
   - crop to a fixed ratio with fixed margins: 4:5 for work, 1:1 for products,
   - light unsharp mask for print crispness,
   - export AVIF + WebP + JPEG fallback at the given widths (800 / 1600).
6. **Name and place.** `<slug>-<width>.jpg` into `public/images/works/`; `site.json`
   (loaded through `data.ts`) references the path; components prefix the deploy base
   via `asset()`.

## Consistency rules

- One field color per series (mapping lives in the item's `tint`).
- Same margin and crop ratio inside a series; never per-image tweaking.
- Photo-less items keep the seal placeholder (`Placeholder.astro`) — no fake photos.
- Current live images are Instagram-derived until the photo session replaces them one
  by one, keeping slugs stable so nothing else changes.

## Status

- Batch script: DONE (2026-12-24) — `tools/flat-iron.mjs --in raw --out
  public/images/works --field #FAF6EF --ratio 4:5 --widths 800,1600`; `--card x,y,w,h`
  for reference-card white balance, `--cut` shells out to `rembg` when installed.
  Empty or missing `raw/` no-ops the prebuild instead of failing it.
- Admin uploads: `/admin` → `raw/inbox/` on the selected branch → ironed on the next
  build (ADMIN.md §Image flow).