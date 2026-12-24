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
// Optional-chained for Node: the unit tests import this module directly and
// import.meta.env does not exist there.
const BASE = ((import.meta as any).env?.BASE_URL || '/').replace(/\/$/, '');

// Prefix a public/ asset path with the deploy base.
export function asset(path: string): string {
  return BASE + '/' + path.replace(/^\//, '');
}

export function url(lang: Lang, path: string): string {
  const local = lang === 'ja' ? (path === '/' ? '/jp/' : `/jp${path}`) : path;
  return BASE + local;
}

// EN/JP toggle targets. The counterpart links map the CURRENT path: on a JP
// page the path still carries the /jp prefix, so strip it first — otherwise
// EN points back at the JP page itself and JP points at /jp/jp/... (the trap
// fixed 2026-12-24; unit-tested in tools/admin-tests.mjs).
export function toggleTargets(
  pathname: string,
  base: string = BASE
): { en: string; ja: string } {
  const b = base.replace(/\/$/, '');
  const localePath = pathname.startsWith(b) ? pathname.slice(b.length) || '/' : pathname;
  const bare = localePath.startsWith('/jp') ? localePath.slice(3) || '/' : localePath;
  return {
    en: b + bare,
    ja: b + (bare === '/' ? '/jp/' : '/jp' + bare),
  };
}