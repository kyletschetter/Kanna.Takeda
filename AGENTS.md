# Working on Kanna.Takeda

Repo for Kanna Takeda's personal website (portfolio + goods shop). `PLAN.md` is the
spec; this file is the working agreement and the current state.

## Facts you need

- GitHub: `kyletschetter/Kanna.Takeda` (public for free GitHub Pages), default branch
  `main`; `dev` is the Cloudflare preview branch. Auth via `gh` CLI.
- Git identity is global: `kyletschetter <kyletschetter@yahoo.com>`.
- Kanna's contacts: `m.kannatakeda@gmail.com`, IG `@kanna.takeda`, unit `@umi_to_syrup`
  (海とシロップ).
- Live hosts: Cloudflare Pages project `kanna-takeda` → `https://kanna-takeda.pages.dev`
  (primary; connected 2026-12-25 — production = `main`, previews = other branches;
  admin login verified on both) and GitHub Pages at `kyletschetter.github.io/Kanna.Takeda/`
  (subpath base; `src/lib/lang.ts` prefixes all internal links with `BASE_URL`, so the
  same code serves any host).

## Framework (committed)

Astro 7 on Node ≥ 22.23.4 — the committed framework, not an accident of the start.
Rationale and stack notes live in README §Framework (single source of truth). Package
identity: `kanna-takeda` v1.0.0, MIT. `npm test` (55) and `npm run bench` are the
standing checks; `.vscode/` tasks point at the same scripts.

## Conventions

- US English in all code, comments, and site copy. JA strings human-reviewed.
- Small commits, one change each; message says what and why.
- **Branch + PR, not direct pushes to main** (dependabot PRs that touch workflow files
  need the gh token's `workflow` scope; git-side merge is the workaround).
- No secrets in the repo; `.env*`, `.dev.vars`, `.wrangler/` ignored.
- JP routes are thin wrappers in `src/pages/jp/*` rendering the shared components with
  `lang="ja"` (Astro's built-in i18n did not emit a JP tree on this version — keep the
  wrapper pattern when adding pages).
- Chrome links (utility bar, nav, footer, wordmark, language toggle) go through `url()`
  / `link()` in `Base.astro` so the deploy base survives.
- Counterpart EN/JP links come from `toggleTargets()` in `src/lib/lang.ts` (unit-tested);
  the current path carries the `/jp` prefix on JP pages and the counterpart must strip it.
- Motion lives in `base.css`'s motion layer; use `window.ktToast` for action feedback.
- After changing the site: build + Lighthouse budgets (PLAN.md §6) before calling it done.

## Workflow: dev first, prod last (standing rule, 2026-12-25)

- **All work happens in dev** — local `wrangler pages dev` plus the `dev` branch /
  PR flow. Prod is never a workspace: no editing, fixing, or experimenting there.
- **Session start: back up dev to git.** Run `git status` before any other work;
  anything uncommitted gets committed and pushed to the working branch so a bad
  destroy is always recoverable. (Backup commits go straight to the working branch;
  the branch+PR rule still governs what ships.)
- **Prod only receives official pushes** — a merge to main, or a deliberate
  `wrangler pages deploy` announced as the ship moment — then verify there.
- **Prod follow-up is inspect-only**: reproduce a claimed or found bug there,
  confirm it, then go to dev, confirm it's repeatable there, fix in dev, test,
  push to prod, repeat. No side-effect clicks, no secret changes on prod outside
  the ship moment.

## What exists now (2026-12-26)

- **Pages:** 71 static routes — home, work index/series/details, market, product pages,
  bag (client-side cart in localStorage), commission guide + FormSubmit form, unit,
  notes, contact, privacy, 404, styleguide — all in EN and JP.
- **Content:** `src/content/site.json` is the single source of truth; `data.ts` is a
  typed loader over it (types, SHIPPING, commission tiers). Real Instagram-derived
  imagery is wired in; photo-less items show the seal placeholder (`Placeholder.astro`).
- **Commerce:** Payhip free-road (COMMERCE.md). Shipping quoted at both sides of the
  ¥8,000 threshold; checkout is a mailto handoff while `storeUrl` is empty; buy buttons
  appear per-product once `commerceId` exists.
- **Admin panel:** `/admin` (ADMIN.md) — password (Kanna) + GitHub OAuth (Kyle),
  dev/prod branch toggle, promote, image upload into `raw/inbox/`. Client lives in
  `src/lib/admin/`, one module per concern; `admin-client.ts` is the entry.
- **Image pipeline:** `tools/flat-iron.mjs` runs in `prebuild` over `raw/` →
  `public/images/works/` (IMAGE.md). The local studio (`tools/studio/`,
  IMAGE-STUDIO.md) covers one-off shots and ComfyUI experiments.
- **Security:** guards, rate limits, validation, magic bytes, headers (SECURITY.md);
  55-test isolated suite in `tools/admin-tests.mjs`; CI + CodeQL + Dependabot.
- **Motion:** seal press, paper lift, clip-wipe reveals, ink underlines, view-transition
  page swaps, staggered reveals; reduced motion turns everything off.

## Open items

1. Domain `kannatakeda.com` (workspace `Domain.md`).
2. Cloudflare Pages — **done 2026-12-25** (project, secrets, `ADMIN_KV`, login verified
   prod + preview). Remaining: `GITHUB_TOKEN` fine-grained PAT for admin content commits,
   optional GitHub OAuth app for Kyle's sign-in (ADMIN.md §Secrets).
3. Payhip account → `storeUrl` + `commerceId`s.
4. Kanna's real content + photo session (PLAN.md §7, §8).
5. Two GitHub UI toggles: dependabot alerts, secret-scanning validity checks.

## Watch items (capture/test artifacts, not bugs)

- **Full-page screenshots show blank cards below the fold** — scroll reveals hold
  opacity 0 until the IntersectionObserver fires and stitched captures don't scroll.
  Real browsers scroll; DOM-confirmed. Same family as the old ~8px black band artifact.
- **`Invoke-WebRequest` drops the Cookie header** in one test path — the session flow is
  correct (node fetch proves it); use node or wrangler for API tests, not IWR.
- **`.dev.vars` GITHUB_TOKEN is a borrowed `gh auth token`** — expires in hours; when the
  admin shows "Bad credentials", refresh it (`$env:GH_TOKEN = gh auth token`).
- **`git push main:dev` non-fast-forward** — remote dev can hold a one-off commit;
  fetch then `--force-with-lease`. dev is disposable.
- **`git push origin main:dev` pushes the LOCAL main ref** — after a merge done
  server-side (gh pr merge), local main goes stale and the push silently demotes dev
  to the old tip (happened 2026-12-25: dev fell back to ef24a71 and the admin's DEV
  env served 9 works). Push `origin/main:dev` after a fetch, or check the pushed sha
  in the push output against `git rev-parse origin/main`.
- **Cancelled Actions runs** — `concurrency: cancel-in-progress` on push: a newer push
  landing mid-run cancels the older one. By design.

## Plan, prove, push
- New work starts with the `plan-first` skill, and every change follows `prove-it` (both in `~/.agents/skills`).
- Done means `prove.mjs gate` printed PASS. Until then pushing is locked. The tests it runs are in `.prove/config.json`.
- A fresh clone has no lock yet: run `node ~/.agents/skills/prove-it/scripts/prove.mjs init` in it once.
