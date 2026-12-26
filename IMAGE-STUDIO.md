# Image studio

Local image tool for the site's photography: `tools/studio/server.mjs`,
no framework, Node plus sharp only. Three modes on one page at
`http://127.0.0.1:8710`:

1. **Photo flat-iron** - the deterministic pipeline from IMAGE.md
   (white balance card, gentle levels, optional rembg cut, fixed field
   color, fixed ratio and margins, unsharp, AVIF+WebP+JPEG at fixed
   widths). Same recipe as `tools/flat-iron.mjs`, driven from a browser
   form.
2. **Reference + prompt** - img2img through local ComfyUI: pick a site
   image as the reference, set a prompt and denoise strength, and
   Chroma1-HD re-renders it.
3. **Prompt only** - txt2img through ComfyUI with Chroma1-HD.

## Running

```
cd tools/studio
npm install        # sharp only
node server.mjs    # http://127.0.0.1:8710
```

The ComfyUI modes need a local ComfyUI on `http://127.0.0.1:8188` with
the Chroma1-HD workflow. The flat-iron mode needs `rembg` on PATH for
the cut option and works without ComfyUI.

## Endpoints

| Route | Purpose |
| --- | --- |
| GET `/` | the studio UI (three tabs) |
| GET `/out/` | generated files as they land |
| POST `/api/process` | flat-iron a raw shot |
| POST `/api/edit` | img2img through ComfyUI |
| POST `/api/generate` | txt2img through ComfyUI |
| POST `/api/send` | copy a result into `public/images` |

Output lands in `tools/studio/out/` (gitignored). The site-facing batch
path stays `tools/flat-iron.mjs` over `raw/` in the prebuild; the studio
is for one-off shots and experiments. The engine decision (Chroma1-HD,
uncensored-first stack) lives in the Nami handoff.