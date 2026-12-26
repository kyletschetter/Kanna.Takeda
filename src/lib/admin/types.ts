// Admin panel types. The content shapes are the ones data.ts already exports
// (the typed loader over site.json); the rest are admin-local: the environment
// toggle, the session record, and the form field schema.
import type { Commerce, Note, Product, Series, Work } from "../../content/data.ts";

export type Env = "dev" | "prod";
export type SectionId = "work" | "series" | "notes" | "products" | "shop";
export type Pair = { en: string; ja: string };
export type PairLines = { en: string[]; ja: string[] };

export type SiteJson = {
  commerce: Commerce;
  series: Series[];
  work: Work[];
  products: Product[];
  notes: Note[];
};

export interface Session {
  authed: boolean; user?: string; github: boolean; passwordConfigured: boolean;
  prodUrl: string; devUrl: string; repo: string;
}

export interface FieldDef {
  k: string;
  t: "text" | "pair" | "lines" | "tint" | "select" | "image" | "date";
  label: string;
  options?: () => { value: string; label: string }[];
}