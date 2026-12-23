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

## Chosen stack — uncensored-first (Kyle's rule, 2026-12-23)

Where an uncensored/abliterated open-weight model exists, it replaces the aligned
default. All $0, all local, all commercial-safe for Kanna's shop.

| Mode | Engine | Why |
|---|---|---|
| Prompt only | **Chroma1-HD** (lodestones), Q8_0 GGUF on this 16 GB card | 8.9B rebuild of FLUX.1-schnell: Apache 2.0, **no safety alignment**, real CFG and negative prompts, native ComfyUI support with a shipped workflow JSON |
| Reference + prompt | **Chroma1-HD** via ComfyUI img2img / inpaint (denoise strength or mask) | Keeps one uncensored Apache model for both generative modes; masked edits preserve the reference structure |
| Reference + prompt, instruction-style fallback | Qwen-Image-Edit 20B (Apache 2.0) | Only if mask/denoise editing proves too limiting; Qwen alignment is mild, not a wall |
| Speed variant | Chroma1-Flash (CFG baked in) | When throughput matters and negatives are not needed |
| Photo flat-iron | rembg + sharp/ImageMagick script (IMAGE.md) | Deterministic uniformity beats a generative model for product/work photography |

Uncensored honesty (from the model card): Chroma ships with no safety filter, so the
user is the safety layer; the repo carries HF's Not-For-All-Audiences flag. License
stays Apache 2.0 end to end, so commercial use on Kanna's site is clean.

Chroma settings that work (model card + shipped workflow): 26–40 steps, CFG 3.0–4.0,
euler with beta scheduler; default negative prompt
"low quality, ugly, unfinished, out of focus, deformed, disfigure, blurry, smudged,
restricted palette, flat colors". Text encoder is T5-XXL only (FP8 on this card,
loaded sequentially so 9.74 GB GGUF + 4.89 GB encoder never co-reside in VRAM).
GGUF loading needs the city96/ComfyUI-GGUF custom node.

Sources: [Chroma local guide](https://localaimaster.com/blog/chroma-local-guide),
[lodestones/Chroma1-HD](https://huggingface.co/lodestones/Chroma1-HD),
[silveroxides/Chroma1-HD-GGUF](https://huggingface.co/silveroxides/Chroma1-HD-GGUF),
[ComfyUI Chroma example](https://comfyanonymous.github.io/ComfyUI_examples/chroma/).

FLUX 3 Image [klein] remains the watch item (generate + edit in one checkpoint,
revenue-capped license); Chroma covers both modes today under a cleaner license.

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

- Engine: ComfyUI 0.49 + torch 2.11 cu128 on the RTX 4080 SUPER; boots and generates.
- Models: Chroma1-HD Q8_0 GGUF (9.07 GB), T5-XXL fp8 (4.56 GB), Chroma VAE — all local.
- Studio app: `tools/studio/server.mjs` on http://localhost:8710, three modes tested
  end-to-end on 2026-12-23 (flat-iron on a real photo; reference+prompt img2img; prompt-only
  txt2img) plus send-to-site writing into `public/images/`.
- Start commands: engine `C:\Users\kylet\ComfyUI\.venv\Scripts\python.exe
  C:\Users\kylet\ComfyUI\main.py --port 8188 --listen 127.0.0.1`; studio
  `node server.mjs` from the tools/studio folder.
- Watch item: ComfyUI warns cu128 is below its preferred cu130 for optimized CUDA ops;
  generation still works — revisit the torch build if throughput ever matters.