# Commerce free-road plan — Tokyo studio, worldwide online shop

$0/month stack. **Backend decided: Payhip free** (Kyle, 2026-12-24) — $0/month, 5% per
sale plus card processing, real multi-item cart and hosted checkout that embeds in a
static site; Stripe/PayPal worldwide and Square in Japan so a Japanese seller gets paid.
Upgrade path: 2% on Plus, 0% on Pro.

Considered and out: Ecwid Starter ($5/mo billed annually — the plan wall appears right
after signup, verified 2026-12-24; account closed out without a plan), Ko-fi shop (5%,
community-flavored, weakest for multi-item physical orders), Gumroad (10% + $0.50/sale).
Break-even: 5% equals $5/mo at ~$100/mo of sales — start free, switch only when volume
proves the flat fee.

## Shipping (Tokyo out, world in)

Domestic, mail-in (stickers, zines, prints in sleeves): Click Post and Yu-Packet Post.
Japan Post's revision effective 2026-10-01 puts Click Post at ¥240
([announcement summary](https://note.com/naruhodo_edit/n/n91f0bc983960?hl=en),
[2026 comparison](https://stockcrew.co.jp/insights/article_general_post_delivery_comparison_2026-05-27)).
Boxes and tubes: Nekopos / Yu-Packet / Yu-Pack by size and weight.
International: EMS by zone from the official rate table
([Japan Post EMS rates](https://www.post.japanpost.jp/send/oversea/charge/list-ems/all_en.html));
air packet for anything under the weight limit.
Pricing rule for the shop: **free worldwide shipping over ¥8,000**, otherwise flat ¥360
domestic and ¥1,200 international, quoted at checkout — never per-item guessing.
Verify exact post-October figures against the official rate schedule before the first
order ships.

Tax: export sales out of Japan are consumption-tax exempt when export documentation is
kept; confirm the record-keeping form with the tax office before the first export.

## Workflow once the backend is chosen

1. Kanna shoots into `raw/` per IMAGE.md (reference card first, straight-on, one field).
2. `npm run build` irons everything: `prebuild` runs `tools/flat-iron.mjs` over `raw/`
   into `public/images/works` and no-ops when `raw/` is absent.
3. Products are listed on the chosen backend with the same slugs the site uses, so
   `data.ts` paths and store entries never drift apart.
4. The market cards link to the backend's checkout; the site bag hands off to the
   backend's cart embed at checkout.
5. Push to main; Pages deploys; nothing uploads to a third party except at checkout.

## Implemented (2026-12-24)

- `COMMERCE` lives in `site.json` (exported by `data.ts`); `SHIPPING` stays in `data.ts`.
  The bag quotes the shipping rule at both sides of the ¥8,000 threshold (verified live:
  ¥4,800 shows flat rates, ¥9,600 shows free shipping) and hands off by mailto while
  `storeUrl` is empty, with an honest "store not connected" note.
- Product pages show a buy button only once a `commerceId` exists; hidden until then.
- `raw/` intake folder; `prebuild` irons it, empty folder no-ops.

Remaining: Kyle creates the Payhip account; then fill `COMMERCE.storeUrl` and each
product's `commerceId` (Payhip product ids) through the admin panel and the checkout
switches from the mailto handoff to the Payhip cart with no code change.