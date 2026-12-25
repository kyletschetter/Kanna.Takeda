// Admin panel client. Single-page vanilla TS mounted at /admin.
// Talks to the Pages Functions under <base>/api/admin/*:
//   session, login, logout, content (GET/PUT), image (POST), images (GET), promote (POST)
// Content lives in src/content/site.json; the env toggle picks the branch:
//   dev  -> "dev"  branch (Cloudflare preview deploy)
//   prod -> "main" branch (production deploy)

type Env = "dev" | "prod";
type SectionId = "work" | "series" | "notes" | "products" | "shop";
type Pair = { en: string; ja: string };
type PairLines = { en: string[]; ja: string[] };
type Tint = "lilac" | "butter" | "sky" | "petal";

interface Commerce { backend: string; storeUrl: string }
interface SeriesItem { slug: string; title: Pair; blurb: Pair; tint: Tint }
interface WorkItem {
  slug: string; series: string; title: Pair; year: string; role: Pair; client: Pair;
  story: PairLines; tint: Tint; alt: Pair; image?: string;
}
interface ProductItem {
  slug: string; name: Pair; jpy: string; usd: string; tint: Tint; description: Pair;
  sizes: PairLines; materials: Pair; shipping: Pair; alt: Pair; image?: string; commerceId: string;
}
interface NoteItem {
  slug: string; date: string; category: Pair; title: Pair; excerpt: Pair; body: PairLines; tint: Tint;
  image?: string;
}
interface SiteJson { commerce: Commerce; series: SeriesItem[]; work: WorkItem[]; products: ProductItem[]; notes: NoteItem[] }

interface Session {
  authed: boolean; user?: string; github: boolean; passwordConfigured: boolean;
  prodUrl: string; devUrl: string; repo: string;
}

interface FieldDef {
  k: string;
  t: "text" | "pair" | "lines" | "tint" | "select" | "image" | "date";
  label: string;
  options?: () => { value: string; label: string }[];
}

const TINTS: Tint[] = ["lilac", "butter", "sky", "petal"];

const FIELDS: Record<Exclude<SectionId, "shop">, FieldDef[]> = {
  work: [
    { k: "slug", t: "text", label: "Slug — web address" },
    { k: "series", t: "select", label: "Series", options: () => state.site.series.map((s) => ({ value: s.slug, label: s.title.en || s.slug })) },
    { k: "title", t: "pair", label: "Title" },
    { k: "year", t: "text", label: "Year" },
    { k: "role", t: "pair", label: "Role" },
    { k: "client", t: "pair", label: "Client" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "image", t: "image", label: "Image" },
    { k: "alt", t: "pair", label: "Alt text" },
    { k: "story", t: "lines", label: "Story (one paragraph per line)" },
  ],
  series: [
    { k: "slug", t: "text", label: "Slug — web address" },
    { k: "title", t: "pair", label: "Title" },
    { k: "blurb", t: "pair", label: "Blurb" },
    { k: "tint", t: "tint", label: "Tint" },
  ],
  notes: [
    { k: "slug", t: "text", label: "Slug — web address" },
    { k: "date", t: "date", label: "Date" },
    { k: "category", t: "pair", label: "Category" },
    { k: "title", t: "pair", label: "Title" },
    { k: "excerpt", t: "pair", label: "Excerpt" },
    { k: "body", t: "lines", label: "Body (one paragraph per line)" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "image", t: "image", label: "Image" },
  ],
  products: [
    { k: "slug", t: "text", label: "Slug — web address" },
    { k: "name", t: "pair", label: "Name" },
    { k: "jpy", t: "text", label: "Price (JPY)" },
    { k: "usd", t: "text", label: "Price (USD)" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "description", t: "pair", label: "Description" },
    { k: "sizes", t: "lines", label: "Sizes (one per line)" },
    { k: "materials", t: "pair", label: "Materials" },
    { k: "shipping", t: "pair", label: "Shipping note" },
    { k: "alt", t: "pair", label: "Alt text" },
    { k: "image", t: "image", label: "Image" },
    { k: "commerceId", t: "text", label: "Commerce id (Payhip)" },
  ],
};

const SECTION_LABEL: Record<SectionId, string> = {
  work: "Work", series: "Series", notes: "Notes", products: "Products", shop: "Shop",
};

