# Working on Kanna.Takeda

Repo for Kanna Takeda's personal website (portfolio + goods shop). Read `PLAN.md` first;
it is the source of truth for scope, design tokens, page specs, and milestones.

## Locked decisions (do not reopen without asking Kyle)

- Scope: portfolio **plus** goods shop with real cart/checkout.
- Language: English primary at `/`, Japanese at `/jp/` (Astro i18n).
- Build: Astro SSG, custom code, Shopify headless for commerce, deploy by Kyle.
- Design: keep NOXRANE's editorial scaffold; Kanna's palette/illustration is the soul.
  Tokens live in `PLAN.md` section 3.3/3.4 — implement as `tokens.css` when the site starts.

## Facts you need

- GitHub: repo `Kanna.Takeda` (private), default branch `main`. Auth via `gh` CLI.
- Git identity is global on this machine: `kyletschetter <kyletschetter@yahoo.com>`.
- Reference research lives in `reference/` (template screens + sampled Instagram posts).
  Use it for art direction; site imagery will come from Kanna's original exports, not Instagram.
- Kanna's contacts for content: email `m.kannatakeda@gmail.com`, IG `@kanna.takeda`,
  unit `@umi_to_syrup` (海とシロップ).

## Conventions

- US English in all code, comments, and copy.
- Small commits, one change each, message says what and why.
- No secrets in the repo; `.env*` ignored.
- Before a big change, keep it revertible (commit first, then edit).
- After changing the site, run the build and check Lighthouse budgets from PLAN.md section 8
  before calling it done.

## Current phase

Phase 1 DONE (2026-12-23): Astro scaffold at repo root, `src/styles/tokens.css` +
`base.css` (Kanna palette, fonts, chrome + component styles), `src/layouts/Base.astro`
(utility bar, nav with EN/JP toggle, footer), components (Marquee, ChapterCard,
Breadcrumb, WorkCard, ProductCard, SpecTable, Accordion, EmptyState), pages `/` and
`/styleguide`. Build passes; dev server `npm run dev` on :4321.

Phase 0 still open (see PLAN.md section 9): domain decision, Shopify store,
asset checklist to Kanna.

Phase 2 next: real pages (home, work, market, commission, unit, notes) on the
system built in Phase 1, plus Astro i18n routes `/jp/*`.

Watch item: an ~8px black band appears at the viewport top in headless screenshots
taken at maximum scroll (dev and prod); DOM inspection finds no black element there.
Re-check on real browsers during Phase 5 QA; likely a capture artifact.