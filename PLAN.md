# KANNA TAKEDA — Website Production Plan

**Owner:** Kyle (build) + Kanna Takeda (design/content)
**Reference:** NOXRANE — Fashion & Clothing Store Website Template (Behance, TNCFlow Designs)
**Subject:** Kanna Takeda — Graphic Designer / Illustrator, Tokyo (Instagram: @kanna.takeda)
**Date:** 2026-12-23
**Status:** Plan for approval. Nothing built yet.

---

## 0. Locked decisions (confirmed with Kyle, 2026-12-23)

| Decision | Choice |
|---|---|
| Scope | Portfolio **plus** a goods shop (prints, stickers, zines) with real cart/checkout |
| Language | English primary, Japanese toggle (`/` = EN, `/jp/` = JA) |
| Build | Custom code (Astro SSG), deployed by Kyle; Kanna edits content via simple files/CMS |

Everything below assumes these three. If any changes, Sections 5–8 need revisiting.

---

## 1. Goal and success criteria

**Goal.** A production-grade personal website that presents Kanna's work as an editorial
portfolio, sells her goods, and books commissions — built on the structural DNA of the
NOXRANE template but reskinned and rewritten as unmistakably *hers*.

**Success criteria (launch = all true):**
1. Every page from Section 5 shipped in EN and JA, with real content (no lorem).
2. Shop: a visitor can add a print to the cart, check out, and get a confirmation email.
3. Commission form delivers a real email to Kanna with the visitor's message.
4. Lighthouse: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95 on mobile.
5. Works on Chrome/Safari/Edge/Firefox, desktop and 360px-wide phone.
6. Kanna can update work entries, products, and notes without calling Kyle.
7. Google indexes the site with correct title, description, and social preview card.

---

## 2. Research findings

### 2.1 Reference template — what NOXRANE actually is

A monochrome editorial fashion-store template (Figma/Webflow/Framer/HTML5). Its power is
**discipline**, not decoration: one ink color, one paper color, one red accent, giant
condensed uppercase headlines, hairline rules, and an editorial grid that treats a shop
like a magazine. Screen inventory (14 reference images saved in `reference/template/`):

| # | Screen | Key structure to reuse |
|---|---|---|
| 01 | Lookbook hero | Breadcrumb `HOME / LOOKBOOK`, giant caps headline over full-bleed photo, black "chapter credit card" overlay (chapter no., title, location/date, photo+styling credits) |
| 04 | Home hero | 3-panel photo strip, caps headline centered over it, intro paragraph + two CTA buttons (`SHOP WOMEN` / `SHOP MEN`), black marquee ticker of value props, `SHOP BY CATEGORY` section start |
| 02 | Shop grid | Section head `THE WINTER UNIFORM / 28 PIECES`, toolbar row (Filter / Sort / Categories / Colors / Size / Price), product card grid (photo, name, price) |
| 03 | Product page | Breadcrumb, 2-up photo gallery, name + price, short description, size selector row, `ADD TO BAG` (black) + `VIEW IN LOOKBOOK` (outline), DETAILS accordion |
| 05/08 | Bag empty state | Caps headline `SHOPPING BAG EMPTY`, one line, single CTA `SHOP THE LOOKBOOK` |
| 06/09 | Lookbook chapter | Full-bleed photo, chapter credit card, next-chapter link |
| 07/10 | Journal list | `THE QUIET LAYERING SYSTEM` head + 4 article cards (category tag, date, title) |
| 12 | Size guide | Dense spec table, cm/in unit toggle, measurement diagrams, fit notes — the template's "proof of care" page |
| 13 | Footer | 4 link columns (About / Shop / Help / Legal) + social icons + wordmark + copyright |
| 11 | Home variant | Same hero with `COLLECTION IV / AW 2026` kicker — shows the hero supports a seasonal kicker line |
| 14 | Author promo | (TNCFlow ad — ignore) |

