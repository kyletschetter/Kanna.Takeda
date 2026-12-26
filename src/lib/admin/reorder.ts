// Reordering: one move path for buttons, drag and keys. arrayMove is the pure
// list core (the isolated admin test suite exercises it without a DOM); the
// pointer handlers do the live shuffle and the red insertion slot.
import { state, markChange } from "./store.ts";
import { toast, announce } from "./dom.ts";
import { renderSection, itemLabel } from "./rows.ts";
import { readFormIfNeeded } from "./form.ts";
import type { SectionId, SiteJson } from "./types.ts";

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

export async function moveItem(index: number, dir: number) {
  commitMove(index, index + dir);
}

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

export function onReorderPointerDown(e: Event) {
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

export function onReorderPointerMove(e: Event) {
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

export function onReorderPointerUp(e: Event) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const { idx, to, moved, row, rows, slot } = drag;
  drag = null;
  slot.remove();
  row.classList.remove("adm-dragging");
  row.style.transform = "";
  clearDragTransforms(rows);
  if (moved && to !== idx) commitMove(idx, to);
}

export function onReorderKeydown(e: Event) {
  const grip = (e.target as HTMLElement).closest?.(".adm-grip") as HTMLElement | null;
  if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const idx = Number(grip.getAttribute("data-grip"));
  commitMove(idx, idx + (e.key === "ArrowUp" ? -1 : 1));
}