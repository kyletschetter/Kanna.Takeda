// Form schema: which fields each section edits, in what order, plus the tint
// choices and the section labels. The series select reads the live list from
// the store.
import type { Tint } from "../../content/data.ts";
import type { FieldDef, SectionId } from "./types.ts";
import { state } from "./store.ts";

export const TINTS: Tint[] = ["lilac", "butter", "sky", "petal"];

export const FIELDS: Record<Exclude<SectionId, "shop">, FieldDef[]> = {
  work: [
    { k: "slug", t: "text", label: "Slug â€” web address" },
    { k: "series", t: "select", label: "Series", options: () => state.site?.series.map((s) => ({ value: s.slug, label: s.title.en || s.slug })) ?? [] },
    { k: "title", t: "pair", label: "Title" },
    { k: "year", t: "text", label: "Year" },
    { k: "role", t: "pair", label: "Role" },
    { k: "client", t: "pair", label: "Client" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "image", t: "image", label: "Image" },
    { k: "alt", t: "pair", label: "Alt text" },
    { k: "story", t: "lines", label: "Story (one paragraph per line)" },
  ],
  series: [
    { k: "slug", t: "text", label: "Slug â€” web address" },
    { k: "title", t: "pair", label: "Title" },
    { k: "blurb", t: "pair", label: "Blurb" },
    { k: "tint", t: "tint", label: "Tint" },
  ],
  notes: [
    { k: "slug", t: "text", label: "Slug â€” web address" },
    { k: "date", t: "date", label: "Date" },
    { k: "category", t: "pair", label: "Category" },
    { k: "title", t: "pair", label: "Title" },
    { k: "excerpt", t: "pair", label: "Excerpt" },
    { k: "body", t: "lines", label: "Body (one paragraph per line)" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "image", t: "image", label: "Image" },
  ],
  products: [
    { k: "slug", t: "text", label: "Slug â€” web address" },
    { k: "name", t: "pair", label: "Name" },
    { k: "jpy", t: "text", label: "Price (JPY)" },
    { k: "usd", t: "text", label: "Price (USD)" },
    { k: "tint", t: "tint", label: "Tint" },
    { k: "description", t: "pair", label: "Description" },
    { k: "sizes", t: "lines", label: "Sizes (one per line)" },
    { k: "materials", t: "pair", label: "Materials" },
    { k: "shipping", t: "pair", label: "Shipping note" },
    { k: "alt", t: "pair", label: "Alt text" },
    { k: "image", t: "image", label: "Image" },
    { k: "commerceId", t: "text", label: "Commerce id (Payhip)" },
  ],
};

export const SECTION_LABEL: Record<SectionId, string> = {
  work: "Work", series: "Series", notes: "Notes", products: "Products", shop: "Shop",
};