**Persistent chrome (every page):** black utility bar (left: HELP / TRACK ORDER / STORIES;
center: shipping promise; right: LOGIN & SAVED STATUS / EN) → white main nav (left links:
NEW IN, WOMEN, MEN, OUTERWEAR, FOOTWEAR, JOURNAL, SALE in red; **centered wordmark**;
right: search, account, bag count).

### 2.2 Kanna's brand, read from her Instagram (@kanna.takeda)

- **Profile:** Graphic Designer / Illustrator. Tokyo, Japan. Bio invites commissions by DM or
  email (`m.kannatakeda@gmail.com`). Member of a design unit: **@umi_to_syrup** (海とシロップ).
  1,804 followers, 217 posts. Highlights: *Graduation Work*, *works*, *market* (she already
  sells goods — confirms the shop decision).
- **Visual language (from sampled posts, saved in `reference/instagram/`):**
  - Whimsical **line-art characters** with flat, saturated fills; hand-drawn flowers, suns,
    rain, birds, unicorns.
  - **Packaging design** work (chocolate boxes) shot on a bold red backdrop — pastel product
    against a loud single-color field.
  - **Palette in her work:** warm cream/off-white paper, ink-black linework, seal red, plus
    pastels — lilac/light blue, butter yellow, petal pink, sky blue.
  - **Typography in her work:** playful hand-lettering and cute display faces inside her
    illustrations; the packaging uses a refined serif/sans lockup.
  - **Tone:** warm, witty, gentle; "soft and strange in a good way."
- **What is NOT in her work:** the NOXRANE look (cold monochrome, fashion photography).
  That coldness becomes the *scaffold*; her color and illustration become the *soul*.

### 2.3 The translation rule (keep vs. change)

| NOXRANE keeps | Kanna changes |
|---|---|
| Editorial grid, hairline rules, whitespace discipline | Paper color (cream), ink (warm black), seal-red accent, pastel chapter tints |
| Giant condensed caps headlines | Same scale, but chapters/series framed as her illustration series; hand-drawn elements allowed to overlap the grid |
| Utility bar + centered wordmark nav | Same layout; her links and a **EN/JP language toggle** in the right slot |
| Lookbook chapters with credit cards | **Work series** chapters with client/year/role credit cards |
| Shop grid + product page + bag | **Market** grid + product page + bag (prints/stickers/zines) |
| Journal | **Notes** (studio process posts) |
| Size guide (dense spec table) | **Commission guide** — same density of useful detail, about commissions |
| Marquee ticker | Same component; her own promises ("COMMISSIONS OPEN — SHIPS FROM TOKYO — …") |
| Monochrome photography | Her illustration/packaging imagery on colored fields |

---

## 3. Brand direction — "Kanna's own"

### 3.1 Name and wordmark

- Site wordmark: **KANNA TAKEDA** (uppercase, condensed display face), centered in the nav
  exactly where NOXRANE puts its logo. Optional monogram for favicon/social: `KT` line-drawn
  in her ink style.
- Unit credit always present in footer + About: `umi_to_syrup (海とシロップ)`.

### 3.2 Voice

Warm, plain, first-person-adjacent third person. Short sentences. No fashion jargon, no
startup jargon. Example microcopy in Appendix B. Japanese copy is written natively (not
machine-translated) — Kanna or a native reviewer signs off every JA string.

### 3.3 Color tokens (derived from her posts)

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FAF6EF` | Page background (warm cream) |
| `--ink` | `#191614` | Text, hairlines, buttons, footer bar |
| `--seal` | `#E03A2A` | Single accent: sale/market flags, marquee, hover states, seal motif |
| `--lilac` | `#C9D4F0` | Chapter tint 1 |
| `--butter` | `#F5E39A` | Chapter tint 2 |
| `--sky` | `#B9D3EE` | Chapter tint 3 |
| `--petal` | `#F4CBD8` | Chapter tint 4 |
| `--mute` | `#6E675F` | Secondary text (AA on paper) |

Rules: ink text on every pastel (contrast ≥ 7:1). One accent per view. Pastels appear as
full-bleed fields behind imagery or as chapter tints — never as button fills except the
commission CTA, which uses `--seal`.

