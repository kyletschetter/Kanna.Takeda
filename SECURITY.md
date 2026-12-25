# SECURITY.md — the admin panel's threat model and controls

The site is static (Astro SSG, no database, no server-rendered user input). The
entire external attack surface is the **admin panel**: nine Pages Functions
under `/api/admin/*` that authenticate, read/write `src/content/site.json` and
`raw/inbox/` in the repo, and one OAuth path. Everything below exists because
of that.

## Threat model

| Threat | Control |
|---|---|
| Brute-forced admin password | Per-IP rate limit: 10 attempts / 15 min (`LIMITS.login`), KV-backed in production, per-isolate memory locally. 429 + Retry-After. |
| Stolen/guessed session cookie | `exp.user.hmac` token, HMAC-SHA256 over `SESSION_SECRET`, constant-time compare, 7-day expiry, HttpOnly + Secure + SameSite=Lax. |
| CSRF on the write endpoints | SameSite=Lax (cross-site POST carries no cookie) **plus** Origin-host match on every mutation (`originGuard`), 403 on mismatch. |
| Clickjacking the login/save panel | `_headers`: `X-Frame-Options: DENY` + `CSP frame-ancestors 'none'` on `/admin*`. |
| Malicious or disguised upload | Slugged filename (no traversal), `.jpg/.png` extension whitelist, **magic-byte sniff** (FF D8 FF / 89 50 4E 47), 20 MB decoded cap, per-IP rate limit 30/10 min. |
| Poisoned content PUT | `validateSite()` at the boundary: slug pattern, tint enum, backend enum, https storeUrl, pair/line shapes, date format, image-path pattern, duplicate slugs, orphan series refs, item caps, 2 MB json cap. Invalid = 400, nothing commits. |
| Promote copying a bad name | Copied inbox names re-slugged; unsluggable names skipped. |
| Token scope | `GITHUB_TOKEN` is a fine-grained PAT: **Contents R/W on this repo only** (least privilege). Sessions never expose it; it stays server-side. |
| Secret leakage | Secrets live in Cloudflare Pages secrets / `.dev.vars` (gitignored). `.dev.vars` proven never committed; repo history pickaxe-clean (2026-12-24). GitHub secret scanning + push protection enabled. |
| Dependency drift | Dependabot (npm + actions, weekly); CI runs `npm ci` + build + tests on every push/PR; CodeQL weekly. |

## Known, accepted

- **npm audit: 5 vulns (2 high)** — build-time toolchain only (astro → svgo →
  css-select → css-what/domutils). ReDoS against CSS at build time; nothing
  ships (0 KB shipped JS). `audit fix --force` breaks Astro's tree. Do not
  force-fix; revisit when upstream ships a fix.
- **Rate limiter without KV** degrades to per-isolate memory (still limits
  bursts). Production should bind `ADMIN_KV` (see below).
- **No full CSP yet** — the site ships inline scripts in `Base.astro`; a real
  `script-src` needs nonces or hashes. `frame-ancestors` is in via `_headers`;
  full CSP is the next hardening step after the UI/UX pass.
- **`ADMIN_PASSWORD` plaintext** in a Cloudflare secret (encrypted at rest) is
  accepted for day one; `ADMIN_PASSWORD_HASH` is the strict form when ready.

## Commands

```
node tools/admin-tests.mjs        # isolated suite, no network (49 tests)
node tools/admin-smoke.mjs        # live integration vs real GitHub (needs GH_TOKEN)
npm run build                     # 61 pages; prebuild flat-irons raw/
npx wrangler pages dev dist       # local host + functions (:8799)
```

CI (`.github/workflows/ci.yml`) runs build + the isolated suite on every push
and PR. CodeQL and Dependabot run on schedule.

## Repo security checklist (Settings > Code security and analysis)

- [x] Secret scanning — enabled via API 2026-12-24 (`PATCH /repos/{o}/{r}` accepts
      `security_and_analysis`; it was disabled on this public repo)
- [x] Push protection — enabled via API, same call
- [x] Dependabot **security updates** — enabled via API, same call; `.github/dependabot.yml`
      committed (npm + github-actions, weekly). It opened four PRs the day the config
      landed; #2 (sharp in tools/studio) merged after a studio smoke test.
- [x] CodeQL workflow — javascript-typescript + actions, push/PR/weekly
- [ ] Dependabot **alerts** — the API's `security_and_analysis` object does not expose
      alerts; check the toggle in Settings > Code security and analysis (updates are
      demonstrably working regardless)
- [ ] Secret-scanning **validity checks** — also not PATCH-able; one toggle on the same
      page. Reduces push-protection false positives; nice-to-have, not a control gap.

## Production setup (one-time)

1. [x] Cloudflare Pages project connected to the repo — `kanna-takeda` (2026-12-25),
       Astro preset, build `npm run build`, output `dist`, prod branch `main`,
       preview = all other branches. Live at `https://kanna-takeda.pages.dev`.
2. [~] Secrets — `SESSION_SECRET` + `ADMIN_PASSWORD` set in production (wrangler) and
       preview (dashboard); `ADMIN_PROD_URL` set (production). Remaining: `GITHUB_TOKEN`
       (fine-grained PAT, Contents R/W, this repo only), optional OAuth ids +
       `ADMIN_GITHUB_LOGINS`, `ADMIN_DEV_URL`.
3. [x] KV namespace — `ADMIN_KV` created 2026-12-25 (id `21b941bc6a3e4350b3b81a0e7f22b0c7`),
       id pasted into `wrangler.toml` (PR #11 — Pages reads `[[kv_namespaces]]` from it at
       deploy time; the `PASTE_KV_NAMESPACE_ID` placeholder failed Function publish with
       Error 8000022). Binding shows in project Settings → Functions, both environments.
4. [x] `_headers` ships — first successful deploy log: "Parsed 2 valid header rules".