// ---------- state ----------

const state = {
  session: null as Session | null,
  env: "dev" as Env,
  site: null as SiteJson | null,
  sha: "",
  section: "work" as SectionId,
  open: -1 as number, // index of the item being edited, -1 = list
  dirty: false,
  changes: 0, // unsaved changes: moves, adds, removes, touched forms
  touched: new Set<number>(), // form indexes already counted once
  images: { works: [] as string[], inbox: [] as string[] },
  imageTarget: "", // field key the picker/upload writes into
  imageIndex: 0,
};

const BASE = ((import.meta.env?.BASE_URL as string) || "/").replace(/\/?$/, "/");
const api = (p: string) => BASE + "api/admin/" + p;

async function getJSON(path: string, init?: RequestInit) {
  const r = await fetch(api(path), init);
  const data = await r.json().catch(() => ({}));
  if (!r.ok && !init?.method) throw new Error(data.error || `HTTP ${r.status}`);
  return { ok: r.ok, status: r.status, data };
}

// ---------- helpers ----------

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function toast(message: string, actionLabel?: string, action?: () => void) {
  document.querySelectorAll(".kt-toast").forEach((t) => t.remove());
  const el = document.createElement("div");
  el.className = "kt-toast";
  el.setAttribute("role", "status");
  el.appendChild(document.createTextNode(message));
  if (actionLabel && action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = actionLabel;
    b.addEventListener("click", () => { action(); el.remove(); });
    el.appendChild(b);
  }
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5200);
}

function setDirty(d: boolean) {
  state.dirty = d;
  if (!d) {
    state.changes = 0;
    state.touched.clear();
  }
  const dot = document.querySelector(".adm-dirty");
  if (dot) dot.classList.toggle("on", d);
  const count = document.getElementById("adm-dirtycount");
  if (count) {
    count.textContent =
      state.changes > 1 ? `${state.changes} unsaved changes`
      : state.changes === 1 ? "1 unsaved change"
      : d ? "unsaved changes"
      : "";
  }
}

// One structural change (move, add, remove): counted once, unlike keystrokes.
function markChange() {
  state.changes += 1;
  setDirty(true);
}

function confirmDiscard(): boolean {
  if (!state.dirty) return true;
  return window.confirm("You have unsaved changes. Switch anyway and lose them?");
}

// ---------- boot ----------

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

// ---------- login ----------

const OAUTH_ERRORS: Record<string, string> = {
  "oauth-state": "GitHub sign-in expired — try again.",
  "oauth-config": "GitHub sign-in is not configured yet.",
  "oauth-exchange": "GitHub sign-in failed at the token exchange.",
  "oauth-user": "Could not read the GitHub profile.",
  "oauth-allowlist": "That GitHub account is not on the admin allowlist.",
};

// Turns a raw API/GitHub error into something a human can act on. The technical
// string is kept for the boot error's details drawer and short toasts.
function friendlyError(raw: unknown): { msg: string; detail: string } {
  const s = String(raw ?? "");
  const detail = s.length > 300 ? s.slice(0, 300) + "…" : s;
  if (/-> 401|bad credentials/i.test(s))
    return {
      msg: "GitHub turned the token away — GITHUB_TOKEN is missing or expired. Set a fresh fine-grained token (Contents read/write) in Cloudflare Pages, then redeploy so the new secret takes effect.",
      detail: s,
    };
  if (/-> 403/i.test(s))
    return { msg: "GitHub rejected the token's permissions — it needs Contents read/write on this repo.", detail: s };
  if (/-> 404/i.test(s))
    return { msg: "GitHub path not found — check the repo name and that the branch exists.", detail: s };
  if (/-> 422/i.test(s))
    return {
      msg: "GitHub rejected the commit — usually a stale file sha. Switch environment and back, then try again.",
      detail: s,
    };
  if (/^HTTP \d+$/i.test(s.trim()))
    return { msg: `The admin API answered ${s.trim()} — a Functions error on our side.`, detail: s };
  if (!s) return { msg: "Something went wrong.", detail: "" };
  return { msg: s.split("\n")[0].slice(0, 180), detail: s };
}

