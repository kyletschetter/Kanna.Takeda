// App assembly: mountAdmin is the entry admin.astro calls. It fetches the
// session, routes to login or the shell, and attaches the delegated listeners
// the rest of the admin modules render against.
import { state, getJSON, setDirty, confirmDiscard } from "./store.ts";
import { esc } from "./dom.ts";
import { friendlyError } from "./errors.ts";
import { renderLogin } from "./login.ts";
import { renderSection } from "./rows.ts";
import { SECTION_LABEL } from "./fields.ts";
import { addItem, removeItem, save, promote, logout } from "./actions.ts";
import { moveItem, onReorderPointerDown, onReorderPointerMove, onReorderPointerUp, onReorderKeydown } from "./reorder.ts";
import { openImagePicker, closeImagePicker, applyImageValue } from "./images.ts";
import type { Env, SectionId, Session, SiteJson } from "./types.ts";

export async function mountAdmin() {
  const root = document.getElementById("kt-admin") as HTMLElement;
  let session: Session;
  try {
    const { data } = await getJSON("session");
    session = data as Session;
  } catch {
    root.innerHTML = `<p class="adm-boot-error">Could not reach the admin API. On Cloudflare Pages the /api/admin/* functions come from the <code>functions/</code> directory; locally run <code>npx wrangler pages dev dist</code>.</p>`;
    return;
  }
  state.session = session;
  if (!session.authed) {
    renderLogin(root, session);
    return;
  }
  // Shell listeners attach once per mount; renderShell only swaps innerHTML,
  // and env switches re-run bootApp against the same root element.
  root.addEventListener("click", onShellClick);
  root.addEventListener("input", onShellInput);
  // Reorder: drag, drop and keyboard all ride these root listeners; the row
  // markup is replaced on every render but the grip delegation survives it.
  root.addEventListener("pointerdown", onReorderPointerDown);
  root.addEventListener("pointermove", onReorderPointerMove);
  root.addEventListener("pointerup", onReorderPointerUp);
  root.addEventListener("pointercancel", onReorderPointerUp);
  root.addEventListener("keydown", onReorderKeydown);
  window.addEventListener("beforeunload", (e) => {
    if (state.dirty) { e.preventDefault(); e.returnValue = ""; }
  });
  await bootApp(root);
}

async function bootApp(root: HTMLElement) {
  root.innerHTML = `<p class="adm-boot">Loading contentâ€¦</p>`;
  try {
    await Promise.all([loadContent(), loadImages()]);
  } catch (e) {
    const { msg, detail } = friendlyError(e);
    root.innerHTML =
      `<p class="adm-boot-error">${esc(msg)}</p>` +
      (detail && detail !== msg
        ? `<details class="adm-boot-detail"><summary>Technical details</summary><code>${esc(detail)}</code></details>`
        : "");
    return;
  }
  renderShell(root);
}

async function loadContent() {
  const { data } = await getJSON(`content?env=${state.env}`);
  if (data.error) throw new Error(data.error);
  state.site = data.json as SiteJson;
  state.sha = data.sha;
  state.open = -1;
  setDirty(false);
}

async function loadImages() {
  const { data } = await getJSON(`images?env=${state.env}`);
  state.images = { works: data.works || [], inbox: data.inbox || [] };
}

