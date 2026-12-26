// Chrome motion runtime: orchestrated boot, scroll reveals, the toast bus,
// view-transition page swaps, and the bag pulse. Base.astro imports initChrome
// and calls it once at the end of body. The CSS lives in base.css's motion
// layer. Hidden states are added by script only, so JS-off keeps everything
// visible.

declare global {
  interface Window {
    ktToast: (message: string, actionLabel?: string, action?: () => void) => void;
  }
}

export function initChrome() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  bootHeadings(reduce);
  initScrollReveals(reduce);
  initToast();
  initViewTransitions(reduce);
  initBagPulse(reduce);
}

// The display heading and lede rise once on boot.
function bootHeadings(reduce: boolean) {
  const heading = document.querySelector("main .display");
  if (heading && !reduce) heading.classList.add("wipe-in");
  const lede = document.querySelector("main .lede");
  if (lede && !reduce) lede.classList.add("rise-in");
}

// Scroll reveals + photo settles run on one rAF-throttled geometry check
// instead of IntersectionObserver: IO can miss elements during fast or
// programmatic scrolling and they stay hidden forever, while this re-checks
// every queued element on every scroll frame.
function initScrollReveals(reduce: boolean) {
  if (reduce) return;
  const perParent = new Map<Element, number>();
  const pending: Element[] = [];
  for (const el of document.querySelectorAll(
    ".section, .work-card, .product-card, .note-card, .chapter-card"
  )) {
    const n = perParent.get(el.parentElement) || 0;
    perParent.set(el.parentElement, n + 1);
    el.style.setProperty("--rv-d", `${Math.min(n, 5) * 70}ms`);
    el.classList.add("reveal");
    pending.push(el);
  }
  // Photos that were not painted yet at boot settle in as they enter. Eager
  // images already complete skip the class entirely (no double animation over
  // the hero's boot rise).
  for (const img of document.querySelectorAll("main img")) {
    if (img.complete && img.naturalWidth > 0 && img.loading !== "lazy") continue;
    img.classList.add("kt-img");
    pending.push(img);
  }
  let ticking = false;
  const check = () => {
    ticking = false;
    const edge = window.innerHeight * 0.94; // the old rootMargin of -6%
    for (let i = pending.length - 1; i >= 0; i--) {
      const el = pending[i];
      const r = el.getBoundingClientRect();
      if (r.top < edge && r.bottom > 0) {
        el.classList.add("in");
        pending.splice(i, 1);
      }
    }
  };
  const queue = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(check);
    // rAF stalls in occluded or backgrounded windows (the compositor stops
    // producing frames); a plain timer guarantees the check still runs.
    // check() is idempotent and cheap, so a double run is harmless.
    setTimeout(check, 150);
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });
  window.addEventListener("load", queue);
  check();
  // Poll net: while anything is still pending, re-check periodically. Timers
  // fire even in occluded/background windows where frames and scroll events
  // starve, so nothing can hide forever. Self-clears when the last element
  // reveals.
  const poll = window.setInterval(() => {
    check();
    if (pending.length === 0) window.clearInterval(poll);
  }, 400);
  setTimeout(queue, 1500);
}

// The toast bus. Bag and admin flows call window.ktToast for action feedback.
function initToast() {
  window.ktToast = (message, actionLabel, action) => {
    document.querySelectorAll(".kt-toast").forEach((t) => t.remove());
    const el = document.createElement("div");
    el.className = "kt-toast";
    el.setAttribute("role", "status");
    el.appendChild(document.createTextNode(message));
    if (actionLabel && action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = actionLabel;
      b.addEventListener("click", () => {
        action();
        el.remove();
      });
      el.appendChild(b);
    }
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  };
}

// Page-swap motion: internal same-origin links cross-fade through the View
// Transitions API when the browser has it. Reduced motion, modifier clicks,
// external links and same-page anchors fall through to a plain navigation.
function initViewTransitions(reduce: boolean) {
  type ViewTransitionDocument = Document & {
    startViewTransition?: (updateCallback: () => void) => { finished: Promise<void> };
  };
  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition !== "function" || reduce) return;
  document.addEventListener("click", (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>("a");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
    let u;
    try {
      u = new URL(href, location.href);
    } catch {
      return;
    }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    doc.startViewTransition?.(() => {
      location.href = u.href;
    });
  });
}

// The bag count pulses when it changes.
function initBagPulse(reduce: boolean) {
  const count = document.getElementById("bag-count");
  if (!count || reduce) return;
  let prev = count.textContent;
  new MutationObserver(() => {
    if (count.textContent !== prev) {
      prev = count.textContent;
      count.classList.remove("pulse");
      void count.offsetWidth;
      count.classList.add("pulse");
    }
  }).observe(count, { childList: true, characterData: true, subtree: true });
}