function renderLogin(root: HTMLElement, session: Session) {
  const err = new URLSearchParams(location.search).get("err");
  const canPassword = session.passwordConfigured;
  root.innerHTML = `
    <div class="adm-login">
      <div class="adm-login-card">
        <p class="adm-wordmark">Kanna Takeda</p>
        <h1 class="adm-login-title">Admin</h1>
        ${err ? `<p class="adm-login-err">${esc(OAUTH_ERRORS[err] || "Sign-in failed.")}</p>` : ""}
        ${canPassword ? `
          <form class="adm-login-form" id="adm-login-form">
            <label class="adm-label" for="adm-password">Password</label>
            <input class="adm-input" id="adm-password" type="password" autocomplete="current-password" />
            <button class="adm-btn adm-btn-solid" type="submit">Enter</button>
          </form>` : `
          <p class="adm-login-note">No password is configured yet. Set <code>ADMIN_PASSWORD</code> (or <code>ADMIN_PASSWORD_HASH</code>) in the Cloudflare Pages secrets to enable it.</p>`}
        ${session.github ? `
          <div class="adm-login-sep"><span>or</span></div>
          <a class="adm-btn adm-btn-ghost adm-login-github" href="${api("github/start")}">Sign in with GitHub</a>` : ""}
      </div>
    </div>`;
  const form = root.querySelector("#adm-login-form") as HTMLFormElement | null;
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = root.querySelector("#adm-password") as HTMLInputElement;
      const btn = form.querySelector("button") as HTMLButtonElement;
      btn.disabled = true;
      try {
        const { ok, data } = await getJSON("login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: input.value }),
        });
        if (ok) location.reload();
        else {
          toast(data.error === "no password configured" ? "No password configured yet." : "Wrong password.");
          btn.disabled = false;
          input.focus();
        }
      } catch {
        toast("Login failed — network error.");
        btn.disabled = false;
      }
    });
  }
}

// ---------- app shell ----------

