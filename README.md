# Kanna.Takeda

Personal website for **Kanna Takeda** — graphic designer and illustrator, Tokyo.

The site recreates the structure of the NOXRANE fashion-store template (Behance) as an
editorial portfolio + goods shop, reskinned with Kanna's own visual language:
cream paper, warm ink, seal red, pastel chapter tints, and her hand-drawn characters.

## Status

- Plan approved and locked: see [PLAN.md](PLAN.md)
- Phase 0 next: domain, Shopify store, asset collection from Kanna
- Site build (Astro) starts after Phase 0

## Repository layout

```
PLAN.md        The production plan (source of truth for scope and design)
reference/     Research assets
  template/    The 14 NOXRANE reference screens (webp)
  instagram/   8 sampled posts from @kanna.takeda + source URLs (json)
```

The Astro site will be added at the repo root in a later phase
(`src/`, `public/`, `astro.config.mjs`, etc.), with content in Astro content collections.

## Working agreements

- English (US spelling) for all code, comments, and site copy.
- Japanese copy lives beside English copy; every JA string is human-reviewed.
- Commit style: `scope: what changed and why` (see git log for examples).
- Never commit secrets; `.env*` is ignored.