### 3.4 Typography

| Role | Face | Notes |
|---|---|---|
| Display (giant caps) | **Anton** (fallback: Archivo Black / Impact) | NOXRANE-scale headlines: `clamp(3.5rem, 10vw, 8rem)`, tight tracking, uppercase |
| Editorial accent | **Instrument Serif** italic | Chapter credits, pull quotes, "chapter I —" kickers |
| Body / UI | **Public Sans** (fallback: system-ui) | 16–18px body; 11–12px uppercase micro-labels with +0.08em tracking |
| Japanese | **Noto Sans JP** | Loaded only for JA routes; same scale as EN |
| Hand-lettering | Her own lettering, as images/SVG | Never a substitute font |

All fonts self-hosted (woff2), `font-display: swap`, subset per route.

### 3.5 Grid, spacing, imagery

- 12-column grid, 24px gutters desktop / 16px mobile; 8px spacing scale; hairlines 1px ink.
- Imagery: full-bleed where NOXRANE is full-bleed; product photos on flat pastel fields
  (her packaging-post staging), 4:5 for work, 1:1 for products.
- Her line-art characters are allowed to **break the grid** (overlap a headline, peek from
  behind a card) — this is the signature that makes the site hers.
- Motion: marquee ticker (pauses on hover), 200ms hover zoom on work cards, no parallax,
  no scroll-jacking. `prefers-reduced-motion` kills the marquee and zoom.

---

## 4. Information architecture

```
/                    Home
/jp/                 Home (JA)
/work                Work index (all series)
/jp/work
/work/[series]       Series page (lookbook-style chapters)
/work/[series]/[slug]  Work detail (case study)
/market              Market (goods shop index)
/jp/market
/market/[slug]       Product page
/bag                 Bag (empty state / cart)
/commission          Commission guide + inquiry form  ← the "size guide" role
/jp/commission
/unit                About + umi_to_syrup
/jp/unit
/notes               Journal index
/jp/notes
/notes/[slug]        Note detail
/contact             Short contact page (email, socials)
/jp/contact
/privacy             Legal
/legal (JP: /jp/privacy)
/404                 Custom 404 with her illustration
```

**Primary nav (mirrors NOXRANE row):** `WORK  MARKET  UNIT  NOTES  COMMISSION` … centered
wordmark … right: `EN | JP` toggle + bag icon with count.
**Utility bar (black):** left: `COMMISSIONS OPEN` (links to /commission), `INSTAGRAM`;
center marquee: rotating promises (Appendix B); right: language toggle mirror + `STUDIO NOTES`.

No search on v1 (small site); add later only if needed.

---

## 5. Page-by-page specification

Every page shares the chrome (utility bar + nav + footer) and the breadcrumb pattern
`HOME / …` from the reference.

### 5.1 Home (`/`)
1. **Hero** (NOXRANE 04/11 pattern): kicker line `SERIES IV — 2026` (Instrument Serif italic),
   3-panel image strip of her best work (one illustration scene, one packaging shot, one
   editorial piece), giant caps headline over it: her current umbrella, e.g.
   **`SMALL WORLDS, DRAWN BY HAND`**, intro paragraph (3 sentences), two CTAs:
   `SEE THE WORK` (solid ink) / `SHOP THE MARKET` (outline). Chapter credit card overlay
   on the middle panel: `CHAPTER I — CHARACTERS / drawn in Tokyo, 2026 / illustration by K. T.`
2. **Marquee ticker** (ink bar, cream text): promises + `COMMISSIONS OPEN FOR SPRING 2027`.
3. **Shop by category → "Work by series"** (NOXRANE 04 bottom): 3–4 tinted tiles
   (lilac/butter/sky/petal), each a series with a hand-drawn icon, name, piece count.
4. **Latest work strip**: 3 recent work cards (photo, title, series tag).
5. **Market teaser**: `FROM THE MARKET — 12 PIECES` head + 4 product cards + `ALL PIECES`.
6. **Notes teaser**: 2 note cards.
7. **Unit band**: one-line about + link to /unit.
8. Footer.

