// Sample content for the launch build. Kanna replaces these with her real work,
// products and notes (PLAN.md section 7 asset checklist). Keep the shape stable:
// every visible string has an `en` and a `ja` field.

export type Tint = 'lilac' | 'butter' | 'sky' | 'petal';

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
  // Filled when the free commerce account (Ecwid) is connected; empty = buy button
  // falls back to the commission/contact path.
  commerceId: string;
}

export interface Note {
  slug: string;
  date: string;
  category: { en: string; ja: string };
  title: { en: string; ja: string };
  excerpt: { en: string; ja: string };
  body: { en: string[]; ja: string[] };
  tint: Tint;
}

export const SERIES: Series[] = [
  {
    slug: 'characters',
    title: { en: 'Characters', ja: 'キャラクター' },
    blurb: {
      en: 'Small people with big feelings. Line work first, color second, kindness always.',
      ja: '小さな心を持つキャラクター。線のあと、色、そしてやさしさ。',
    },
    tint: 'petal',
  },
  {
    slug: 'packaging',
    title: { en: 'Packaging', ja: 'パッケージ' },
    blurb: {
      en: 'Boxes, wrappers and shelves. Things meant to be held once and kept after.',
      ja: '箱、包装、棚のため。一度持かれて、その後も残るもの。',
    },
    tint: 'butter',
  },
  {
    slug: 'small-things',
    title: { en: 'Small things', ja: '小さいもの' },
    blurb: {
      en: 'Prints, stickers and zines. The market lives here.',
      ja: 'プリント、ステッカー、ジン。マーケットはここ。',
    },
    tint: 'sky',
  },
];

