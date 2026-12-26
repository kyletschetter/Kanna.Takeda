// Section rendering: the item list (rows with grip, thumb, tools), the shop
// settings pane, the nav counts, and the shared row label.
import { state, BASE } from "./store.ts";
import { esc } from "./dom.ts";
import { SECTION_LABEL } from "./fields.ts";
import { renderForm } from "./form.ts";
import type { Pair, SectionId, SiteJson } from "./types.ts";

export function itemLabel(item: { slug?: string; title?: Pair; name?: Pair }, index: number): string {
  return item.title?.en || item.name?.en || item.slug || `#${index + 1}`;
}

export function renderSection(root: HTMLElement) {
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
    <p class="adm-legend">Drag a row by its dots â€” or focus the dots and use â†‘ â†“ â€” to reorder. The red line shows where the row lands. Click a title to edit it. âœ• asks before removing. Nothing goes live until you save.</p>
    <ul class="adm-list">
      ${list.map((item, i) => {
        const label = itemLabel(item, i);
        const thumb = item.image
          ? `<img src="${BASE}${item.image}" alt="" loading="lazy" />`
          : `<span class="adm-thumb-empty">KT</span>`;
        return `
        <li class="adm-row" data-index="${i}">
          <button
            type="button"
            class="adm-grip"
            data-grip="${i}"
            aria-label="Reorder ${esc(label)} â€” drag, or focus and press Arrow Up or Arrow Down"
            title="Drag to reorder â€” or focus and use the arrow keys"
          ><svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true"><circle cx="2.6" cy="3" r="1.5"/><circle cx="7.4" cy="3" r="1.5"/><circle cx="2.6" cy="8" r="1.5"/><circle cx="7.4" cy="8" r="1.5"/><circle cx="2.6" cy="13" r="1.5"/><circle cx="7.4" cy="13" r="1.5"/></svg></button>
          <span class="adm-pos" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
          <span class="adm-thumb" aria-hidden="true">${thumb}</span>
          <button type="button" class="adm-row-title" data-action="edit" data-index="${i}">
            <span class="adm-row-label">${esc(label)}</span>
            <span class="adm-row-slug">${esc(item.slug)}</span>
            ${showPhotoBadge && !item.image ? `<span class="adm-badge" title="No photo yet â€” the site shows the seal placeholder until one is uploaded">no photo</span>` : ""}
          </button>
          <span class="adm-row-tools">
            <button type="button" class="adm-iconbtn" data-action="move-up" data-index="${i}" ${i === 0 ? "disabled" : ""} aria-label="Move ${esc(label)} up" title="Move up">â†‘</button>
            <button type="button" class="adm-iconbtn" data-action="move-down" data-index="${i}" ${i === list.length - 1 ? "disabled" : ""} aria-label="Move ${esc(label)} down" title="Move down">â†“</button>
            <button type="button" class="adm-iconbtn adm-iconbtn-del" data-action="remove" data-index="${i}" aria-label="Remove ${esc(label)}" title="Remove">âœ•</button>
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
        <p class="adm-static">${esc(site.commerce.backend)} â€” products, stock and orders are managed in Payhip. The store URL below is the only field that lives here.</p>
      </div>
      <div class="adm-field">
        <label class="adm-label" for="f-storeUrl">Store URL</label>
        <input class="adm-input" id="f-storeUrl" data-f="commerce.storeUrl" type="text" value="${esc(site.commerce.storeUrl)}" placeholder="https://payhip.com/kannatakeda" />
        <p class="adm-help">Empty until the Payhip account exists; the bag then hands off by email (see COMMERCE.md).</p>
      </div>
    </div>`;
}

export function renderNavCounts() {
  const site = state.site as SiteJson;
  document.querySelectorAll(".adm-nav [data-section]").forEach((b) => {
    const id = b.getAttribute("data-section") as SectionId;
    const count = b.querySelector(".adm-count");
    if (count && id !== "shop") count.textContent = String(site[id].length);
  });
}