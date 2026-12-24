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

- GitHub: repo `Kanna.Takeda` (public since 2026-12-23 for free GitHub Pages), default
  branch `main`. Auth via `gh` CLI.
- Git identity is global on this machine: `kyletschetter <kyletschetter@yahoo.com>`.
- Reference research lives in `reference/` (template screens + sampled Instagram posts).
  Use it for art direction; site imagery will come from Kanna's original exports, not Instagram.
- Kanna's contacts for content: email `m.kannatakeda@gmail.com`, IG `@kanna.takeda`,
  unit `@umi_to_syrup` (海とシロップ).

## Conventions

- US English in all code, comments, and copy.
- Front-end work follows the standing design kit at `..\design-kit` (README there):
  copy tokens/components/motion into this repo's styles and fill the token values with
  the paper/ink/seal palette; never fork the kit per project.
- Nami (波) is a separate product in `..\Nami` (private repo): image studio, dark
  workbench identity. Do not style it to match this site; this site does not link to it.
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

Phase 2 DONE (2026-12-23): all pages in EN and JP (52 static pages: home, work index,
series pages, work details, market index, product pages, bag with client-side cart,
commission guide + FormSubmit form, unit, notes, contact, privacy, 404). JP lives in
`src/pages/jp/*` as thin wrapper pages that render the shared page components with
`lang="ja"` (Astro's built-in i18n did not emit a JP tree on this version — keep the
wrapper pattern when adding pages). Content is sample data in `src/content/data.ts`;
Kanna replaces it with her real work (PLAN.md section 7).

Free-stack decisions (all $0): hosting on GitHub Pages (repo made public 2026-12-23 —
Pages free tier requires it) at https://kyletschetter.github.io/Kanna.Takeda/, deployed by
`.github/workflows/deploy.yml` on every push to main; the workflow sets `AstroBase=/Kanna.Takeda/`
and `src/lib/lang.ts` prefixes all internal links with `import.meta.env.BASE_URL`, so the
same code serves any host. Custom domain later is free at the DNS level (buy the name only).
Commerce: Ecwid has no free plan (Starter $5/mo billed annually; plan wall right after
signup — verified 2026-12-24; Ecwid closed out without a plan). Backend decided: **Payhip
free** (Kyle, 2026-12-24); the free-road plan, shipping matrix and break-even math live in
`COMMERCE.md`. His Payhip account is the open item. Forms: FormSubmit (free email forwarding); the first submission sends Kanna a
one-time confirmation link. Bag state lives in localStorage only.

Real Instagram material is wired in: 8 posts copied to public/images/works/ and referenced
from data.ts (valentine-unicorn, graduation-exhibition, christmas-chocolate-box,
box-garden-jacket, jins-weekly, blue-bottle-journal, eton-mess, komogomo-exhibition).
Titles/clients come from her real captions. Items without a photo keep honest tint
placeholders. Image pipeline design (flat-iron recipe, free toolchain) is in IMAGE.md;
the batch script is the first Phase 3 code task once raw shots exist.

Image Studio DONE (2026-12-23), then productized as its own repo `Nami` (private,
github.com/kyletschetter/Nami): production app in Workspace/Nami — engine registry
(local Chroma uncensored default + optional Nano Banana cloud), CLI + JSON API so other
projects and Claude can drive it, PWA workbench on :8730 with taskbar-pinnable icon.
The tools/studio app in this repo remains as the prototype it came from.

Image Studio DONE (2026-12-23): `tools/studio/server.mjs` serves http://localhost:8710 with
three modes — photo flat-iron (sharp pipeline, no GPU), reference+prompt and prompt-only
(local ComfyUI + Chroma1-HD Q8 GGUF, uncensored Apache 2.0) — plus send-to-site into
public/images. Engine start: `C:\Users\kylet\ComfyUI\.venv\Scripts\python.exe
C:\Users\kylet\ComfyUI\main.py --port 8188 --listen 127.0.0.1`; studio start:
`node server.mjs` inside tools/studio.