export const WORK: Work[] = [
  {
    slug: 'unicorn-valentine',
    series: 'characters',
    title: { en: 'Unicorn Valentine', ja: 'ユニコーン・バレンタイン' },
    year: '2026',
    role: { en: 'Illustration and packaging', ja: 'イラスト、パッケージ' },
    client: { en: 'Confectionery client, Tokyo', ja: '東京のスイーツブランド' },
    story: {
      en: [
        'A Valentine chocolate box needed to feel like a small gift, not a campaign. The character came first: a horned unicorn holding a heart, drawn in one ink line.',
        'The pastel box and wax seal keep the shelf quiet; the character carries the joke.',
      ],
      ja: [
        'バレンタインのチョコレート箱は、キャンペーンではなく小さな贈り物のように感じられる必要がある。まずキャラクターから：一線のインクで描いた角のあるユニコーンがハートを持つ。',
        'パステルの箱と封蝋が棚を静かに保ち、キャラクターが笑いを運ぶ。',
      ],
    },
    tint: 'petal',
    alt: {
      en: 'Illustration of a unicorn holding a heart on a pale blue box, red backdrop',
      ja: '淡い青の箱の上、赤い背景でハートを持つユニコーンのイラスト',
    },
  },
  {
    slug: 'chocolate-box-set',
    series: 'packaging',
    title: { en: 'Chocolate box set', ja: 'チョコレート箱のセット' },
    year: '2026',
    role: { en: 'Packaging design', ja: 'パッケージデザイン' },
    client: { en: 'Confectionery client, Tokyo', ja: '東京のスイーツブランド' },
    story: {
      en: [
        'Three boxes, one system: cream paper, one accent color, and a character that changes with each flavor.',
        'The dieline was drawn around the gift, not the product — the unsealing is part of the picture.',
      ],
      ja: [
        '三つの箱、一つのシステム：クリーム紙、一つのアクセント色、フレーバーごとに変わるキャラクター。',
        'ダイラインは商品ではなく贈り物のまわりに描かれた。開けることも絵の一部。',
      ],
    },
    tint: 'butter',
    alt: {
      en: 'Three pastel chocolate boxes with characters, shot on a red field',
      ja: '赤い背景に、キャラクター入りのパステル色のチョコレート箱三つ',
    },
  },
  {
    slug: 'sun-and-rain-pair',
    series: 'characters',
    title: { en: 'Sun and rain pair', ja: '太陽と雨のペア' },
    year: '2023',
    role: { en: 'Illustration', ja: 'イラスト' },
    client: { en: 'Personal work', ja: '個人作品' },
    story: {
      en: [
        'Two portraits facing away from each other: one under a hand-drawn sun, one under hand-drawn rain.',
        'It started as a sticker and became a two-panel print; the market still sells both.',
      ],
      ja: [
        '互いに背を向ける二つの肖像。一方は手描きの太陽の下、もう一方は手描きの雨の下。',
        'ステッカーから始まり、2枚組のプリントになった。マーケットは今も両方を売っている。',
      ],
    },
    tint: 'sky',
    alt: {
      en: 'Two line-art portraits, one under a sun and one under rain',
      ja: '太陽の下と雨の下の、線画の二つの肖像',
    },
  },
  {
    slug: 'bird-sticker-sheet',
    series: 'small-things',
    title: { en: 'Bird sticker sheet', ja: '鳥のステッカーシート' },
    year: '2025',
    role: { en: 'Illustration', ja: 'イラスト' },
    client: { en: 'Market item', ja: 'マーケット商品' },
    story: {
      en: [
        'Six small birds doing ordinary things. Printed on matte vinyl so windows stay cheerful.',
        'Every sheet is cut by hand; the offcuts become the next season’s test prints.',
      ],
      ja: [
        '普通のことをする六つの小さな鳥。窓を明るくするため、マットなビニールに印刷。',
        'シートはすべて手作業で切断。端材は次の季節のテストプリントになる。',
      ],
    },
    tint: 'lilac',
    alt: {
      en: 'Sheet of six small bird stickers in pastel colors',
      ja: 'パステル色の小さな鳥ステッカーが六枚並んだシート',
    },
  },
  {
    slug: 'festival-poster',
    series: 'packaging',
    title: { en: 'Festival poster', ja: 'フェス・ポスター' },
    year: '2024',
    role: { en: 'Poster and wayfinding', ja: 'ポスター、案内' },
    client: { en: 'Neighborhood festival, Tokyo', ja: '東京の地域フェス' },
    story: {
      en: [
        'One character holding the whole festival: schedule, map and rules folded into a single drawing.',
        'Printed in two colors on recycled stock; the leftovers were given to the stalls as napkins.',
      ],
      ja: [
        '一つのキャラクターがフェス全体を持つ：時刻表、地図、規則を一つの絵に折り込む。',
        '再生紙に二色印刷。余りは飲食ブースの ナプキン として渡された。',
      ],
    },
    tint: 'butter',
    alt: {
      en: 'Two-color festival poster with a single character holding a map',
      ja: '地図を持つ一つのキャラクターが描かれた二色のフェス・ポスター',
    },
  },
  {
    slug: 'studio-zine-no-1',
    series: 'small-things',
    title: { en: 'Studio zine no. 1', ja: 'スタジオ・ジン第1号' },
    year: '2025',
    role: { en: 'Design and illustration', ja: 'デザイン、イラスト' },
    client: { en: 'Self-published', ja: '自主出版' },
    story: {
      en: [
        'A 16-page zine about drawing slowly: process pages, failed sketches, and one finished piece per spread.',
        'Stapled by hand in batches of twenty; number one is sold out and is being reprinted.',
      ],
      ja: [
        'ゆっくり描くことについての16ページのジン：過程のページ、失敗したスケッチ、見開きごとに完成作一つ。',
        '二十部ずつ手製本。第1号は完売、再印刷予定。',
      ],
    },
    tint: 'petal',
    alt: {
      en: 'Cover of a small stapled zine with a hand-drawn character',
      ja: '手描きのキャラクターが表紙の、ステープル留めの小さなジン',
    },
  },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'unicorn-print-a4',
    name: { en: 'Unicorn print — A4', ja: 'ユニコーン・プリント — A4' },
    jpy: '2,400',
    usd: '16',
    tint: 'petal',
    description: {
      en: 'Matte print of the unicorn Valentine character. Signed on the back.',
      ja: 'ユニコーン・バレンタインのキャラクターのマットプリント。裏にサイン入り。',
    },
    sizes: { en: ['A4'], ja: ['A4'] },
    materials: { en: 'Matte 200gsm recycled paper', ja: 'マット 200gsm 再生紙' },
    shipping: { en: 'Ships from Tokyo, tracked', ja: '東京から発送、追跡付き' },
    alt: { en: 'Unicorn character print on cream paper', ja: 'クリーム紙のユニコーン・キャラクター・プリント' },
    commerceId: '',
  },
  {
    slug: 'bird-sticker-sheet',
    name: { en: 'Sticker sheet — birds', ja: 'ステッカーシート — 鳥' },
    jpy: '1,200',
    usd: '8',
    tint: 'sky',
    description: {
      en: 'Six matte vinyl birds. Window-safe and dish-hand-safe.',
      ja: 'マットなビニールの鳥六枚。窓にも器にも安全。',
    },
    sizes: { en: ['One sheet'], ja: ['一枚シート'] },
    materials: { en: 'Matte vinyl, hand-cut', ja: 'マット・ビニール、手切り' },
    shipping: { en: 'Ships from Tokyo, tracked', ja: '東京から発送、追跡付き' },
    alt: { en: 'Six pastel bird stickers on a sheet', ja: 'シート上的パステル色の鳥ステッカー六枚' },
    commerceId: '',
  },
  {
    slug: 'studio-zine-no-1',
    name: { en: 'Studio zine no. 1', ja: 'スタジオ・ジン第1号' },
    jpy: '2,000',
    usd: '13',
    tint: 'butter',
    description: {
      en: '16 pages on drawing slowly. Stapled by hand.',
      ja: 'ゆっくり描くことについての16ページ。手製本。',
    },
    sizes: { en: ['A5'], ja: ['A5'] },
    materials: { en: 'Recycled paper, hand-stapled', ja: '再生紙、手ステープル' },
    shipping: { en: 'Ships from Tokyo, tracked', ja: '東京から発送、追跡付き' },
    alt: { en: 'Small stapled zine on a cream field', ja: 'クリーム色の背景の小さなステープルジン' },
    commerceId: '',
  },
  {
    slug: 'sun-print-a4',
    name: { en: 'Sun print — A4', ja: '太陽プリント — A4' },
    jpy: '2,400',
    usd: '16',
    tint: 'lilac',
    description: {
      en: 'Matte print of the sun portrait. Signed on the back.',
      ja: '太陽の肖像のマットプリント。裏にサイン入り。',
    },
    sizes: { en: ['A4'], ja: ['A4'] },
    materials: { en: 'Matte 200gsm recycled paper', ja: 'マット 200gsm 再生紙' },
    shipping: { en: 'Ships from Tokyo, tracked', ja: '東京から発送、追跡付き' },
    alt: { en: 'Sun portrait print on cream paper', ja: 'クリーム紙の太陽肖像プリント' },
    commerceId: '',
  },
];