### 5.2 Work index (`/work`)
Head: `THE DRAWN RECORD` + `NN PIECES` (mirrors `THE WINTER UNIFORM / 28 PIECES`).
Toolbar row (Filter by series / Sort by newest) — functional, client-side.
Card grid: work photo on pastel field, title, series tag, year. Cards link to work detail.

### 5.3 Series page (`/work/[series]`) — the lookbook role
Chapter-by-chapter full-bleed images with credit cards (client, year, role, medium) exactly
like NOXRANE chapters; chapter kickers `CHAPTER I — …` in Instrument Serif italic; each
chapter links forward/backward. Between chapters, one ink-band intertitle with a line of
her voice (Appendix B).

### 5.4 Work detail (`/work/[series]/[slug]`)
Breadcrumb `HOME / WORK / [SERIES]`. Left: 2-up gallery (mirrors product gallery).
Right column (sticky): title, series/year/role/client meta table (hairline rows — the size-guide
density applied to case studies), 2-paragraph story (problem → what she drew), process
images if available, `NEXT PIECE →` link. Commission CTA band at bottom: `WANT SOMETHING
DRAWN? START A COMMISSION`.

### 5.5 Market index (`/market`) — the shop role
Head: `THE MARKET — NN PIECES`. Toolbar: sort (newest / price), category filter
(prints / stickers / zines / other). Product cards: 1:1 photo on flat pastel field, name,
price in ¥ and USD. Hover: zoom + `ADD` quick button that adds to bag without leaving page.

### 5.6 Product page (`/market/[slug]`)
Mirrors NOXRANE product page 1:1: breadcrumb `HOME / MARKET / …`; 2-up gallery; name +
price; one-line description; **variant selector = size/finish** (e.g. A4 / A3; matte /
glossy) as the size row; `ADD TO BAG` (solid) + `SEE IT IN THE STUDIO` (outline, links to
the work that inspired it); DETAILS accordion (materials, print shop, shipping, returns).
Shipping/returns copy adapted from her reality (ships from Tokyo, world shipping toggle).

### 5.7 Bag (`/bag`)
Cart drawer + full page. Empty state mirrors reference exactly: `SHOPPING BAG EMPTY`,
one line, CTA `SHOP THE MARKET`. Line items with qty steppers, subtotal, `CHECKOUT`
(Shopify-hosted checkout). Currency: JPY primary, USD secondary.

### 5.8 Commission (`/commission`) — the size-guide role
The reference's dense care page becomes a dense *useful* page:
- `HOW A COMMISSION WORKS` — 4 numbered steps with hairline separators.
- **Spec table** (mirrors the size table): rows = deliverables, file formats, rounds of
  revisions, timeline, rush option; columns = tiers `ILLUSTRATION / PACKAGING / IDENTITY`.
- Pricing block: `FROM ¥X` per tier (Kanna fills numbers).
- Inquiry form: name, email, what to draw (textarea), budget range select, deadline date,
  reference link (optional). Submit → email to Kanna + auto-reply to sender.
- FAQ accordion (3–5 real questions).

### 5.9 Unit (`/unit`) — about
Portrait or self-illustrated portrait; bio (EN/JA); CV-style list of clients/exhibitions;
`umi_to_syrup (海とシロップ)` band with the unit's own mini-gallery and link; availability
status; press kit link (PDF).

### 5.10 Notes (`/notes`, `/notes/[slug]`)
Journal pattern: head `NOTES FROM THE STUDIO` + count; cards with category tag
(process / packaging / doodle), date, title. Detail page: long-form with images, back link.

### 5.11 Contact, privacy, 404
Contact: email button (mailto), Instagram link, studio location line `Tokyo, Japan`,
response-time promise. Privacy: plain-language, EN/JA. 404: her illustration +
`THIS LINE ISN'T DRAWN YET` + home CTA.

---

## 6. Design system deliverables (before any page build)

