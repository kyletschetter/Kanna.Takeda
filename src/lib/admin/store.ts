// Admin store: the mutable state, the API base, the fetch helper, and the
// dirty tracking that guards unsaved edits.
import type { Env, SectionId, Session, SiteJson } from "./types.ts";

export const state = {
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

export const BASE = ((import.meta.env?.BASE_URL as string) || "/").replace(/\/?$/, "/");
export const api = (p: string) => BASE + "api/admin/" + p;

export async function getJSON(path: string, init?: RequestInit) {
  const r = await fetch(api(path), init);
  const data = await r.json().catch(() => ({}));
  if (!r.ok && !init?.method) throw new Error(data.error || `HTTP ${r.status}`);
  return { ok: r.ok, status: r.status, data };
}

export function setDirty(d: boolean) {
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
export function markChange() {
  state.changes += 1;
  setDirty(true);
}

export function confirmDiscard(): boolean {
  if (!state.dirty) return true;
  return window.confirm("You have unsaved changes. Switch anyway and lose them?");
}