// Kanna Image Studio — local server, no framework.
// Three modes:
//   1. Photo flat-iron  : deterministic sharpening pipeline (sharp), no GPU.
//   2. Reference + prompt: Chroma1-HD img2img through local ComfyUI (denoise strength).
//   3. Prompt only       : Chroma1-HD txt2img through local ComfyUI.
// Engine docs: IMAGE-STUDIO.md at the repo root. Uncensored-first stack (Kyle, 2026-12-23).

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8710;
const COMFY = "http://127.0.0.1:8188";
const COMFY_OUT = "C:/Users/kylet/ComfyUI/output";
const COMFY_IN = "C:/Users/kylet/ComfyUI/input";
const SITE_IMG = path.resolve(HERE, "../../public/images");
const STUDIO_OUT = path.join(HERE, "out");
fs.mkdirSync(STUDIO_OUT, { recursive: true });
fs.mkdirSync(COMFY_IN, { recursive: true });

const PAPER = { r: 250, g: 246, b: 239 };
const FIELDS = {
  paper: "#faf6ef",
  lilac: "#c9d4f0",
  butter: "#f5e39a",
  sky: "#b9d3ee",
  petal: "#f4cbd8",
};
const DEFAULT_NEGATIVE =
  "low quality, ugly, unfinished, out of focus, deformed, disfigure, blurry, smudged, restricted palette, flat colors";

/* ---------------- helpers ---------------- */

function dataUrlToBuffer(dataUrl) {
  const m = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  if (!m) throw new Error("expected a data URL");
  return Buffer.from(m[2], "base64");
}

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 60 * 1024 * 1024) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

async function comfyPost(graph) {
  const r = await fetch(`${COMFY}/prompt`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: graph }),
  });
  const j = await r.json();
  if (!r.ok || !j.prompt_id) {
    throw new Error("ComfyUI rejected the prompt: " + JSON.stringify(j).slice(0, 400));
  }
  return j.prompt_id;
}

async function comfyWait(promptId, timeoutMs = 300000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 2500));
    const r = await fetch(`${COMFY}/history/${promptId}`);
    const j = await r.json();
    if (j[promptId]) {
      const node = j[promptId];
      if (node.status_str && node.status_str.startsWith("error")) {
        throw new Error("generation failed: " + JSON.stringify(node.status.messages || node).slice(0, 400));
      }
      if (node.outputs) {
        for (const out of Object.values(node.outputs)) {
          if (out.images && out.images.length) return out.images[0];
        }
      }
    }
  }
  throw new Error("generation timed out");
}

/* ---------------- mode 1: photo flat-iron ---------------- */

async function borderMean(buf, width, height) {
  // Sample thin strips on all four edges and average them: the backdrop color.
  const t = Math.max(2, Math.round(Math.min(width, height) * 0.02));
  const strips = [
    sharp(buf).extract({ left: 0, top: 0, width, height: t }),
    sharp(buf).extract({ left: 0, top: height - t, width, height: t }),
    sharp(buf).extract({ left: 0, top: 0, width: t, height }),
    sharp(buf).extract({ left: width - t, top: 0, width: t, height }),
  ];
  let r = 0, g = 0, b = 0, n = 0;
  for (const s of strips) {
    const { data, info } = await s.raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += info.channels) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  return { r: r / n, g: g / n, b: b / n };
}

