# Commerce free-road plan — Tokyo studio, worldwide online shop

$0/month stack, researched 2026-12-24. Supersedes the old "Ecwid free" line: Ecwid has
no free plan — Starter is $5/mo billed annually, and the plan wall appears right after
signup (verified on Kyle's screenshot, 2026-12-24).

## Backend (pick one; Kyle decides)

1. **Payhip free — recommended.** $0/month, 5% per sale plus card processing. Real
   multi-item cart and hosted checkout that embeds in a static site. Gateways include
   Stripe and PayPal worldwide and Square in Japan, so a Japanese seller can be paid
   ([Payhip gateways](https://payhip.com/payment-gateways),
   [cart embed guide](https://payhip.com/blog/add-shopping-cart-to-website/),
   [free-plan fee breakdown](https://cartmango.com/payhip-pricing/)). Upgrade path: 2% on
   Plus, 0% on Pro.
2. **Ecwid Starter — $5/mo billed annually (~$60/year).** 10 products, native cart,
   checkout and shipping rules. Cheaper than 5% only once sales pass about $100/month.
   Kyle's account exists; whether it completed a plan or sits at the wall is unknown.
3. **Ko-fi shop — $0/month, 5% on shop sales** ([fee breakdown](https://stablecommerce.ai/blog/ko-fi-shop-fees)).
   Community-flavored; weakest for multi-item physical orders.
4. Gumroad out: 10% + $0.50 per sale plus processing
   ([fees](https://framekit.ai/blog/gumroad-fees-explained-2026)).

Break-even math: 5% equals $5/mo at $100/mo of sales (~6–7 prints). Below that volume the
free plan costs less; above it a flat-fee plan wins. Recommend starting free and switching
only when volume proves the flat fee.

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

## Implemented (2026-12-24, commits 3115ea2 + 24bfbe7)

- `COMMERCE` and `SHIPPING` live in `src/content/data.ts`; the bag quotes the shipping
  rule at both sides of the ¥8,000 threshold (verified live: ¥4,800 shows flat rates,
  ¥9,600 shows free shipping) and hands off by mailto while `storeUrl` is empty, with an
  honest "store not connected" note.
- Product pages show a buy button only once a `commerceId` exists; hidden until then.
- `raw/` intake folder with README; `prebuild` irons it, empty folder no-ops.
Remaining: the backend account itself, then `storeUrl` + `commerceId` fill in and the
checkout switches from mailto to the backend cart with no code change.

## Decided (Kyle, 2026-12-24)

- Backend: **Payhip free**. No monthly cost anywhere; Ecwid account closed out without a
  plan ("I don't want to pay for anything right now").
- Remaining: Kyle creates the Payhip account himself; then fill `COMMERCE.storeUrl` and
  each product's `commerceId` (Payhip product ids) and the checkout switches from the
  mailto handoff to the Payhip cart with no code change.