async function bootApp(root: HTMLElement) {
  root.innerHTML = `<p class="adm-boot">Loading content…</p>`;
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
      <span class="kt-tip kt-tip-b" tabindex="0" data-tip="Dev is the working copy — saves commit to the dev branch and the preview rebuilds. Prod is the live site — saves commit to main and production rebuilds." aria-label="Dev is the working copy — saves commit to the dev branch and the preview rebuilds. Prod is the live site — saves commit to main and production rebuilds.">i</span>
      <div class="adm-top-right">
        ${siteUrl ? `<a class="adm-link" href="${esc(siteUrl)}" target="_blank" rel="noopener">View site ↗</a>` : ""}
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
      <span class="adm-savehint">Saving commits <code>site.json</code> to the <strong>${state.env === "dev" ? "dev" : "main"}</strong> branch — that environment rebuilds automatically.</span>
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
      const name = action.getAttribute("data-image") || "";
      applyImageValue(name);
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

// ---------- sections ----------

function renderSection(root: HTMLElement) {
  const main = root.querySelector("#adm-main") as HTMLElement;
  const site = state.site as SiteJson;
  if (state.section === "shop") {
    main.innerHTML = renderShop(site);
    return;
  }
  const list = site[state.section] as { slug: string; title?: Pair; name?: Pair; image?: string }[];
  if (state.open >= 0 && state.open < list.length) {
    main.innerHTML = renderForm(state.section, state.open);
    return;
  }
  const showPhotoBadge = state.section === "work" || state.section === "products";
  main.innerHTML = `
    <div class="adm-listhead">
      <h2 class="adm-h2">${SECTION_LABEL[state.section]}</h2>
      <button type="button" class="adm-btn adm-btn-solid" data-action="add">+ Add ${SECTION_LABEL[state.section].replace(/s$/, "")}</button>
    </div>
    <p class="adm-legend">Drag a row by its dots — or focus the dots and use ↑ ↓ — to reorder. The red line shows where the row lands. Click a title to edit it. ✕ asks before removing. Nothing goes live until you save.</p>
    <ul class="adm-list">
      ${list.map((item, i) => {
        const label = item.title?.en || item.name?.en || item.slug;
        const thumb = item.image
          ? `<img src="${BASE}${item.image}" alt="" loading="lazy" />`
          : `<span class="adm-thumb-empty">KT</span>`;
        return `
        <li class="adm-row" data-index="${i}">
          <button
            type="button"
            class="adm-grip"
            data-grip="${i}"
            aria-label="Reorder ${esc(label)} — drag, or focus and press Arrow Up or Arrow Down"
            title="Drag to reorder — or focus and use the arrow keys"
          ><svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true"><circle cx="2.6" cy="3" r="1.5"/><circle cx="7.4" cy="3" r="1.5"/><circle cx="2.6" cy="8" r="1.5"/><circle cx="7.4" cy="8" r="1.5"/><circle cx="2.6" cy="13" r="1.5"/><circle cx="7.4" cy="13" r="1.5"/></svg></button>
          <span class="adm-pos" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
          <span class="adm-thumb" aria-hidden="true">${thumb}</span>
          <button type="button" class="adm-row-title" data-action="edit" data-index="${i}">
            <span class="adm-row-label">${esc(label)}</span>
            <span class="adm-row-slug">${esc(item.slug)}</span>
            ${showPhotoBadge && !item.image ? `<span class="adm-badge" title="No photo yet — the site shows the seal placeholder until one is uploaded">no photo</span>` : ""}
          </button>
          <span class="adm-row-tools">
            <button type="button" class="adm-iconbtn" data-action="move-up" data-index="${i}" ${i === 0 ? "disabled" : ""} aria-label="Move ${esc(label)} up" title="Move up">↑</button>
            <button type="button" class="adm-iconbtn" data-action="move-down" data-index="${i}" ${i === list.length - 1 ? "disabled" : ""} aria-label="Move ${esc(label)} down" title="Move down">↓</button>
            <button type="button" class="adm-iconbtn adm-iconbtn-del" data-action="remove" data-index="${i}" aria-label="Remove ${esc(label)}" title="Remove">✕</button>
          </span>
        </li>`;
      }).join("")}
    </ul>`;
}

function renderShop(site: SiteJson) {
  return `
    <div class="adm-listhead"><h2 class="adm-h2">Shop</h2></div>
    <div class="adm-form">
      <div class="adm-field">
        <span class="adm-label">Backend</span>
        <p class="adm-static">${esc(site.commerce.backend)} — products, stock and orders are managed in Payhip. The store URL below is the only field that lives here.</p>
      </div>
      <div class="adm-field">
        <label class="adm-label" for="f-storeUrl">Store URL</label>
        <input class="adm-input" id="f-storeUrl" data-f="commerce.storeUrl" type="text" value="${esc(site.commerce.storeUrl)}" placeholder="https://payhip.com/kannatakeda" />
        <p class="adm-help">Empty until the Payhip account exists; the bag then hands off by email (see COMMERCE.md).</p>
      </div>
    </div>`;
}

function renderForm(section: Exclude<SectionId, "shop">, index: number) {
  const site = state.site as SiteJson;
  const item = site[section][index] as Record<string, unknown>;
  const fields = FIELDS[section];
  return `
    <div class="adm-listhead">
      <button type="button" class="adm-link" data-action="back">← ${SECTION_LABEL[section]}</button>
      <h2 class="adm-h2">Edit ${esc(String(item.title?.en ?? item.name?.en ?? item.slug ?? "")) || `#${index + 1}`}</h2>
    </div>
    <div class="adm-form" data-index="${index}">
      ${fields.map((f) => renderField(f, item, index)).join("")}
    </div>`;
}

function renderField(f: FieldDef, item: Record<string, unknown>, index: number): string {
  const v = item[f.k];
  const id = `f-${f.k}`;
  switch (f.t) {
    case "text":
      return `<div class="adm-field adm-field-${f.t}"><label class="adm-label" for="${id}">${esc(f.label)}</label>
        <input class="adm-input" id="${id}" data-f="${f.k}" type="text" value="${esc(v)}" />${
        f.k === "slug"
          ? `<p class="adm-help">The piece's web address — lowercase, dashes (e.g. <code>valentine-unicorn</code>). Leave it blank and one is made from the title.</p>`
          : ""
      }</div>`;
    case "date":
      return `<div class="adm-field adm-field-${f.t}"><label class="adm-label" for="${id}">${esc(f.label)}</label>
        <input class="adm-input" id="${id}" data-f="${f.k}" type="date" value="${esc(v)}" /></div>`;
    case "pair": {
      const p = (v || { en: "", ja: "" }) as Pair;
      return `<div class="adm-field adm-field-pair"><span class="adm-label">${esc(f.label)}</span>
        <div class="adm-pairgrid">
          <label class="adm-sublabel">English<input class="adm-input" data-f="${f.k}" data-lang="en" type="text" value="${esc(p.en)}" /></label>
          <label class="adm-sublabel">日本語<input class="adm-input" data-f="${f.k}" data-lang="ja" type="text" value="${esc(p.ja)}" /></label>
        </div></div>`;
    }
    case "lines": {
      const p = (v || { en: [], ja: [] }) as PairLines;
      return `<div class="adm-field adm-field-pair"><span class="adm-label">${esc(f.label)}</span>
        <div class="adm-pairgrid">
          <label class="adm-sublabel">English<textarea class="adm-input adm-textarea" data-f="${f.k}" data-lang="en" rows="5">${esc((p.en || []).join("\n"))}</textarea></label>
          <label class="adm-sublabel">日本語<textarea class="adm-input adm-textarea" data-f="${f.k}" data-lang="ja" rows="5">${esc((p.ja || []).join("\n"))}</textarea></label>
        </div></div>`;
    }
    case "tint":
      return `<div class="adm-field adm-field-${f.t}"><span class="adm-label">${esc(f.label)}</span>
        <div class="adm-tints">${TINTS.map((t) => `
          <label class="adm-tint ${t === v ? "on" : ""}"><input type="radio" name="f-${f.k}" data-f="${f.k}" value="${t}" ${t === v ? "checked" : ""} /><span class="adm-tint-swatch adm-tint-${t}"></span>${t}</label>`).join("")}
        </div></div>`;
    case "select": {
      const opts = f.options ? f.options() : [];
      return `<div class="adm-field adm-field-${f.t}"><label class="adm-label" for="${id}">${esc(f.label)}</label>
        <select class="adm-input" id="${id}" data-f="${f.k}">
          ${opts.map((o) => `<option value="${esc(o.value)}" ${o.value === v ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
        </select></div>`;
    }
    case "image":
      return `<div class="adm-field adm-field-${f.t}"><span class="adm-label">${esc(f.label)}</span>
        <div class="adm-image-row">
          <input class="adm-input" data-f="${f.k}" type="text" value="${esc(v)}" placeholder="images/works/example-800.jpg" />
          <button type="button" class="adm-btn adm-btn-ghost" data-action="pick-image" data-target="${f.k}" data-index="${index}">Choose</button>
          <button type="button" class="adm-btn adm-btn-ghost" data-action="upload-image" data-target="${f.k}" data-index="${index}">Upload</button>
        </div>
        <p class="adm-help">Uploads land in <code>raw/inbox/</code> and flat-iron into <code>public/images/works/</code> on the next build.</p></div>`;
  }
  return "";
}

// ---------- read form back into state ----------

function readForm(section: Exclude<SectionId, "shop">, index: number) {
  const site = state.site as SiteJson;
  const form = document.querySelector(".adm-form") as HTMLElement;
  const item: Record<string, unknown> = { ...(site[section][index] as Record<string, unknown>) };
  for (const f of FIELDS[section]) {
    if (f.t === "text" || f.t === "date") {
      const el = form.querySelector(`[data-f="${f.k}"]`) as HTMLInputElement;
      item[f.k] = el.value.trim();
    } else if (f.t === "pair") {
      const en = form.querySelector(`[data-f="${f.k}"][data-lang="en"]`) as HTMLInputElement;
      const ja = form.querySelector(`[data-f="${f.k}"][data-lang="ja"]`) as HTMLInputElement;
      item[f.k] = { en: en.value.trim(), ja: ja.value.trim() };
    } else if (f.t === "lines") {
      const en = form.querySelector(`[data-f="${f.k}"][data-lang="en"]`) as HTMLTextAreaElement;
      const ja = form.querySelector(`[data-f="${f.k}"][data-lang="ja"]`) as HTMLTextAreaElement;
      const split = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
      item[f.k] = { en: split(en.value), ja: split(ja.value) };
    } else if (f.t === "tint") {
      const el = form.querySelector(`input[data-f="${f.k}"]:checked`) as HTMLInputElement;
      item[f.k] = el.value;
    } else if (f.t === "select") {
      const el = form.querySelector(`[data-f="${f.k}"]`) as HTMLSelectElement;
      item[f.k] = el.value;
    } else if (f.t === "image") {
      const el = form.querySelector(`[data-f="${f.k}"]`) as HTMLInputElement;
      item[f.k] = el.value.trim();
    }
  }
  // Slug hygiene: fill from the title when empty.
  if (!item.slug) {
    const title = (item.title || item.name) as Pair | undefined;
    item.slug = slugify(title?.en || "") || `item-${index + 1}`;
  }
  site[section][index] = item;
  setDirty(true);
}

// ---------- actions ----------

const TEMPLATES: Record<Exclude<SectionId, "shop">, () => Record<string, unknown>> = {
  work: () => ({
    slug: "", series: state.site?.series[0]?.slug || "", title: { en: "", ja: "" }, year: String(new Date().getFullYear()),
    role: { en: "", ja: "" }, client: { en: "", ja: "" }, story: { en: [], ja: [] }, tint: "petal",
    alt: { en: "", ja: "" }, image: "",
  }),
  series: () => ({ slug: "", title: { en: "", ja: "" }, blurb: { en: "", ja: "" }, tint: "lilac" }),
  notes: () => ({
    slug: "", date: new Date().toISOString().slice(0, 10), category: { en: "", ja: "" },
    title: { en: "", ja: "" }, excerpt: { en: "", ja: "" }, body: { en: [], ja: [] }, tint: "sky",
  }),
  products: () => ({
    slug: "", name: { en: "", ja: "" }, jpy: "", usd: "", tint: "butter", description: { en: "", ja: "" },
    sizes: { en: [], ja: [] }, materials: { en: "", ja: "" }, shipping: { en: "", ja: "" }, alt: { en: "", ja: "" },
    image: "", commerceId: "",
  }),
};

async function addItem() {
  const section = state.section as Exclude<SectionId, "shop">;
  readFormIfNeeded(section);
  (state.site as SiteJson)[section].push(TEMPLATES[section]());
  state.open = (state.site as SiteJson)[section].length - 1;
  markChange();
  renderSection(document.getElementById("kt-admin") as HTMLElement);
  const form = document.querySelector(".adm-form");
  form?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function readFormIfNeeded(section: Exclude<SectionId, "shop">) {
  if (state.open >= 0 && document.querySelector(".adm-form")) readForm(section, state.open);
}

async function removeItem(index: number) {
  const section = state.section as Exclude<SectionId, "shop">;
  const item = (state.site as SiteJson)[section][index] as { slug?: string; title?: Pair; name?: Pair };
  const label = item.title?.en || item.name?.en || item.slug || `#${index + 1}`;
  if (!window.confirm(`Remove "${label}" from ${section}? (It stays in git history.)`)) return;
  readFormIfNeeded(section);
  (state.site as SiteJson)[section].splice(index, 1);
  state.open = -1;
  markChange();
  renderSection(document.getElementById("kt-admin") as HTMLElement);
  renderNavCounts();
  toast(`Removed "${label}" — save to commit.`);
}

// ---------- reorder: one move path for buttons, drag and keys ----------

// Pure list move, exported so the isolated admin test suite can exercise the
// reorder core without a DOM.
export function arrayMove<T>(list: T[], from: number, to: number): T[] {
  const next = list.slice();
  if (from < 0 || from >= next.length) return next;
  const clamped = Math.max(0, Math.min(next.length - 1, to));
  const [item] = next.splice(from, 1);
  next.splice(clamped, 0, item);
  return next;
}

function itemLabel(item: { slug?: string; title?: Pair; name?: Pair }, index: number): string {
  return item.title?.en || item.name?.en || item.slug || `#${index + 1}`;
}

// Screen-reader channel for reorder announcements (toasts are visual).
function announce(msg: string) {
  let live = document.getElementById("adm-live");
  if (!live) {
    live = document.createElement("p");
    live.id = "adm-live";
    live.className = "adm-live";
    live.setAttribute("aria-live", "polite");
    (document.getElementById("kt-admin") as HTMLElement).appendChild(live);
  }
  live.textContent = msg;
}

function commitMove(from: number, to: number, opts: { silent?: boolean } = {}): boolean {
  const section = state.section as Exclude<SectionId, "shop">;
  const list = (state.site as SiteJson)[section];
  if (from < 0 || from >= list.length) return false;
  const target = Math.max(0, Math.min(list.length - 1, to));
  if (target === from) return false;
  readFormIfNeeded(section);
  (state.site as SiteJson)[section] = arrayMove(list, from, target);
  if (state.open === from) state.open = target;
  else if (state.open === target) state.open = from;
  markChange();
  renderSection(document.getElementById("kt-admin") as HTMLElement);
  const label = itemLabel((state.site as SiteJson)[section][target] as { slug?: string }, target);
  const msg = `Moved "${label}" to position ${target + 1} of ${list.length}.`;
  announce(msg);
  if (!opts.silent) toast(msg + " Save to commit.");
  const row = document.querySelectorAll(".adm-row")[target];
  if (row) {
    row.classList.add("adm-settle");
    (row.querySelector(".adm-grip") as HTMLElement | null)?.focus();
  }
  return true;
}

async function moveItem(index: number, dir: number) {
  commitMove(index, index + dir);
}

// ---------- reorder: pointer drag ----------

interface DragState {
  idx: number;
  to: number;
  startY: number;
  row: HTMLElement;
  rows: HTMLElement[];
  heights: number[];
  offsets: number[]; // live shuffle offset per row, for slot-line math
  slot: HTMLElement; // the red insertion line that follows the pointer
  pointerId: number;
  moved: boolean;
}
let drag: DragState | null = null;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clearDragTransforms(rows: HTMLElement[]) {
  rows.forEach((r) => {
    r.style.transform = "";
    r.style.transition = "";
  });
}

function onReorderPointerDown(e: Event) {
  const grip = (e.target as HTMLElement).closest?.(".adm-grip") as HTMLElement | null;
  if (!grip) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const main = document.getElementById("adm-main") as HTMLElement | null;
  if (!main) return;
  const rows = [...main.querySelectorAll<HTMLElement>(".adm-row")];
  const idx = Number(grip.getAttribute("data-grip"));
  const row = rows[idx];
  if (!row) return;
  const list = main.querySelector(".adm-list");
  if (!list) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  const slot = document.createElement("li");
  slot.className = "adm-slot";
  slot.setAttribute("aria-hidden", "true");
  list.appendChild(slot);
  drag = {
    idx,
    to: idx,
    startY: e.clientY,
    row,
    rows,
    heights: rows.map((r) => r.offsetHeight),
    offsets: rows.map(() => 0),
    slot,
    pointerId: e.pointerId,
    moved: false,
  };
  row.classList.add("adm-dragging");
}

function onReorderPointerMove(e: Event) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const dy = e.clientY - drag.startY;
  if (!drag.moved && Math.abs(dy) < 3) return;
  drag.moved = true;
  drag.row.style.transform = `translateY(${dy}px)`;
  const list = document.querySelector(".adm-list") as HTMLElement | null;
  if (!list) return;
  const py = e.clientY - list.getBoundingClientRect().top;
  // Insertion slot = how many other rows sit above the pointer.
  let to = 0;
  drag.rows.forEach((r, i) => {
    if (i === drag.idx) return;
    if (r.offsetTop + r.offsetHeight / 2 < py) to++;
  });
  drag.to = to;
  // The other rows shuffle out of the way; the lifted row floats over the gap.
  const h = drag.heights[drag.idx];
  const ease = reducedMotion() ? "" : "transform 180ms cubic-bezier(0.2, 0.7, 0.3, 1)";
  drag.rows.forEach((r, i) => {
    if (i === drag.idx) return;
    let off = 0;
    if (i > drag.idx && i <= to) off = -h;
    else if (i < drag.idx && i >= to) off = h;
    drag.offsets[i] = off;
    r.style.transition = ease;
    r.style.transform = off ? `translateY(${off}px)` : "";
  });
  // The red line snaps to the boundary the row will land on.
  const centers = drag.rows
    .map((r, i) => ({ i, c: r.offsetTop + drag.offsets[i] + drag.heights[i] / 2 }))
    .filter((o) => o.i !== drag.idx);
  const top =
    to === 0 ? 0
    : to >= centers.length ? list.offsetHeight
    : (centers[to - 1].c + centers[to].c) / 2;
  drag.slot.style.top = `${Math.round(top)}px`;
  drag.slot.classList.add("on");
}

function onReorderPointerUp(e: Event) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const { idx, to, moved, row, rows, slot } = drag;
  drag = null;
  slot.remove();
  row.classList.remove("adm-dragging");
  row.style.transform = "";
  clearDragTransforms(rows);
  if (moved && to !== idx) commitMove(idx, to);
}

