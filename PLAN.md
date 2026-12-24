# KANNA TAKEDA — site specification

**Owner:** Kyle (build) + Kanna Takeda (design/content)
**Subject:** graphic designer / illustrator, Tokyo (Instagram @kanna.takeda, unit @umi_to_syrup)
**Structure reference:** the NOXRANE editorial store template (research screens in
`reference/template/`) — kept for structure and discipline only; Kanna's palette and
illustration are the soul.

## 1. Goal and success criteria

A production-grade personal website: editorial portfolio, goods shop, commissions.
Launch = all true:

1. Every page shipped in EN and JA with real content (no placeholders).
2. Shop: add to bag, checkout, confirmation — through Payhip once connected.
3. Commission form delivers a real email to Kanna.
4. Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.
5. Chrome/Safari/Edge/Firefox, desktop and 360px phone.
6. Kanna updates work, products, and notes from `/admin` without calling Kyle.
7. Indexed with correct title, description, and social preview card.

**Measured budgets (PLAN §6):** LCP < 2.0s, CLS < 0.1, shipped JS as close to 0 as the
motion layer allows, home images < 600KB. Last measured (2026-12-24): desktop perf
1.0, LCP 507ms, CLS 0.00007, TBT 0, 0KB shipped JS.

## 2. Voice

Warm, plain, first-person-adjacent third person. Short sentences. No fashion jargon, no
startup jargon. Japanese copy written natively, never machine-translated; Kanna or a
native reviewer signs off every JA string.

## 3. Design tokens (implemented in `src/styles/tokens.css`)

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FAF6EF` | Page background (warm cream) |
| `--ink` | `#191614` | Text, hairlines, buttons, footer |
| `--seal` | `#E03A2A` | The single accent: flags, marquee, hover, focus rings, seal motif |
| `--lilac` | `#C9D4F0` | Tint 1 |
| `--butter` | `#F5E39A` | Tint 2 |
| `--sky` | `#B9D3EE` | Tint 3 |
| `--petal` | `#F4CBD8` | Tint 4 |
| `--mute` | `#6E675F` | Secondary text (AA on paper) |

Rules: ink text on every pastel (contrast ≥ 7:1). One accent per view. Pastels appear as
full-bleed fields or card tints — never button fills except the commission CTA.

| Role | Face | Notes |
|---|---|---|
| Display (giant caps) | Anton | `clamp(3.5rem, 10vw, 8rem)`, uppercase, tight tracking |
| Editorial accent | Instrument Serif italic | Kickers, credits, pull quotes |
| Body / UI | Public Sans | 17px body; 11px uppercase micro-labels, +0.08em tracking |
| Japanese | Noto Sans JP | JA routes |
| Hand-lettering | Her own, as images/SVG | Never a substitute font |

Fonts self-hosted (woff2), `font-display: swap`.

Grid: 12 columns, 24px gutters desktop / 16px mobile; 8px spacing scale; 1px ink
hairlines. Work imagery 4:5, product imagery 1:1, on flat tint fields. Her line-art is
allowed to break the grid. Motion grammar: seal press on controls, paper lift on cards,
clip-wipe reveals on scroll, ink underline on links, view-transition page swaps — all
off under `prefers-reduced-motion`.

## 4. Information architecture

```
/                        Home
/jp/                     Home (JA)
/work                    Work index
/work/[series]           Series page (chapter-by-chapter)
/work/[series]/[slug]    Work detail (case study)
/market                  Market (goods shop index)
/market/[slug]           Product page
/bag                     Bag (cart, empty state)
/commission              Commission guide + inquiry form
/unit                    About + umi_to_syrup
/notes, /notes/[slug]    Studio notes
/contact                 Email + socials
/privacy                 Legal
/404                     "This line isn't drawn yet"
/admin                   Admin panel (noindex, auth-gated — ADMIN.md)
```

Every JP route is a thin wrapper (`src/pages/jp/*`) rendering the shared components
with `lang="ja"`. Chrome on every page: black utility bar (commissions open, marquee,
studio notes) → nav (left links, centered wordmark, EN|JP toggle, bag count) → footer
(four columns + socials + copyright).

## 5. Page map (what each page is)

- **Home** — kicker, 3-panel hero strip with chapter credit card, giant caps headline,
  lede, two CTAs; promises marquee; series tiles with piece counts; latest work strip;
  market teaser; notes teaser; unit band.
- **Work index** — head with piece count; card grid (photo on tint, title, series, year).
- **Series page** — full-bleed chapters with credit cards (client/year/role), chapter
  kickers, prev/next links, ink-band intertitles.
- **Work detail** — breadcrumb; image + meta table (series/year/role/client); two-paragraph
  story; commission CTA band.
- **Market** — head with piece count; product cards (1:1 on tint, name, ¥ + $ prices).
- **Product page** — breadcrumb; image gallery; name + prices; description; size/finish
  chips; add to bag; details accordion (materials, shipping, returns).
- **Bag** — line items with qty steppers, subtotal, shipping quote at both sides of the
  ¥8,000 threshold, checkout handoff (Payhip or mailto — COMMERCE.md), empty state.
- **Commission** — four steps; tier spec table (deliverables, revisions, files, timeline,
  from-price); inquiry form (FormSubmit); FAQ accordion.
- **Unit** — portrait (placeholder until real), bio, client/exhibition list, unit band.
- **Notes** — index cards (category, date, title) + detail pages.
- **Contact / privacy / 404** — mailto + socials; plain-language legal; monogram lockup.

## 6. Performance and accessibility budget

LCP < 2.0s (4G), CLS < 0.1, TBT ≈ 0, total shipped JS minimal (the motion layer is
inline in `Base.astro`; the admin chunk loads only on `/admin`), home images < 600KB.
WCAG 2.2 AA: seal focus-visible rings, skip link, full keyboard path through shop and
forms, ink-on-pastel contrast checked. Reports parse with `node tools/parse-lh.mjs FILE`.

## 7. Content sourcing (what Kanna delivers)

Site imagery from her original files, not Instagram (IG compresses and crops): export
≥ 2000px, 4:5 work / 1:1 products, sRGB; shoot per IMAGE.md (reference card first,
straight-on, one field color).

- 8–12 work pieces across ≥ 3 series: images, title, series, year, client, role,
  two-paragraph story (EN; JA drafted, reviewed by her).
- 6–10 market products: photos on flat fields, name, prices, sizes, materials, shipping.
- 4–6 notes (IG caption rewrites are fine).
- Portrait + unit images; press kit; JP review of all EN copy.
- Alt text written for every image at build time (describe the drawing).

## 8. Open items

1. **Domain** — `kannatakeda.com` (verified available 2026-12-24; workspace `Domain.md`).
2. **Cloudflare Pages** — connect repo, set secrets, bind `ADMIN_KV` (ADMIN.md, SECURITY.md).
3. **Payhip account** — then `storeUrl` + per-product `commerceId`; checkout switches
   from mailto to the Payhip cart with no code change (COMMERCE.md).
4. **Kanna's real content** — replaces the sample entries in `site.json`.
5. **Photo session** — raw shots into `raw/`, flat-iron does the rest (IMAGE.md).
6. Two UI toggles in GitHub Settings > Code security (dependabot alerts, validity
   checks — SECURITY.md).

Deferred to v2: search, blog comments, newsletter.