function renderShell(root: HTMLElement) {
  const s = state.session as Session;
  const siteUrl = state.env === "dev" ? s.devUrl : s.prodUrl;
  root.innerHTML = `
    <header class="adm-top">
      <p class="adm-wordmark">Kanna Takeda <span class="adm-wordmark-sub">admin</span></p>
      <div class="adm-envseg" role="group" aria-label="Environment">
        <button type="button" data-env="dev" class="${state.env === "dev" ? "on" : ""}">Dev</button>
        <button type="button" data-env="prod" class="${state.env === "prod" ? "on" : ""}">Prod</button>
      </div>
      <span class="kt-tip kt-tip-b" tabindex="0" data-tip="Dev is the working copy â€” saves commit to the dev branch and the preview rebuilds. Prod is the live site â€” saves commit to main and production rebuilds." aria-label="Dev is the working copy â€” saves commit to the dev branch and the preview rebuilds. Prod is the live site â€” saves commit to main and production rebuilds.">i</span>
      <div class="adm-top-right">
        ${siteUrl ? `<a class="adm-link" href="${esc(siteUrl)}" target="_blank" rel="noopener">View site â†—</a>` : ""}
        ${state.env === "dev"
          ? `<button type="button" class="adm-btn adm-btn-seal" data-action="promote">Promote to production</button>
        <span class="kt-tip kt-tip-b" tabindex="0" data-tip="Copies site.json and any new inbox images from dev to main. Production rebuilds from there." aria-label="Copies site.json and any new inbox images from dev to main. Production rebuilds from there.">i</span>`
          : ""}
        <span class="adm-user">${esc(s.user || "")}</span>
        <button type="button" class="adm-link" data-action="logout">Sign out</button>
      </div>
    </header>
    <nav class="adm-nav" aria-label="Sections">
      ${(["work", "series", "notes", "products", "shop"] as SectionId[])
        .map((id) => `<button type="button" data-section="${id}" class="${state.section === id ? "on" : ""}">${SECTION_LABEL[id]}${id !== "shop" ? ` <span class="adm-count">${(state.site as SiteJson)[id].length}</span>` : ""}</button>`)
        .join("")}
    </nav>
    <main class="adm-main" id="adm-main"></main>
    <footer class="adm-savebar">
      <span class="adm-dirty" title="unsaved changes"></span>
      <span class="adm-dirtycount" id="adm-dirtycount" aria-live="polite"></span>
      <span class="adm-savehint">Saving commits <code>site.json</code> to the <strong>${state.env === "dev" ? "dev" : "main"}</strong> branch â€” that environment rebuilds automatically.</span>
      <span class="adm-savebar-spacer"></span>
      <button type="button" class="adm-btn adm-btn-solid" data-action="save">Save to ${state.env === "dev" ? "dev" : "production"}</button>
    </footer>
    <input type="file" id="adm-file" accept="image/jpeg,image/png" hidden />
    <div class="adm-modal" id="adm-modal" hidden></div>`;

  renderSection(root);
}

function onShellClick(e: Event) {
  const t = e.target as HTMLElement;
  // Backdrop click closes the image picker.
  if ((t as HTMLElement).id === "adm-modal") { closeImagePicker(); return; }
  const envBtn = t.closest("[data-env]");
  if (envBtn) {
    const env = envBtn.getAttribute("data-env") as Env;
    if (env !== state.env && confirmDiscard()) {
      state.env = env;
      state.open = -1;
      bootApp(document.getElementById("kt-admin") as HTMLElement);
    }
    return;
  }
  const secBtn = t.closest("[data-section]");
  if (secBtn) {
    state.section = secBtn.getAttribute("data-section") as SectionId;
    state.open = -1;
    document.querySelectorAll(".adm-nav button").forEach((b) => b.classList.toggle("on", b === secBtn));
    renderSection(document.getElementById("kt-admin") as HTMLElement);
    return;
  }
  const action = t.closest("[data-action]");
  if (action) {
    const name = action.getAttribute("data-action");
    if (name === "save") void save();
    if (name === "promote") void promote();
    if (name === "logout") void logout();
    if (name === "back") { state.open = -1; renderSection(document.getElementById("kt-admin") as HTMLElement); }
    if (name === "add") void addItem();
    if (name === "remove") void removeItem(Number(action.getAttribute("data-index")));
    if (name === "move-up") void moveItem(Number(action.getAttribute("data-index")), -1);
    if (name === "move-down") void moveItem(Number(action.getAttribute("data-index")), 1);
    if (name === "edit") { state.open = Number(action.getAttribute("data-index")); renderSection(document.getElementById("kt-admin") as HTMLElement); }
    if (name === "pick-image") { state.imageTarget = action.getAttribute("data-target") || "image"; state.imageIndex = Number(action.getAttribute("data-index") || 0); openImagePicker(); }
    if (name === "upload-image") { state.imageTarget = action.getAttribute("data-target") || "image"; state.imageIndex = Number(action.getAttribute("data-index") || 0); (document.getElementById("adm-file") as HTMLInputElement).click(); }
    if (name === "pick-image-done") { closeImagePicker(); }
    if (name === "pick-image-item") {
      const imageName = action.getAttribute("data-image") || "";
      applyImageValue(imageName);
      closeImagePicker();
    }
  }
}

function onShellInput(e: Event) {
  const t = e.target as HTMLElement;
  if (t.closest(".adm-savebar")) { setDirty(true); return; }
  if (t.closest("#adm-main")) {
    // A form counts as one change, not one per keystroke.
    if (state.open >= 0 && !state.touched.has(state.open)) {
      state.touched.add(state.open);
      state.changes += 1;
    }
    setDirty(true);
  }
}