function onReorderKeydown(e: Event) {
  const grip = (e.target as HTMLElement).closest?.(".adm-grip") as HTMLElement | null;
  if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const idx = Number(grip.getAttribute("data-grip"));
  commitMove(idx, idx + (e.key === "ArrowUp" ? -1 : 1));
}

function renderNavCounts() {
  const site = state.site as SiteJson;
  document.querySelectorAll(".adm-nav [data-section]").forEach((b) => {
    const id = b.getAttribute("data-section") as SectionId;
    const count = b.querySelector(".adm-count");
    if (count && id !== "shop") count.textContent = String(site[id].length);
  });
}

async function save() {
  const section = state.section;
  if (section !== "shop") readFormIfNeeded(section);
  else {
    const site = state.site as SiteJson;
    const el = document.querySelector('[data-f="commerce.storeUrl"]') as HTMLInputElement | null;
    if (el) site.commerce.storeUrl = el.value.trim();
  }
  const btn = document.querySelector('[data-action="save"]') as HTMLButtonElement;
  btn.disabled = true;
  try {
    const { ok, data } = await getJSON("content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ env: state.env, json: state.site }),
    });
    if (ok) {
      setDirty(false);
      toast(`Saved to ${state.env === "dev" ? "dev" : "production"} — rebuilding now.`);
    } else {
      toast(`Save failed: ${friendlyError(data.error).msg}`);
    }
  } catch {
    toast("Save failed — network error.");
  }
  btn.disabled = false;
}