async function flatIron(inputBuf, opts) {
  const aspect = opts.aspect === "1:1" ? 1 : 4 / 5;
  const fieldHex = FIELDS[opts.field] || FIELDS.paper;
  const margin = Number.isFinite(opts.margin) ? Math.min(Math.max(opts.margin, 0), 0.2) : 0.06;

  const src = sharp(inputBuf).rotate();
  const meta = await src.metadata();
  const bg = await borderMean(inputBuf, meta.width, meta.height);

  // White-balance the backdrop toward paper, flatten exposure, crisp the line.
  const gains = [
    Math.min(1.35, PAPER.r / Math.max(bg.r, 1)),
    Math.min(1.35, PAPER.g / Math.max(bg.g, 1)),
    Math.min(1.35, PAPER.b / Math.max(bg.b, 1)),
  ];
  let out = sharp(inputBuf)
    .rotate()
    .normalize({ or: "both", limit: [0.02, 0.95] })
    .linear(gains, [0, 0, 0])
    .sharpen({ sigma: 0.8 });

  // Fit inside the field with a fixed margin, centered.
  const W = 1600;
  const H = Math.round(W / aspect);
  const innerW = Math.round(W * (1 - margin * 2));
  const innerH = Math.round(H * (1 - margin * 2));
  const fitted = await out
    .resize({ width: innerW, height: innerH, fit: "inside", withoutEnlargement: false })
    .toBuffer();
  const fm = await sharp(fitted).metadata();
  const dx = Math.round((W - fm.width) / 2);
  const dy = Math.round((H - fm.height) / 2);

  const canvas = sharp({
    create: { width: W, height: H, channels: 3, background: fieldHex },
  });
  // A create-canvas pipeline yields raw RGBA from toBuffer(); encode it first.
  const composed = await canvas.composite([{ input: fitted, left: dx, top: dy }]).png().toBuffer();

  const base = path.join(STUDIO_OUT, `flatiron-${Date.now()}`);
  await sharp(composed).jpeg({ quality: 92 }).toFile(`${base}.jpg`);
  await sharp(composed).webp({ quality: 90 }).toFile(`${base}.webp`);
  return { jpg: `${base}.jpg`, webp: `${base}.webp`, bg };
}

/* ---------------- modes 2 and 3: ComfyUI ---------------- */

function chromaBase(opts) {
  const steps = Math.min(Math.max(opts.steps ?? 30, 4), 60);
  const cfg = Math.min(Math.max(opts.cfg ?? 3.8, 1), 8);
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const negative = opts.negative || DEFAULT_NEGATIVE;
  return {
    unet: { class_type: "UnetLoaderGGUF", inputs: { unet_name: "Chroma1-HD-Q8_0.gguf" } },
    clip: { class_type: "CLIPLoader", inputs: { clip_name: "t5xxl_fp8_e4m3fn.safetensors", type: "chroma" } },
    vae: { class_type: "VAELoader", inputs: { vae_name: "chroma-vae.safetensors" } },
    pos: { class_type: "CLIPTextEncode", inputs: { text: opts.prompt || "", clip: ["2", 0] } },
    neg: { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["2", 0] } },
    sampler: {
      class_type: "KSampler",
      inputs: {
        model: ["1", 0],
        positive: ["4", 0],
        negative: ["5", 0],
        latent_image: ["3", 0],
        seed,
        steps,
        cfg,
        sampler_name: "euler",
        scheduler: "beta",
        denoise: opts.denoise ?? 1.0,
      },
    },
    decode: { class_type: "VAEDecode", inputs: { samples: ["6", 0], vae: ["9", 0] } },
    save: { class_type: "SaveImage", inputs: { images: ["7", 0], filename_prefix: opts.prefix || "studio" } },
  };
}

async function generateFromPrompt(opts) {
  const w = opts.width || 1024;
  const h = opts.height || 1024;
  const b = chromaBase(opts);
  const graph = {
    "1": b.unet,
    "2": b.clip,
    "3": { class_type: "EmptyLatentImage", inputs: { width: w, height: h, batch_size: 1 } },
    "4": b.pos,
    "5": b.neg,
    "6": b.sampler,
    "7": b.decode,
    "8": b.save,
    "9": b.vae,
  };
  const id = await comfyPost(graph);
  const img = await comfyWait(id);
  return copyOut(img);
}

