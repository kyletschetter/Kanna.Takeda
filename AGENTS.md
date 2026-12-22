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

Phase 0 (see PLAN.md section 9): domain decision, Shopify store, asset checklist to Kanna.
Phase 1 (design tokens + styleguide) is the first code work. Nothing site-related is built yet.