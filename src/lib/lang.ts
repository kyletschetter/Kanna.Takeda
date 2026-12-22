// Language helpers. One shared set of pages serves both locales:
// English at "/", Japanese at "/jp/" (see astro.config.mjs).

export type Lang = 'en' | 'ja';

export function langFromUrl(pathname: string): Lang {
  return pathname.startsWith('/jp') ? 'ja' : 'en';
}

// Pick the right language field from a { en, ja } pair.
export function pick<T>(pair: { en: T; ja: T }, lang: Lang): T {
  return lang === 'ja' ? pair.ja : pair.en;
}

// Locale-aware internal link. BASE_URL carries the deploy subpath (GitHub Pages),
// so links stay correct on any host without per-host code.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

// Prefix a public/ asset path with the deploy base.
export function asset(path: string): string {
  return BASE + '/' + path.replace(/^\//, '');
}

export function url(lang: Lang, path: string): string {
  const local = lang === 'ja' ? (path === '/' ? '/jp/' : `/jp${path}`) : path;
  return BASE + local;
}