Phase 5 QA (performance portion) DONE 2026-12-24: Lighthouse desktop perf 0.93 (LCP
1237ms, CLS 0.0074, TBT 0ms, TTFB 238ms) and mobile perf 1.0 (LCP 1407ms, CLS 0,
TBT 0ms); shipped JS 0KB gzipped, all site images 511KB — every budget in PLAN.md
section 8 passes. Reports parse with `node tools/parse-lh.mjs FILE` (handles the
UTF-16+BOM capture PowerShell redirects produce). Shop interaction pass DONE
2026-12-24: add to bag updates the header count and `kt-bag`, the bag page shows the
row with quantity and remove controls, subtotal, checkout and clear; keyboard Tab
lands on the skip link with a 2px seal-colored focus ring.

Motion layer DONE 2026-12-24 (commit 99eecc1): a printed-matter grammar derived for this
project — seal press on controls (lift, press), paper lift on cards with the media
settling under it, clip-wipe boot on the hero heading, staggered panel rise, ink
underline drawn on nav/footer/crumb links, scroll reveals added by script so no-JS never
hides content, toasts with undo on bag clear, badge pulse on count change. Reduced
motion turns every animation and transition off and skips reveals entirely (verified in
both modes on the live site). New motion belongs in base.css's motion layer; use
`window.ktToast` for action feedback.

Remaining QA: form delivery check once the commerce account and a real FormSubmit
confirmation exist, and a pass over work/detail pages.

Phase 3 next: photo session with the flat-iron recipe (`tools/flat-iron.mjs`, wired into
`prebuild`), commerce backend per `COMMERCE.md`, replace remaining placeholders.

Watch item (closed 2026-12-24): the ~8px black band at the viewport top in headless
screenshots at maximum scroll was re-checked on the live desktop capture — the top edge
shows the note-card media and the DOM confirms a tint card there; no black band. Treat
as a capture artifact; glance once more during any real-browser pass.

Chrome links (utility bar, nav, footer, wordmark, language toggle) go through `url()`
in `src/lib/lang.ts` so the deploy base survives; fixed 2026-12-24 (commit a554b4b).
Keep new chrome links on `link()` in `Base.astro`.

Admin panel DONE 2026-12-24: `/admin` route (noindex, private) — one login for Kanna
(password) and Kyle (GitHub OAuth, optional), both configured via Cloudflare Pages
secrets. Pages Functions live in `functions/` (session, login, logout, content, image,
images, promote, github start/callback); writes go through the Git Blobs/Trees/Commits
API so photo-sized uploads commit. Content migrated from inline arrays to
`src/content/site.json`; `data.ts` is now a typed loader over it (types, SHIPPING,
commission tables stay there). Environments: `dev` branch = Cloudflare preview deploy,
`main` = production; the admin header toggles between them and **Promote** copies
content + new raw/inbox images dev -> main. Uploads land in `raw/inbox/` and the
prebuild flat-iron turns them into `public/images/works/<slug>-800.jpg` etc. Full
setup, secrets table, and API surface: `ADMIN.md`. Smoke test: `tools/admin-smoke.mjs`.
Hosting direction: **Cloudflare Pages** (free, unlimited bandwidth, per-branch previews)
becomes the primary host; GitHub Pages keeps serving main until the domain cut-over.
Open items: Kyle buys `kannatakeda.com` (see `..\Domain.md`), Cloudflare account +
connect repo + set secrets, Payhip account, Kanna's real content.

