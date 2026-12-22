// @ts-check
import { defineConfig } from 'astro/config';

// English lives at the root; Japanese lives under /jp/ as thin wrapper pages
// (src/pages/jp/*) that render the same page components with lang="ja".
// Astro's built-in i18n routing did not emit a JP tree on this version, so the
// mirror tree is explicit and guaranteed. See src/lib/lang.ts.
//
// base: GitHub Pages serves this site from a /Kanna.Takeda/ subpath, so the
// deploy workflow sets AstroBase=/Kanna.Takeda/. Local dev and other hosts
// leave it unset and serve from "/".
export default defineConfig({
  base: process.env.AstroBase || '/',
});