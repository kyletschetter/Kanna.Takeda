// Images: the picker modal over the branch's image lists, writing a chosen
// path into the open form, and the file-input upload into raw/inbox.
import { state, getJSON, setDirty } from "./store.ts";
import { esc, toast } from "./dom.ts";
import { friendlyError } from "./errors.ts";

export function applyImageValue(path: string) {
  const form = document.querySelector(".adm-form") as HTMLElement | null;
  if (!form || !state.imageTarget) return;
  const el = form.querySelector(`[data-f="${state.imageTarget}"]`) as HTMLInputElement | null;
  if (el) { el.value = path; setDirty(true); }
}

export function openImagePicker() {
  const modal = document.getElementById("adm-modal") as HTMLElement;
  const works = state.images.works.filter((f) => /\.(jpg|jpeg|png|webp|avif)$/i.test(f));
  modal.innerHTML = `
    <div class="adm-modal-card">
      <div class="adm-modal-head">
        <h3 class="adm-h3">Image library â€” ${esc(state.env)}</h3>
        <button type="button" class="adm-iconbtn" data-action="pick-image-done" aria-label="Close">âœ•</button>
      </div>
      ${works.length ? `
        <p class="adm-label">public/images/works</p>
        <div class="adm-grid">
          ${works.map((f) => `<button type="button" class="adm-grid-item" data-action="pick-image-item" data-image="images/works/${esc(f)}">${esc(f)}</button>`).join("")}
        </div>` : `<p class="adm-help">No images on this branch yet.</p>`}
      ${state.images.inbox.length ? `
        <p class="adm-label">raw/inbox (raw shots, not yet ironed)</p>
        <div class="adm-grid">
          ${state.images.inbox.map((f) => `<button type="button" class="adm-grid-item" data-action="pick-image-item" data-image="raw/inbox/${esc(f)}">${esc(f)}</button>`).join("")}
        </div>` : ""}
    </div>`;
  modal.hidden = false;
}

export function closeImagePicker() {
  const modal = document.getElementById("adm-modal") as HTMLElement;
  modal.hidden = true;
  modal.innerHTML = "";
}

// file input listener (delegated once at boot). The typeof guard lets the
// isolated admin test suite import this module in Node, where there is no DOM.
if (typeof document !== "undefined") {
document.addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  if (input.id !== "adm-file" || !input.files?.length) return;
  const file = input.files[0];
  input.value = "";
  if (file.size > 15 * 1024 * 1024) { toast("That file is over 15 MB â€” shrink it first."); return; }
  toast(`Uploading ${file.name}â€¦`);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("read failed"));
    r.readAsDataURL(file);
  });
  try {
    const { ok, data } = await getJSON("image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ env: state.env, name: file.name, data: dataUrl }),
    });
    if (ok) {
      applyImageValue(data.outputs?.[0] || "");
      state.images.inbox = [...state.images.inbox, data.path?.split("/").pop() || file.name];
      toast(`Uploaded to raw/inbox. After the build it will be at ${data.outputs?.[0] || "images/works/â€¦"}.`);
    } else {
      toast(`Upload failed: ${friendlyError(data.error).msg}`);
    }
  } catch {
    toast("Upload failed â€” network error.");
  }
});
}