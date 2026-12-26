# Kanna.Takeda — handoff for a dedicated chat

Everything a new session needs to continue the Kanna Takeda website. Read this first,
then `AGENTS.md` (working agreements), `PLAN.md` (spec), `COMMERCE.md`, `ADMIN.md`,
`IMAGE.md`, `SECURITY.md` in that order.

## What it is

Kanna Takeda's personal site: portfolio + goods shop, English and Japanese (71 routes,
every page in both languages). Division of labor: the agent drives windowed Playwright
Chrome and wrangler; Kyle does the human-only clicks (logins, reviews, visual calls).

## Where it lives

- Repo: `C:\Users\kylet\Documents\Strata\Workspace\Kanna.Takeda`, **public** on GitHub
  as `kyletschetter/Kanna.Takeda`. Default branch `main`; `dev` is the Cloudflare
  preview branch.
- Prod: Cloudflare Pages `kanna-takeda` → `https://kanna-takeda.pages.dev`
  (prod = `main`, previews = other branches).
- Mirror: GitHub Pages `kyletschetter.github.io/Kanna.Takeda/` (subpath base;
  `src/lib/lang.ts` prefixes every internal link with `BASE_URL`).
- Bench: `npx wrangler pages dev dist --port 8788 --ip 127.0.0.1` (dies on idle;
  restart the job when `ERR_CONNECTION_REFUSED`).

## Current state (2026-12-26)

- `main` carries the repo; after every server-side merge, refresh `dev` (`git fetch`
  then `git push origin origin/main:dev --force-with-lease`). Recent merges: the
  framework + tooling pass, **#21** HANDOVER.md, **#20** JP English-leak audit,
  **#19** admin visual overhaul, **#18** dev-push-trap, **#17** dependency overrides
  (audit 9 → 0 via package.json overrides pinning domutils/css-what/css-select).
- **Framework (committed):** Astro 7 on Node ≥ 22.23.4 — static content site, admin API
  as Cloudflare Pages Functions, flat-iron prebuild, `/jp/*` wrapper i18n. Rationale:
  README §Framework. Package `kanna-takeda` v1.0.0, MIT.
- **JP side is clean**: chrome and the static 404 carry `data-en`/`data-ja` pairs plus
  hrefs and tooltips; an end-of-body inline script flips them when the path is under
  `/jp/`. Marquee items are language pairs. Placeholder captions lead with the page
  language. The 404 is one static file with EN chrome — the swap script is what makes
  the JP 404 Japanese.
- **Admin overhaul**: row grid (grip | position | thumbnail | title+slug+badge | tools),
  red insertion slot during drag, unsaved-changes counter, sentence-case legend.
- Build: 71 pages. Tests: `node tools/admin-tests.mjs` → 55/55.

## Language architecture

- `src/layouts/Base.astro` holds the `L` dictionary per language (nav, utility bar,
  marquee, footer, tips) and renders the chrome. `isJa = props.lang === "ja"`.
- JP pages are thin wrappers in `src/pages/jp/*` rendering shared components with
  `lang="ja"` (Astro's i18n did not emit a JP tree on this version — keep the wrapper
  pattern when adding pages).
- Content pairs: `pick(field, lang)` over `src/content/site.json` (single source of
  truth; `data.ts` is the typed loader).
- Counterpart EN/JP links: `toggleTargets()` in `src/lib/lang.ts` (unit-tested).
- `Base.astro` end-of-body swap script: flips data-pairs when `lang !== "ja"` and the
  path matches `/(^|\/)jp(\/|$)/`. It runs at end of body on purpose — from `<head>`
  the body does not exist yet and nothing swaps.

## Admin and secrets (values are NOT in this repo)

- `/admin`: password + GitHub OAuth; DEV/PROD toggle reads and writes `site.json`
  from the matching branch; promote; image upload into `raw/inbox/`.
- Secrets live in `.dev.vars` (local, gitignored) and as Cloudflare Pages secrets
  (prod): `SESSION_SECRET`, `ADMIN_PASSWORD`, `GITHUB_TOKEN`, `ADMIN_PROD_URL`. The
  admin login password is the `ADMIN_PASSWORD` value, same on both hosts.
- KV namespace `ADMIN_KV` id `21b941bc6a3e4350b3b81a0e7f22b0c7`; CF account
  `62bff075bda4a54498fd266b6c1faa89`.
- `.dev.vars` `GITHUB_TOKEN` is a borrowed `gh auth token` and expires in hours —
  refresh with `$env:GH_TOKEN = gh auth token` on "Bad credentials".

## How to work here (standing rules)

- US English in code, comments, site copy; JA strings human-reviewed.
- Branch + PR, not direct pushes to main. Small commits, why-messages.
- **Dev first, prod last**: all work in dev (local bench + `dev` branch); prod receives
  official pushes only and is inspect-only after.
- After a server-side merge, local main goes stale: push `git push origin origin/main:dev
  --force-with-lease` after a fetch, never `main:dev`.
- Read a file before editing; prefer small edits. Build + admin tests after site changes.
- Full-page screenshots show blank cards below the fold (scroll reveals); DOM-confirm.

## Open items

1. Domain `kannatakeda.com` (workspace `Domain.md`).
2. Payhip account → `COMMERCE.storeUrl` + per-product `commerceId`s.
3. Kanna's real content + photo session (PLAN.md §7, §8).
4. Fine-grained PAT for admin content commits; optional GitHub OAuth app for Kyle.
5. Two GitHub UI toggles: dependabot alerts, secret-scanning validity checks.

## Progress ledger

The cross-project board lives at `../Progress` (project id `kanna`). Stamp a stage
there when a step starts or finishes: `node ../Progress/log.mjs add --project kanna
--request <id> --stage <label> --status done|doing --note <note>`. Proof screenshots
for this project sit in `../Progress/proof/kanna/`.