1. `tokens.css` — all Section 3.3/3.4 values as CSS custom properties + font-face setup.
2. Component specs (built as real components, documented in-repo): utility bar, nav (with
   language toggle + bag count), breadcrumb, marquee, chapter credit card, work card,
   product card, variant selector, accordion, spec table, form fields + error states,
   footer, empty-state block, 404 block.
3. A one-page `styleguide` route showing every component in EN and JA, light states
   (hover/focus/disabled), and the two color-on-color contrast checks.
4. Figma file **optional** — code is the source of truth; Figma only if Kanna wants it.

---

## 7. Content sourcing plan (her posts → the site)

- **Site imagery comes from her original files, not Instagram.** IG compresses and crops;
  export originals at ≥ 2000px, 4:5 (work) or 1:1 (products), sRGB.
- Use IG posts as **art direction reference**: the sampled posts define which staging and
  tints to recreate (e.g. product shots on a flat red/lilac field like her chocolate post).
- Allowed IG reuse: 3–6 posts re-exported cleanly for the home hero strip and unit gallery,
  credited `illustration K. Takeda`.
- **Asset checklist (Kanna to deliver):**
  - 8–12 work pieces across ≥ 3 series, each with: 2–3 images, title, series, year, client,
    role, 2-paragraph story (EN; JA drafted by us, reviewed by her).
  - 6–10 market products: photos on flat fields, name, price, sizes, materials, shipping notes.
  - 4–6 notes posts (can start as rewrites of IG captions).
  - Portrait + unit images; press kit; logo/monogram approval.
  - JP review of all EN copy (she or a native speaker).
- Alt text: written for every image at build time (describe the drawing, not "image of").

---

## 8. Technical architecture

- **Framework:** Astro 5 (static, islands only where needed) — fastest path to the
  performance budget and perfect SEO for a content-driven site.
- **Content:** Astro content collections (`work`, `products`, `notes`, `pages`) in Markdown
  + JSON frontmatter. Kanna edits via GitHub (or a 1-file-at-a-time flow Kyle automates).
  No database. Shop catalog synced from Shopify (see below) into `products` at build.
- **Shop:** **Shopify** headless via Buy Button + Storefront API for cart/checkout.
  Products managed in Shopify admin by Kanna (she already has a "market" habit).
  Cart state in localStorage; checkout hands off to Shopify-hosted page (payments never
  touch our code). JPY/USD via Shopify Markets.
- **i18n:** Astro built-in i18n routing: `/` (EN, default) and `/jp/` (JA). `hreflang` both
  ways. Language toggle preserves the current page.
- **Forms:** commission + contact forms → Netlify/Vercel serverless function → email
  (Resend) with auto-reply; spam = honeypot + rate limit. No third-party form widget.
- **Hosting:** Vercel or Netlify free tier + custom domain (recommend `kannatakeda.com`;
  fallbacks `kanna-takeda.com`, `takedakanna.jp`). DNS + HTTPS via host.
- **Analytics:** Plausible (cookieless) + event tracking: add_to_bag, checkout_started,
  commission_submitted, language_switch.
- **Images:** build-time pipeline (sharp): resize/AVIF+WebP with JPEG fallback, explicit
  width/height (no CLS), `loading="lazy"` below the fold, hero images `fetchpriority=high`.
- **Performance budget:** LCP < 2.0s (4G), CLS < 0.1, total JS < 100KB gzipped,
  home page images < 600KB total.
- **SEO:** per-page title/description, canonical, OG images generated at build (her art on
  pastel field), `sitemap.xml`, `robots.txt`, JSON-LD: `Person` (site-wide), `OnlineStore`
  + `Product` on market pages, `Article` on notes.
- **Accessibility:** WCAG 2.2 AA; focus-visible rings in `--seal`; all pastel/ink pairs
  checked; skip-link; full keyboard path through shop and forms.

---

## 9. Milestones and acceptance criteria

