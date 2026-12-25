# ADMIN.md — the admin panel

One interface where Kanna (and Kyle) log in and manage everything: work, series,
notes, products, the store URL, and image uploads. Built 2026-12-24.

## Where it lives

- Page: `/admin` (noindex, no links from the site — private by obscurity + auth)
- Client: `src/lib/admin-client.ts` + `src/styles/admin.css` (paper/ink identity, seal-press buttons)
- API: Cloudflare **Pages Functions** in `functions/` (`_lib.js` + `api/admin/*`)
- Content store: `src/content/site.json` — the single source of truth. `src/content/data.ts`
  is a typed loader over it (types, shipping rules, commission tables stay there).

## Environments

| Env | Branch | Deploy |
|---|---|---|
| **Dev** | `dev` | Cloudflare Pages preview deploy (per-branch, automatic) |
| **Prod** | `main` | Cloudflare Pages production deploy |

The admin header has a **Dev/Prod toggle**. Saves commit `site.json` to the selected
branch; that environment rebuilds automatically (~1 min). **Promote to production**
copies `site.json` and any new `raw/inbox/` images from dev to main.

GitHub Pages (the old host, `kyletschetter.github.io/Kanna.Takeda/`) still deploys from
main via `.github/workflows/deploy.yml` until the domain cut-over; Cloudflare becomes
the primary host.

## Auth — both paths

1. **Password** (Kanna): secret `ADMIN_PASSWORD` (plaintext, stored encrypted by Cloudflare)
   or `ADMIN_PASSWORD_HASH` (SHA-256 of `"kt-admin-v1:" + password`, hex). Strict route wins.
2. **GitHub OAuth** (Kyle): button appears when `GITHUB_CLIENT_ID` + `GITHUB_CLIENT_SECRET`
   are set. The GitHub login must be in `ADMIN_GITHUB_LOGINS` (comma-separated).

Sessions: one signed cookie (`kt_admin`, `exp.user.hmac` over `SESSION_SECRET`), 7 days,
HttpOnly/Secure/SameSite=Lax.

## Guards

Every mutation carries an Origin-host check (CSRF second lock), per-IP rate limits
(login 10/15min, KV-backed with memory fallback), full `validateSite()` shape
validation on the content PUT, and upload validation (slugged names, jpg/png magic
bytes, 20MB cap). Threat model and the full control table: `SECURITY.md`.

## Secrets (Cloudflare Pages → Settings → Environment variables)

| Secret | What | Example |
|---|---|---|
| `GITHUB_TOKEN` | Fine-grained PAT: repo `Kanna.Takeda`, **Contents: Read and write** only | `github_pat_…` |
| `SESSION_SECRET` | Random string, signs session cookies | 32+ random chars |
| `ADMIN_PASSWORD` | Kanna's admin password | *(or use the hash below)* |
| `ADMIN_PASSWORD_HASH` | Optional strict form: `sha256("kt-admin-v1:"+password)` hex | |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Optional: GitHub OAuth app for Kyle's sign-in | |
| `ADMIN_GITHUB_LOGINS` | Allowlist, e.g. `kyletschetter,kannatakeda` | |
| `ADMIN_PROD_URL` / `ADMIN_DEV_URL` | Optional: shown as "View site ↗" links | `https://kannatakeda.com` |

**Setup status (2026-12-25):** `SESSION_SECRET` + `ADMIN_PASSWORD` set in both
environments — production via `wrangler pages secret put`, preview via the dashboard
(env vars are wrangler.toml-managed, so the dashboard only accepts Secrets).
`ADMIN_PROD_URL` = `https://kanna-takeda.pages.dev` (production). Pending: `GITHUB_TOKEN`
(fine-grained PAT), optional OAuth ids, `ADMIN_DEV_URL`. KV: the `ADMIN_KV` id lives in
`wrangler.toml`; Pages reads `[[kv_namespaces]]` from it at deploy time and the binding
appears in Settings → Functions for both environments.

Build settings: framework **Astro** (or None), build command `npm run build`,
output directory `dist`. `AstroBase` stays unset on Cloudflare (root path); the GitHub
Actions workflow sets `/Kanna.Takeda/` for the old Pages host. Production branch: `main`.

## GitHub OAuth app (for the sign-in button)

github.com → Settings → Developer settings → OAuth Apps → New:
- Homepage URL: the site URL; callback: `https://<pages-domain>/api/admin/github/callback`
- Put the client id/secret into the Pages secrets above.

## Image flow

Admin **Upload** → commits the file to `raw/inbox/<slug>.jpg|png` on the selected branch
→ next build's `prebuild` runs `tools/flat-iron.mjs` (raw → `public/images/works/`,
field `#FAF6EF`, ratio 4:5, widths 800/1600) → the image is referenced as
`images/works/<slug>-800.jpg`. The **Choose** button opens the library picker
(`public/images/works` + `raw/inbox` listings from the branch).

Uploads go through the Git Blobs/Trees/Commits API (not the Contents API, which caps
at 1MB), so camera-resolution shots commit fine.

## API surface

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/admin/session` | GET | auth state + config flags |
| `/api/admin/login` | POST | password login |
| `/api/admin/logout` | POST | clear cookie |
| `/api/admin/content` | GET / PUT | read / commit `site.json` (`?env=`, body `{env, json}`) |
| `/api/admin/image` | POST | upload to `raw/inbox/` (`{env, name, data}` base64) |
| `/api/admin/images` | GET | library listings (`?env=`) |
| `/api/admin/promote` | POST | dev → main (content + missing inbox images) |
| `/api/admin/github/start` | GET | begin OAuth |
| `/api/admin/github/callback` | GET | finish OAuth, allowlist check |

## Local testing

```
npx wrangler pages dev dist        # serves dist + functions/ together (:8799)
node tools/admin-tests.mjs         # 49 isolated tests, no network
node tools/admin-smoke.mjs         # live integration vs real GitHub (needs GH_TOKEN)
```

The isolated suite covers sessions, password paths, origin checks, rate limits,
upload validation, and `validateSite()` boundaries without touching GitHub; the smoke
test exercises the handlers against the real API (Workers globals are native in Node).

## What she manages where

- **Site content** (work, series, notes, product pages, store URL): this panel.
- **Inventory, stock, orders, payouts**: Payhip (her account; product ids land in
  `commerceId` once connected — see COMMERCE.md).