export const NOTES: Note[] = [
  {
    slug: 'one-line-unicorn',
    date: '2026-12-22',
    category: { en: 'Process', ja: 'process' },
    title: { en: 'The one-line unicorn', ja: '一線のユニコーン' },
    excerpt: {
      en: 'How the Valentine character survived four redraws and one very patient client.',
      ja: '四回の描き直しと、とても忍耐強いクライアントを生き延びた方法。',
    },
    body: {
      en: [
        'Every character starts as one line and stays as one line. The Valentine unicorn took four attempts because the horn kept looking like a weapon.',
        'The fix was not redrawing it smaller. The fix was giving the heart to the other hand.',
      ],
      ja: [
        'すべてのキャラクターは一線から始まり、一線のまま残る。ユニコーンの角が武器처럼見えたので、四回の試作が必要だった。',
        '解決策は小さく描き直すことではなかった。ハートをもう一方の手に渡すことだった。',
      ],
    },
    tint: 'petal',
  },
  {
    slug: 'packing-by-hand',
    date: '2026-11-10',
    category: { en: 'Studio', ja: 'スタジオ' },
    title: { en: 'Packing by hand', ja: '手作業での梱包' },
    excerpt: {
      en: 'Every order leaves Tokyo in a paper box with a wax seal. Here is the whole process.',
      ja: 'すべての注文は、封蝋付きの紙の箱で東京を出ます。その全過程。',
    },
    body: {
      en: [
        'Paper boxes are folded, not glued, so the customer can re-use them. The seal is pressed with a brass stamp that has chipped letters.',
        'Nothing in the box is plastic. Not even the tape.',
      ],
      ja: [
        '紙の箱は糊でなく折り重ねてあり、使用者が再利用できる。封蝋は欠けた文字の真鍮スタンプで押す。',
        '箱の中にビニールはない。テープさえも。',
      ],
    },
    tint: 'butter',
  },
  {
    slug: 'failed-sketches-week',
    date: '2026-09-24',
    category: { en: 'Doodle', ja: '落書き' },
    title: { en: 'A week of failed sketches', ja: '失敗スケッチの一週間' },
    excerpt: {
      en: 'The zine’s process pages came from one bad week. Bad weeks are the good weeks.',
      ja: 'ジンの過程のページは、一つの悪い一週間から来た。悪い一週間は、良い一週間。',
    },
    body: {
      en: [
        'The zine keeps every failed sketch at full size, because shrinking hides the reason it failed.',
        'Rule: if a sketch fails, keep it. If it succeeds twice, keep it too.',
      ],
      ja: [
        'ジンは失敗スケッチをすべて実寸で残す。小さくすると失敗の理由が見えなくなるから。',
        'ルール：失敗したら残す。成功しても二回なら残す。',
      ],
    },
    tint: 'sky',
  },
];

