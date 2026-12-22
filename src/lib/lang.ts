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

// Locale-aware internal link.
export function url(lang: Lang, path: string): string {
  if (lang === 'ja') return path === '/' ? '/jp/' : `/jp${path}`;
  return path;
}