| Phase | Work | Exit criteria |
|---|---|---|
| 0 — Decide (wk 1) | Domain bought; Shopify store created; asset checklist sent to Kanna; copy deck (Appendix B) approved; palette/type approved | Domain resolves; Kanna confirms assets ETA |
| 1 — System (wk 2) | `tokens.css`, components, styleguide route in EN+JA | Styleguide reviewed and signed off by Kanna |
| 2 — Pages (wk 3–4) | All Section 5 pages built EN; JA routes wired with content slots | Every route renders; nav/breadcrumb/i18n works |
| 3 — Commerce + forms (wk 5) | Shopify sync, cart, checkout, commission form, analytics | Test order + test commission delivered end-to-end |
| 4 — Content (wk 5–6) | Real EN/JA content + image pipeline | No placeholder text anywhere; alt text complete |
| 5 — QA (wk 6) | Cross-browser, 360px, a11y audit, Lighthouse, 404/legal pages | Section 1 criteria all true |
| 6 — Launch (wk 7) | DNS switch, OG tags verified, sitemap submitted, post-launch watch 2 weeks | Indexed in Search Console; zero console errors |

Rough effort: ~6–7 weeks part-time; Phases 1–3 are Kyle's build, 0/4 need Kanna's assets.

---

## 10. Risks and open items

1. **JP copy quality** — machine translation will read cheap; budget a native review pass.
2. **Product photography** — if flat-field staging doesn't exist, schedule a small home
   shoot day (one pastel backdrop sheet solves it).
3. **Shopify dependency** — if Kanna won't run Shopify, fallback: Lemon Squeezy or a simple
   Stripe payment link per product (worse cart UX; decide in Phase 0).
4. **Domain availability** — check before Phase 0 ends.
5. **Scope creep** — search, blog comments, newsletter: all deferred to v2.

---

## Appendix A — NOXRANE → Kanna mapping (quick table)

| NOXRANE | Kanna site |
|---|---|
| Lookbook chapters | Work series chapters |
| The Winter Uniform (shop head) | The Market (shop head) |
| Size guide | Commission guide |
| Journal | Notes from the Studio |
| Shipping marquee | Promises marquee (commissions/shipping/studio) |
| Photography credits | Client/year/role credit cards |
| Monochrome + red | Cream + ink + seal red + 4 pastels |
| NOXRANE wordmark | KANNA TAKEDA wordmark |

## Appendix B — Copy deck (starter strings; Kanna edits)

- Hero headline options: `SMALL WORLDS, DRAWN BY HAND` / `EVERY LINE, A LITTLE KIND` /
  `DRAWN IN TOKYO, SENT EVERYWHERE`
- Intro (home): "Kanna Takeda is a Tokyo illustrator and graphic designer. She draws
  characters, packages, and small printed things that people keep. The work below is sorted
  into series; the market is where the small things live."
- Marquee strings: `COMMISSIONS OPEN FOR SPRING 2027` · `SHIPS FROM TOKYO, WORLDWIDE` ·
  `EVERY ORDER PACKED BY HAND` · `DRAWN, NOT GENERATED` · `UNIT: UMI_TO_SYRUP`
- Chapter credit card pattern: `CHAPTER I — CHARACTERS / drawn in Tokyo, 2026 / illustration by K. Takeda`
- Empty bag: `SHOPPING BAG EMPTY` / "Nothing drawn for you yet." / CTA `SHOP THE MARKET`
- Commission head: `HOW A COMMISSION WORKS` / spec table title: `WHAT EACH TIER INCLUDES`
- 404: `THIS LINE ISN'T DRAWN YET` / CTA `BACK TO THE WORK`
- Footer columns: STUDIO (Unit, About, Press kit) / SHOP (Market, Shipping, Returns) /
  HELP (Commission, Contact, FAQ) / LEGAL (Privacy, Terms) + socials + `© 2026 KANNA TAKEDA`
- JA versions: drafted at build, reviewed by Kanna (e.g. 404 → `この線はまだ描かれていない`).

## Appendix C — Reference asset inventory (already collected)

- `reference/template/01–14.webp` — the 14 NOXRANE screens (see Section 2.1 table).
- `reference/instagram/*.jpg` — 8 sampled posts (2022–2026) + `urls.json`.
- Profile facts captured: bio, stats, highlights, unit handle, contact email.