async function generateFromReference(opts) {
  const denoise = Math.min(Math.max(opts.denoise ?? 0.5, 0.15), 0.95);
  const refName = `studio-ref-${Date.now()}.png`;
  await sharp(dataUrlToBuffer(opts.dataUrl)).png().toFile(path.join(COMFY_IN, refName));
  const b = chromaBase({ ...opts, denoise, prefix: opts.prefix || "studio-edit" });
  const graph = {
    "1": b.unet,
    "2": b.clip,
    "load": { class_type: "LoadImage", inputs: { image: refName } },
    "vaeenc": { class_type: "VAEEncode", inputs: { pixels: ["load", 0], vae: ["9", 0] } },
    "4": b.pos,
    "5": b.neg,
    "6": b.sampler,
    "7": b.decode,
    "8": b.save,
    "9": b.vae,
  };
  // Wire the sampler's latent_image to the encoded reference and keep node ids stable.
  graph["6"].inputs.latent_image = ["vaeenc", 0];
  delete graph["3"];
  graph["7"].inputs.samples = ["6", 0];
  graph["8"].inputs.images = ["7", 0];
  graph["4"].inputs.clip = ["2", 0];
  graph["5"].inputs.clip = ["2", 0];
  const id = await comfyPost(graph);
  const img = await comfyWait(id);
  return copyOut(img);
}

async function copyOut(img) {
  const src = path.join(COMFY_OUT, img.filename);
  const base = path.join(STUDIO_OUT, `gen-${Date.now()}`);
  await sharp(src).jpeg({ quality: 92 }).toFile(`${base}.jpg`);
  await sharp(src).png().toFile(`${base}.png`);
  return { jpg: `${base}.jpg`, png: `${base}.png`, source: img.filename };
}

async function sendToSite(body) {
  const src = body.src;
  if (!src || !fs.existsSync(src)) throw new Error("source file missing");
  const kind = body.kind === "products" ? "products" : "works";
  const dir = path.join(SITE_IMG, kind);
  fs.mkdirSync(dir, { recursive: true });
  const slug = (body.slug || path.parse(src).name).replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const dest = path.join(dir, `${slug}.jpg`);
  await sharp(src).jpeg({ quality: 92 }).toFile(dest);
  return { path: path.relative(HERE, dest).replace(/\\/g, "/"), sitePath: `${kind}/${slug}.jpg` };
}

/* ---------------- UI ---------------- */