Revamp pass DONE 2026-12-24 (commits 93b9332, 43d9be8): front-end — JP toggle trap
fixed (on a JP page the counterpart links kept the `/jp` prefix, so EN pointed back at
the JP page; `Base.astro` now strips it before mapping); page-swap View Transitions on
internal links (script-gated for reduced motion / modifiers / external); staggered
scroll reveals (`--rv-d`); card hover = stamped offset ink shadow + seal title +
seal focus ring everywhere; `Placeholder.astro` (wax-seal ring + "photo coming ·
写真準備中") replaces every bare KT glyph on photo-less surfaces — cards, heroes,
series, both detail pages, unit portrait (404 keeps its monogram lockup on purpose);
mobile horizontal overflow fixed (hero mobile track and detail-grid stacked track
`minmax(0, 1fr)`, marquee `min-width: 0`). Admin — legend line for the row buttons,
slug relabeled "web address" with help text, "no photo" badges, two-column form grid,
modal fade/pop, row hover lift + stagger. Verified: smoke 7/7, Lighthouse desktop
perf 1.0 (LCP 507ms), 11 routes console-clean, mobile 390px scrollWidth ≤ 390 on
every page, JP/EN round trip live, picker fills the field, beforeunload dirty guard
fires. Lighthouse capture: `lh-home2.json` (untracked).

Failure audit (2026-12-24, commit 6cadc6e) — every failure mode seen that day, its
verdict:
- **sharp was undeclared** — `flat-iron.mjs` imports it; it resolved only as Astro's
  optional transitive dep, so CI's `npm ci` got lucky. Now a devDependency; run
  51573928272 green with it declared.
- **npm audit 5 vulns (2 high: css-select, domutils; 3 moderate: astro/svgo,
  css-what)** — all build-time toolchain (astro → svgo → css-select → css-what/
  domutils); ReDoS advisories against CSS at build time, nothing ships to the
  browser (0KB shipped JS). `npm audit fix --force` breaks Astro's tree.
  **Accepted, do not force-fix.** Revisit only if a fix lands upstream in astro.
- **Cancelled Actions run (51569429158)** — the workflow's own
  `concurrency: cancel-in-progress`: a newer push landed mid-run. By design, not
  a failure.
- **Full-page screenshots show blank cards below the fold** — capture artifact:
  scroll reveals hold opacity 0 until the IntersectionObserver fires, and stitched
  captures don't scroll. Real browsers scroll; DOM check confirms the cards exist
  and reveal. Treat like the black-band watch item.
- **wrangler compatibility-date warning** — silenced by `wrangler.toml`.
- **`.dev.vars` GITHUB_TOKEN is a borrowed `gh auth token`** — expires (hours, not
  days); when the admin shows "Bad credentials", refresh it per `..\Admin.md`.
- **PowerShell `Invoke-WebRequest` drops the Cookie header** in one test path —
  the session flow is correct (node fetch proves it); use node/wrangler for API
  tests, not IWR.
- **`git push main:dev` non-fast-forward** — remote dev held a one-off smoke-test
  commit; fetch then `--force-with-lease`. dev is a disposable preview branch.

Security hardening DONE 2026-12-24 (branch `security/hardening`): every mutation
under `/api/admin/*` now carries an Origin-host guard (CSRF second lock behind
SameSite=Lax), per-IP rate limits (login 10/15min; KV binding `ADMIN_KV` in
production with per-isolate memory fallback), full `validateSite()` shape
validation on the content PUT, slugged upload names + extension whitelist +
JPEG/PNG magic-byte sniff + 20MB cap, and re-slugging on promote. `_headers`
ships nosniff/referrer/permissions site-wide and DENY + `frame-ancestors 'none'`
on `/admin*`. `toggleTargets` moved to `lang.ts` so the JP trap is unit-tested.
Isolated suite `tools/admin-tests.mjs` (49 tests, no network; it caught a real
PNG magic-byte offset bug on first run) runs in CI (`.github/workflows/ci.yml`)
on every push/PR; CodeQL (`codeql.yml`, javascript-typescript + actions, weekly)
and Dependabot (npm + actions) configured. Threat model, accepted risks, and
the one-time production checklist: `SECURITY.md`. Repo settings: secret scanning
+ push protection + dependabot alerts enabled via API 2026-12-24 (they were all
disabled on this public repo). Workflow rule from here on: **branch + PR, not
direct pushes to main.**