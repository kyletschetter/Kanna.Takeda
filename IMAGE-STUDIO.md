# Image Studio — local advanced image creator

A local, free, always-available image tool for this website's pipeline. Three modes:

1. **Process a photo** — the deterministic "flat-iron" pipeline (IMAGE.md): cut out,
   normalize exposure and color, composite onto the fixed field, crop to spec.
2. **Reference image + prompt** — instruction-based editing (change, extend, restyle
   while keeping the subject).
3. **Prompt only** — text-to-image from nothing.

Everything runs on Kyle's machine; nothing uploads; no per-image fees.

## Hardware (verified 2026-12-23)

- GPU: NVIDIA RTX 4080 SUPER, 16 GB VRAM (Ada)
- CPU: AMD Ryzen 7 7800X3D (8 cores)
- RAM: 63 GB; disk free: 646 GB on C:
- Python 3.13, Node 26, git 2.54 already present

16 GB VRAM is the sweet spot named by 2026 guides for FLUX-class models at fp8/GGUF
quantization, so the top open models run here without compromise.

## Research summary (December 2026)

Models (open weights, run locally):

| Model | Params | License | Best at |
|---|---|---|---|
| FLUX.1 [dev] | 12B | Non-commercial | Prompt adherence, photoreal benchmark |
| FLUX.1 [schnell] | 12B | Apache 2.0 | Fast, commercial-safe FLUX |
| FLUX.2 [klein] 4B | 4B | Apache 2.0 | 4-step speed, commercial-safe |
| FLUX 3 Image [klein] | 5.6B | BFL terms (free commercial under $5M) | Generation AND editing in one checkpoint, int8 on 8 GB |
| Qwen-Image / 2512 | 20B | Apache 2.0 | Text inside images (best), Japanese/English |
| Qwen-Image-Edit | 20B | Apache 2.0 | Instruction-based editing of a reference image |
| SDXL 1.0 | 3.5B | OpenRAIL++-M | Largest LoRA/style ecosystem |
| Z-Image Turbo | 6B | Apache 2.0 | 8-step speed, low VRAM |

Front-ends: **ComfyUI** runs every model above and is the only one with a scriptable
API (new architectures land here first); InvokeAI adds a canvas/inpainting UI; Fooocus
and A1111 are SDXL-era simplicity. Sources:
[Local AI Master model comparison](https://localaimaster.com/blog/best-local-image-models-compared),
[Easy-Going Nerd front-end comparison](https://easygoingnerd.com/compare/local-ai-image-generators-2026-comparison/),
[Qwen-Image-Edit tutorial](https://huggingface.co/blog/MonsterMMORPG/qwen-image-edit-full-tutorial-26-different-demo).

Note: nothing named "kim3.1" surfaced in the research as an image engine; the current
leaders are the FLUX family, Qwen-Image, Z-Image and SDXL as tabled above. If Kyle meant
a specific product by that name, it can be added later — the architecture below is
engine-agnostic.

## Chosen stack (all $0, all local, commercial-safe for Kanna's shop)

| Mode | Engine | Why |
|---|---|---|
| Photo flat-iron | rembg + sharp/ImageMagick script (IMAGE.md) | Deterministic uniformity beats a generative model for product/work photography |
| Reference + prompt | Qwen-Image-Edit 20B (GGUF Q4, ~12-13 GB) in ComfyUI | Apache 2.0, best instruction editing, fits 16 GB |
| Prompt only | FLUX.2 [klein] 4B (Apache 2.0) in ComfyUI | 4 steps, fast iteration, commercial-safe |
| Style/LoRA extras (later) | SDXL + community LoRAs | Only if a specific style is ever needed |

FLUX 3 Image [klein] is the watch item: one checkpoint for generate + edit under a
revenue-capped license; revisit when the site's revenue picture is clear.

## Architecture

- **Engine:** ComfyUI headless on localhost (port 8188), installed at `C:\Users\kylet\ComfyUI`
  with its own venv and CUDA torch. Models under `ComfyUI\models\...`.
- **Studio app:** `tools/studio/` in this repo — a small Node server (no framework) with a
  single local web page at `http://localhost:8710` offering the three modes, a job queue,
  and a "send to site" action that writes results into `public/images/` with slug naming.
- **Flat-iron mode** shells out to rembg (Python venv) and sharp (Node) per IMAGE.md; it
  never calls the GPU model, so it stays fast and perfectly repeatable.
- **Outputs** land in `public/images/works/` or `public/images/products/`; `data.ts`
  references them via `asset()`.

## Status

- ComfyUI clone + CUDA torch install: running in background (2026-12-23).
- Model downloads (FLUX.2 klein, Qwen-Image-Edit GGUF): start after the engine verifies.
- Studio app: next code task once the engine answers `/prompt` end-to-end.