function ui() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="icon" href="data:," />
<title>Kanna Image Studio</title>
<style>
  :root { --paper:#faf6ef; --ink:#191614; --seal:#e03a2a; --mute:#6e675f; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--paper); color:var(--ink); font:16px/1.6 system-ui, sans-serif; }
  header { padding:24px; border-bottom:1px solid var(--ink); display:flex; justify-content:space-between; align-items:baseline; }
  h1 { margin:0; font-size:20px; letter-spacing:.08em; text-transform:uppercase; }
  main { max-width:960px; margin:0 auto; padding:24px; }
  .tabs { display:flex; gap:8px; margin-bottom:24px; }
  .tabs button { flex:1; padding:12px; border:1px solid var(--ink); background:transparent; font:12px/1 system-ui; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; }
  .tabs button[aria-selected="true"] { background:var(--ink); color:var(--paper); }
  .panel { display:none; }
  .panel.on { display:block; }
  label { display:block; font-size:12px; text-transform:uppercase; letter-spacing:.08em; margin:16px 0 4px; }
  textarea, input[type=text], input[type=number], select { width:100%; padding:10px; border:1px solid var(--ink); background:#fff; font:14px/1.4 system-ui; }
  input[type=range] { width:100%; }
  input[type=file] { margin-top:8px; }
  .row { display:flex; gap:16px; }
  .row > div { flex:1; }
  .actions { display:flex; gap:12px; margin-top:24px; }
  .btn { padding:12px 24px; border:1px solid var(--ink); background:var(--ink); color:var(--paper); font:12px/1 system-ui; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; }
  .btn.ghost { background:transparent; color:var(--ink); }
  .status { margin-top:16px; font-size:13px; color:var(--mute); white-space:pre-wrap; }
  .result { margin-top:24px; }
  .result img { max-width:100%; border:1px solid var(--ink); display:block; }
  .send { display:flex; gap:8px; margin-top:12px; }
  .send input { flex:1; }
  .note { font-size:13px; color:var(--mute); }
</style>
</head>
<body>
<header>
  <h1>Kanna Image Studio</h1>
  <span class="note">local · uncensored Chroma1-HD · free</span>
</header>
<main>
  <div class="tabs" role="tablist">
    <button role="tab" aria-selected="true" data-tab="photo">1 · Photo flat-iron</button>
    <button role="tab" aria-selected="false" data-tab="ref">2 · Reference + prompt</button>
    <button role="tab" aria-selected="false" data-tab="text">3 · Prompt only</button>
  </div>

  <section class="panel on" id="panel-photo">
    <p class="note">Deterministic pipeline: white-balance the backdrop to paper, flatten exposure, crisp the line, compose on a fixed field. No GPU, perfectly repeatable.</p>
    <label for="p-file">Photo</label>
    <input id="p-file" type="file" accept="image/*" />
    <div class="row">
      <div><label for="p-aspect">Aspect</label><select id="p-aspect"><option value="4:5">4:5 (work)</option><option value="1:1">1:1 (product)</option></select></div>
      <div><label for="p-field">Field</label><select id="p-field"><option value="paper">paper</option><option value="lilac">lilac</option><option value="butter">butter</option><option value="sky">sky</option><option value="petal">petal</option></select></div>
      <div><label for="p-margin">Margin</label><input id="p-margin" type="range" min="0" max="0.2" step="0.01" value="0.06" /></div>
    </div>
    <div class="actions"><button class="btn" id="p-run">Flat-iron</button></div>
    <div class="status" id="p-status"></div>
    <div class="result" id="p-result"></div>
  </section>

  <section class="panel" id="panel-ref">
    <p class="note">Chroma1-HD img2img: the reference keeps structure, the prompt steers the change. Denoise strength decides how much changes.</p>
    <label for="r-file">Reference image</label>
    <input id="r-file" type="file" accept="image/*" />
    <label for="r-prompt">Prompt</label>
    <textarea id="r-prompt" rows="3" placeholder="keep the character, put it on a butter-yellow field, add a wax seal"></textarea>
    <div class="row">
      <div><label for="r-denoise">Denoise</label><input id="r-denoise" type="range" min="0.15" max="0.95" step="0.05" value="0.5" /></div>
      <div><label for="r-steps">Steps</label><input id="r-steps" type="number" min="8" max="60" value="30" /></div>
    </div>
    <div class="actions"><button class="btn" id="r-run">Generate edit</button></div>
    <div class="status" id="r-status"></div>
    <div class="result" id="r-result"></div>
  </section>

  <section class="panel" id="panel-text">
    <p class="note">Prompt only. Chroma1-HD has real CFG and negative prompts and no safety filter — the prompt is the whole job.</p>
    <label for="t-prompt">Prompt</label>
    <textarea id="t-prompt" rows="3" placeholder="a small hand-drawn unicorn holding a heart, flat pastel colors on a cream paper background"></textarea>
    <label for="t-negative">Negative</label>
    <textarea id="t-negative" rows="2">low quality, ugly, unfinished, out of focus, deformed, disfigure, blurry, smudged, restricted palette, flat colors</textarea>
    <div class="row">
      <div><label for="t-steps">Steps</label><input id="t-steps" type="number" min="8" max="60" value="30" /></div>
      <div><label for="t-cfg">CFG</label><input id="t-cfg" type="number" step="0.1" min="1" max="8" value="3.8" /></div>
      <div><label for="t-seed">Seed</label><input id="t-seed" type="number" placeholder="random" /></div>
    </div>
    <div class="actions"><button class="btn" id="t-run">Generate</button></div>
    <div class="status" id="t-status"></div>
    <div class="result" id="t-result"></div>
  </section>
</main>
<script>
  const $ = (id) => document.getElementById(id);
  document.querySelectorAll(".tabs button").forEach((b) =>
    b.addEventListener("click", () => {
      document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "panel-" + b.dataset.tab));
    })
  );
  const readFile = (input) =>
    new Promise((resolve, reject) => {
      const f = input.files[0];
      if (!f) return reject(new Error("choose a file first"));
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.readAsDataURL(f);
    });
  function showResult(container, jpg, kind) {
    container.innerHTML =
      '<img src="' + jpg + '" alt="result" />' +
      '<div class="send"><input type="text" placeholder="slug for the site" />' +
      '<button class="btn ghost">Send to site (' + kind + ')</button></div>' +
      '<div class="status"></div>';
    container.querySelector(".send button").addEventListener("click", async () => {
      const slug = container.querySelector(".send input").value.trim();
      const st = container.querySelector(".status");
      st.textContent = "sending...";
      const r = await fetch("/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ src: jpg, slug, kind }),
      });
      const j = await r.json();
      st.textContent = r.ok ? "saved to public/images/" + j.sitePath : "error: " + (j.error || r.status);
    });
  }
  $("p-run").addEventListener("click", async () => {
    const st = $("p-status");
    st.textContent = "working...";
    try {
      const dataUrl = await readFile($("p-file"));
    const r = await fetch("/api/process", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dataUrl, aspect: $("p-aspect").value, field: $("p-field").value, margin: Number($("p-margin").value) }),
    });
    const j = await r.json();
    st.textContent = r.ok ? "done." : "error: " + (j.error || r.status);
    if (r.ok) showResult($("p-result"), "/out/" + j.jpg.split(/[\\\\/]/).pop(), "works");
    } catch (e) {
      st.textContent = "error: " + e.message;
    }
  });
  $("r-run").addEventListener("click", async () => {
    const st = $("r-status");
    st.textContent = "generating (this can take a minute)...";
    try {
      const dataUrl = await readFile($("r-file"));
      const r = await fetch("/api/edit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dataUrl, prompt: $("r-prompt").value, denoise: Number($("r-denoise").value), steps: Number($("r-steps").value) }),
      });
      const j = await r.json();
      st.textContent = r.ok ? "done." : "error: " + (j.error || r.status);
      if (r.ok) showResult($("r-result"), "/out/" + j.jpg.split(/[\\\\/]/).pop(), "works");
    } catch (e) {
      st.textContent = "error: " + e.message;
    }
  });
  $("t-run").addEventListener("click", async () => {
    const st = $("t-status");
    st.textContent = "generating (this can take a minute)...";
    const seed = $("t-seed").value.trim();
    const r = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt: $("t-prompt").value,
        negative: $("t-negative").value,
        steps: Number($("t-steps").value),
        cfg: Number($("t-cfg").value),
        seed: seed ? Number(seed) : undefined,
      }),
    });
    const j = await r.json();
    st.textContent = r.ok ? "done." : "error: " + (j.error || r.status);
    if (r.ok) showResult($("t-result"), "/out/" + j.jpg.split(/[\\\\/]/).pop(), "works");
  });
