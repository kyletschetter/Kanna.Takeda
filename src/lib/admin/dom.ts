// DOM helpers shared by the admin modules: escaping, slug cleanup, the toast,
// and the screen-reader live region.
export function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function toast(message: string, actionLabel?: string, action?: () => void) {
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

// Screen-reader channel for reorder announcements (toasts are visual).
export function announce(msg: string) {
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