async function promote() {
  if (!window.confirm("Promote dev to production? Content and any new raw/inbox images copy to main; production rebuilds.")) return;
  const btn = document.querySelector('[data-action="promote"]') as HTMLButtonElement;
  btn.disabled = true;
  try {
    const { ok, data } = await getJSON("promote", { method: "POST" });
    if (ok) {
      toast(`Promoted to production${data.images?.length ? ` (+${data.images.length} image${data.images.length > 1 ? "s" : ""})` : ""}. Production is rebuilding.`);
    } else {
      toast(`Promote failed: ${friendlyError(data.error).msg}`);
    }
  } catch {
    toast("Promote failed — network error.");
  }
  btn.disabled = false;
}

async function logout() {
  await getJSON("logout", { method: "POST" }).catch(() => null);
  location.reload();
}

// ---------- images ----------

function applyImageValue(path: string) {
  const form = document.querySelector(".adm-form") as HTMLElement | null;
  if (!form || !state.imageTarget) return;
  const el = form.querySelector(`[data-f="${state.imageTarget}"]`) as HTMLInputElement | null;
  if (el) { el.value = path; setDirty(true); }
}

function openImagePicker() {
  const modal = document.getElementById("adm-modal") as HTMLElement;
  const works = state.images.works.filter((f) => /\.(jpg|jpeg|png|webp|avif)$/i.test(f));
  modal.innerHTML = `
    <div class="adm-modal-card">
      <div class="adm-modal-head">
        <h3 class="adm-h3">Image library — ${esc(state.env)}</h3>
        <button type="button" class="adm-iconbtn" data-action="pick-image-done" aria-label="Close">✕</button>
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

function closeImagePicker() {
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
  if (file.size > 15 * 1024 * 1024) { toast("That file is over 15 MB — shrink it first."); return; }
  toast(`Uploading ${file.name}…`);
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
      toast(`Uploaded to raw/inbox. After the build it will be at ${data.outputs?.[0] || "images/works/…"}.`);
    } else {
      toast(`Upload failed: ${friendlyError(data.error).msg}`);
    }
  } catch {
    toast("Upload failed — network error.");
  }
});
}