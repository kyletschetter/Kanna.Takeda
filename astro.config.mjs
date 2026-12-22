// @ts-check
import { defineConfig } from 'astro/config';

// English lives at the root; Japanese lives under /jp/ as thin wrapper pages
// (src/pages/jp/*) that render the same page components with lang="ja".
// Astro's built-in i18n routing did not emit a JP tree on this version, so the
// mirror tree is explicit and guaranteed. See src/lib/lang.ts.
export default defineConfig({});