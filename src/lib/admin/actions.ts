// Structural actions on the content list: add, remove, save, promote, logout.
// Moves live in reorder.ts (they need the drag machinery).
import { state, getJSON, setDirty, markChange } from "./store.ts";
import { toast } from "./dom.ts";
import { friendlyError } from "./errors.ts";
import { renderSection, renderNavCounts, itemLabel } from "./rows.ts";
import { TEMPLATES, readFormIfNeeded } from "./form.ts";
import type { Pair, SectionId, SiteJson } from "./types.ts";

export async function addItem() {
  const section = state.section as Exclude<SectionId, "shop">;
  readFormIfNeeded(section);
  (state.site as SiteJson)[section].push(TEMPLATES[section]());
  state.open = (state.site as SiteJson)[section].length - 1;
  markChange();
  renderSection(document.getElementById("kt-admin") as HTMLElement);
  const form = document.querySelector(".adm-form");
  form?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export async function removeItem(index: number) {
  const section = state.section as Exclude<SectionId, "shop">;
  const item = (state.site as SiteJson)[section][index] as { slug?: string; title?: Pair; name?: Pair };
  const label = itemLabel(item, index);
  if (!window.confirm(`Remove "${label}" from ${section}? (It stays in git history.)`)) return;
  readFormIfNeeded(section);
  (state.site as SiteJson)[section].splice(index, 1);
  state.open = -1;
  markChange();
  renderSection(document.getElementById("kt-admin") as HTMLElement);
  renderNavCounts();
  toast(`Removed "${label}" â€” save to commit.`);
}

export async function save() {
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
      toast(`Saved to ${state.env === "dev" ? "dev" : "production"} â€” rebuilding now.`);
    } else {
      toast(`Save failed: ${friendlyError(data.error).msg}`);
    }
  } catch {
    toast("Save failed â€” network error.");
  }
  btn.disabled = false;
}

export async function promote() {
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
    toast("Promote failed â€” network error.");
  }
  btn.disabled = false;
}

export async function logout() {
  await getJSON("logout", { method: "POST" }).catch(() => null);
  location.reload();
}