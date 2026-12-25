// Site content. The editable content lives in `site.json` — the admin panel at
// /admin reads and writes it through the GitHub API (see ADMIN.md). This file
// keeps the types, the shipping rules, and the commission tables, and re-exports
// the content with types attached. `tools/migrate-content.mjs` is the one-shot
// script that produced site.json from the old inline arrays; kept for provenance.
//
// Every visible string has an `en` and a `ja` field. Images live in public/images/
// and are referenced relative to the public root; components prefix the deploy base.

import siteJson from "./site.json";

export type Tint = "lilac" | "butter" | "sky" | "petal";

export interface Series {
  slug: string;
  title: { en: string; ja: string };
  blurb: { en: string; ja: string };
  tint: Tint;
}

export interface Work {
  slug: string;
  series: string; // Series slug
  title: { en: string; ja: string };
  year: string;
  role: { en: string; ja: string };
  client: { en: string; ja: string };
  story: { en: string[]; ja: string[] };
  tint: Tint;
  alt: { en: string; ja: string };
  image?: string; // path under public/
}

export interface Product {
  slug: string;
  name: { en: string; ja: string };
  jpy: string;
  usd: string;
  tint: Tint;
  description: { en: string; ja: string };
  sizes: { en: string[]; ja: string[] };
  materials: { en: string; ja: string };
  shipping: { en: string; ja: string };
  alt: { en: string; ja: string };
  image?: string; // path under public/
  // Filled when the free commerce backend (see COMMERCE.md) is connected; empty
  // hides the buy button and the bag hands off by email until then.
  commerceId: string;
}

// Free-road commerce backend (COMMERCE.md). storeUrl stays empty until the
// account exists; every consumer degrades honestly while it is.
export interface Commerce {
  backend: "payhip" | "ecwid" | "kofi" | "none";
  storeUrl: string;
}

export interface Note {
  slug: string;
  date: string;
  category: { en: string; ja: string };
  title: { en: string; ja: string };
  excerpt: { en: string; ja: string };
  body: { en: string[]; ja: string[] };
  tint: Tint;
  image?: string; // path under public/; falls back to the seal placeholder
}

export const COMMERCE: Commerce = siteJson.commerce as Commerce;

// Shipping rules quoted at checkout (COMMERCE.md): free worldwide over the
// threshold, otherwise flat rates. Never per-item guessing.
export const SHIPPING = {
  freeOverJpy: 8000,
  domesticJpy: 360,
  internationalJpy: 1200,
};

export const SERIES: Series[] = siteJson.series as Series[];
export const WORK: Work[] = siteJson.work as Work[];
export const PRODUCTS: Product[] = siteJson.products as Product[];
export const NOTES: Note[] = siteJson.notes as Note[];

// Commission tiers — the size-guide pattern from the reference template.
export const COMMISSION_TIERS = {
  headers: { en: ["What you get", "Illustration", "Packaging", "Identity"], ja: ["内容", "イラスト", "パッケージ", "アイデンティティ"] },
  rows: [
    {
      cells: {
        en: ["Deliverables", "1 finished illustration", "Box + wrapper art", "Logo + 2 applications"],
        ja: ["納品物", "完成イラスト1点", "箱＋包装アート", "ロゴ＋展開2点"],
      },
    },
    {
      cells: {
        en: ["Revision rounds", "2", "2", "3"],
        ja: ["修正ラウンド", "2回", "2回", "3回"],
      },
    },
    {
      cells: {
        en: ["Files", "PNG + PDF", "Dieline + PDF", "SVG + PNG + guide"],
        ja: ["ファイル", "PNG + PDF", "ダイライン + PDF", "SVG + PNG + ガイド"],
      },
    },
    {
      cells: {
        en: ["Timeline", "2–3 weeks", "3–4 weeks", "4–6 weeks"],
        ja: ["期間", "2–3週間", "3–4週間", "4–6週間"],
      },
    },
    {
      cells: {
        en: ["From", "¥60,000", "¥120,000", "¥180,000"],
        ja: ["価格（より）", "¥60,000", "¥120,000", "¥180,000"],
      },
    },
  ],
};

export const COMMISSION_STEPS = {
  en: [
    ["Tell me what to draw", "Send the form or email m.kannatakeda@gmail.com with the idea, the place it will live, and the deadline."],
    ["I draw, you react", "A sketch comes back within a week. Two revision rounds are included in every tier."],
    ["Finish and file", "Final art is delivered in the files your tier lists, ready for print or screen."],
    ["Keep it", "You may use the work anywhere we agreed. Credit where credit is due."],
  ],
  ja: [
    ["描いてほしいものを伝える", "フォームか m.kannatakeda@gmail.com へ、アイデア、使う場所、締め切りを送る。"],
    ["描く、反応する", "スケッチは1週間以内に返す。どのティアにも修正2回を含む。"],
    ["仕上げ、納品", "完成アートはティアに記載のファイルで納品。印刷・画面の両用。"],
    ["そのまま使う", "合意した場所ならどこでも使える。名前は名前に。"],
  ],
};