// Commission tiers — the size-guide pattern from the reference template.
export const COMMISSION_TIERS = {
  headers: { en: ['What you get', 'Illustration', 'Packaging', 'Identity'], ja: ['内容', 'イラスト', 'パッケージ', 'アイデンティティ'] },
  rows: [
    {
      cells: {
        en: ['Deliverables', '1 finished illustration', 'Box + wrapper art', 'Logo + 2 applications'],
        ja: ['納品物', '完成イラスト1点', '箱＋包装アート', 'ロゴ＋展開2点'],
      },
    },
    {
      cells: {
        en: ['Revision rounds', '2', '2', '3'],
        ja: ['修正ラウンド', '2回', '2回', '3回'],
      },
    },
    {
      cells: {
        en: ['Files', 'PNG + PDF', 'Dieline + PDF', 'SVG + PNG + guide'],
        ja: ['ファイル', 'PNG + PDF', 'ダイライン + PDF', 'SVG + PNG + ガイド'],
      },
    },
    {
      cells: {
        en: ['Timeline', '2–3 weeks', '3–4 weeks', '4–6 weeks'],
        ja: ['期間', '2–3週間', '3–4週間', '4–6週間'],
      },
    },
    {
      cells: {
        en: ['From', '¥60,000', '¥120,000', '¥180,000'],
        ja: ['価格（より）', '¥60,000', '¥120,000', '¥180,000'],
      },
    },
  ],
};

export const COMMISSION_STEPS = {
  en: [
    ['Tell me what to draw', 'Send the form or email m.kannatakeda@gmail.com with the idea, the place it will live, and the deadline.'],
    ['I draw, you react', 'A sketch comes back within a week. Two revision rounds are included in every tier.'],
    ['Finish and file', 'Final art is delivered in the files your tier lists, ready for print or screen.'],
    ['Keep it', 'You may use the work anywhere we agreed. Credit where credit is due.'],
  ],
  ja: [
    ['描いてほしいものを伝える', 'フォームか m.kannatakeda@gmail.com へ、アイデア、使う場所、締め切りを送る。'],
    ['描く、反応する', 'スケッチは1週間以内に返す。どのティアにも修正2回を含む。'],
    ['仕上げ、納品', '完成アートはティアに記載のファイルで納品。印刷・画面の両用。'],
    ['そのまま使う', '合意した場所ならどこでも使える。名前は名前に。'],
  ],
};