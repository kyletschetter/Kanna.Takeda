// The edit form: the per-section field schema rendering, the new-item
// templates, and reading the form back into the store.
import { state, setDirty } from "./store.ts";
import { esc, slugify } from "./dom.ts";
import { FIELDS, TINTS, SECTION_LABEL } from "./fields.ts";
import type { FieldDef, Pair, PairLines, SectionId, SiteJson } from "./types.ts";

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

export function renderForm(section: Exclude<SectionId, "shop">, index: number) {
  const site = state.site as SiteJson;
  const item = site[section][index] as Record<string, unknown>;
  const fields = FIELDS[section];
  return `
    <div class="adm-listhead">
      <button type="button" class="adm-link" data-action="back">â† ${SECTION_LABEL[section]}</button>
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
          ? `<p class="adm-help">The piece's web address â€” lowercase, dashes (e.g. <code>valentine-unicorn</code>). Leave it blank and one is made from the title.</p>`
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
          <label class="adm-sublabel">æ—¥æœ¬èªž<input class="adm-input" data-f="${f.k}" data-lang="ja" type="text" value="${esc(p.ja)}" /></label>
        </div></div>`;
    }
    case "lines": {
      const p = (v || { en: [], ja: [] }) as PairLines;
      return `<div class="adm-field adm-field-pair"><span class="adm-label">${esc(f.label)}</span>
        <div class="adm-pairgrid">
          <label class="adm-sublabel">English<textarea class="adm-input adm-textarea" data-f="${f.k}" data-lang="en" rows="5">${esc((p.en || []).join("\n"))}</textarea></label>
          <label class="adm-sublabel">æ—¥æœ¬èªž<textarea class="adm-input adm-textarea" data-f="${f.k}" data-lang="ja" rows="5">${esc((p.ja || []).join("\n"))}</textarea></label>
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

// Read the open form back into the store. Called before any structural change
// so an edited form is never lost behind a move, add or remove.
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

export function readFormIfNeeded(section: Exclude<SectionId, "shop">) {
  if (state.open >= 0 && document.querySelector(".adm-form")) readForm(section, state.open);
}

export { TEMPLATES };