</script>
</body>
</html>`;
}

/* ---------------- routes ---------------- */

const server = http.createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  try {
    if (req.method === "GET" && (url === "/" || url === "/index.html")) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(ui());
      return;
    }
    if (req.method === "GET" && url.startsWith("/out/")) {
      const file = path.join(STUDIO_OUT, path.basename(url));
      if (!fs.existsSync(file)) return json(res, 404, { error: "not found" });
      const ext = path.extname(file).slice(1);
      res.writeHead(200, { "content-type": ext === "jpg" ? "image/jpeg" : "image/png" });
      fs.createReadStream(file).pipe(res);
      return;
    }
    if (req.method === "POST" && url === "/api/process") {
      const body = await readBody(req);
      const out = await flatIron(dataUrlToBuffer(body.dataUrl), body);
      return json(res, 200, out);
    }
    if (req.method === "POST" && url === "/api/generate") {
      const body = await readBody(req);
      const out = await generateFromPrompt(body);
      return json(res, 200, out);
    }
    if (req.method === "POST" && url === "/api/edit") {
      const body = await readBody(req);
      const out = await generateFromReference(body);
      return json(res, 200, out);
    }
    if (req.method === "POST" && url === "/api/send") {
      const body = await readBody(req);
      const out = await sendToSite(body);
      return json(res, 200, out);
    }
    return json(res, 404, { error: "unknown route" });
  } catch (e) {
    console.error(e && e.stack ? e.stack : e);
    return json(res, 500, { error: String(e && e.message ? e.message : e) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Kanna Image Studio on http://localhost:${PORT}`);
});