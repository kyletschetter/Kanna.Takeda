# Kanna.Takeda

Personal website for **Kanna Takeda** — graphic designer and illustrator, Tokyo.
Portfolio, goods shop (prints, stickers, zines), and commissions. English at `/`,
Japanese at `/jp/`. Cream paper, warm ink, seal red, four pastel tints.

Static Astro site. No database: content lives in `src/content/site.json`, the admin
panel at `/admin` edits it through the GitHub API, and the build irons raw photos
into uniform site images. Commerce hands off to **Payhip** (free plan) once the store
exists; until then checkout hands off by email.

## Repo layout

```
src/pages/        EN routes; /jp/* are thin wrappers over the same components
src/layouts/      Base.astro — chrome (utility bar, nav, footer), motion runtime
src/components/   Cards, marquee, breadcrumbs, accordion, placeholder, etc.
src/content/      site.json (the content) + data.ts (typed loader, shipping, tiers)
src/lib/          lang.ts (locale links, toggle targets), admin-client.ts
src/styles/       tokens.css (design tokens) + base.css (site) + admin.css
functions/        Cloudflare Pages Functions — the /admin API (see ADMIN.md)
tools/            flat-iron.mjs (image pipeline), tests, lighthouse parser
public/           images, favicon, _headers (security headers)
raw/              photo intake; prebuild flat-irons it into public/images/works
reference/        research assets: 14 template screens, 8 sampled Instagram posts
```

## Run it

```
npm run dev                       # dev server on :4321
npm run build                     # prebuild flat-irons raw/, then Astro build (61 pages)
node tools/admin-tests.mjs        # 49 isolated tests, no network
node tools/admin-smoke.mjs        # live integration vs GitHub (needs GH_TOKEN)
npx wrangler pages dev dist       # local host + admin functions on :8799
```

## Deploy

- **Production:** `main` → Cloudflare Pages (primary host) and GitHub Pages
  (`kyletschetter.github.io/Kanna.Takeda/`) until the domain cut-over.
- **Dev:** `dev` branch → Cloudflare preview deploy.
- Workflow rule: **branch + PR, not direct pushes to main.**

## Docs

| File | What it is |
|---|---|
| [PLAN.md](PLAN.md) | The site's spec: voice, tokens, IA, page map, budget, open items |
| [AGENTS.md](AGENTS.md) | Working agreements, current state, watch items |
| [ADMIN.md](ADMIN.md) | The admin panel: auth, secrets, API surface, image flow |
| [COMMERCE.md](COMMERCE.md) | Payhip free-road decision, shipping rules, checkout handoff |
| [IMAGE.md](IMAGE.md) | The flat-iron pipeline: how photos become uniform site images |
| [SECURITY.md](SECURITY.md) | Threat model, controls, accepted risks, production checklist |

## Working agreements

- US English in all code, comments, and site copy; every JA string human-reviewed.
- Commits: small, one change each, message says what and why.
- No secrets in the repo; `.env*`, `.dev.vars`, `.wrangler/` ignored.
- After changing the site: build + Lighthouse budgets (PLAN.md) before calling it done.