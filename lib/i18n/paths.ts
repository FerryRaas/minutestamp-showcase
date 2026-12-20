import { DEFAULT_SITE_LANGUAGE, LANGUAGE_TAG, SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";

// Where a page is in each language. English keeps every
// address it had; another language is the same path under its code, `/ar`, `/fr`, `/es`.
// Pure, shared by the proxy, the pages and the links, so the three can never disagree about
// an address.

/**
 * Every public page, by the first part of its path (`""` is the home page). The owner's own
 * pages (moderation, numbers, the gallery) are in English alone, and never listed.
 */
const PUBLIC_SECTIONS = [
  "",
  "day",
  "minute",
  "claim",
  "checkout",
  "manage",
  "about",
  "moments",
  "occasions",
  "national-days",
  "terms",
  "privacy",
  "refunds",
] as const;

/**
 * The pages written in each language but English, which has them all: every public page in
 * Arabic since M7.22's last batch, in French and Spanish since M7.23's, and in Chinese and
 * Japanese since M7.24's. A language that goes out batch by batch lists its pages as they are
 * written; until a page is listed, its address in the language sends the visitor to its
 * English page, and a link on a page in that language leads there too.
 */
const SECTIONS_WRITTEN: Readonly<Record<Exclude<SiteLanguage, "en">, ReadonlySet<string>>> = {
  ar: new Set(PUBLIC_SECTIONS),
  fr: new Set(PUBLIC_SECTIONS),
  es: new Set(PUBLIC_SECTIONS),
  zh: new Set(PUBLIC_SECTIONS),
  ja: new Set(PUBLIC_SECTIONS),
};

/**
 * The languages visitors are shown the way to: the header's switch, the footer's list, the
 * suggestion to a browser set to one, and each page's other languages in its metadata and in
 * the sitemap. Arabic since M7.22's last batch, French and Spanish since M7.23's, Chinese and
 * Japanese since M7.24's. A language not shown still answers at its addresses, for the
 * owner's review, and nothing leads to it.
 */
export const SHOWN_LANGUAGES: ReadonlySet<SiteLanguage> = new Set<SiteLanguage>(SITE_LANGUAGES);

/** `/day/2027-03-14` -> `day`; `/` -> `""`. */
function sectionOf(path: string): string {
  return path.split(/[/?#]/)[1] ?? "";
}

/** Whether `path` has been written in `language`. English has every page. */
export function isTranslated(language: SiteLanguage, path: string): boolean {
  return language === "en" || SECTIONS_WRITTEN[language].has(sectionOf(path));
}

/**
 * The languages `path` is offered in, in the site's order: those shown to visitors that it is
 * written in. English alone for the owner's pages.
 */
export function languagesOf(path: string, shown: ReadonlySet<SiteLanguage> = SHOWN_LANGUAGES): readonly SiteLanguage[] {
  return SITE_LANGUAGES.filter((language) => shown.has(language) && isTranslated(language, path));
}

/**
 * `path` in `language`: `/about` in Arabic is `/ar/about`, the home page `/ar`. A query or
 * a fragment stays where it was. Only paths on this site: `/…`.
 */
export function localePath(language: SiteLanguage, path: string): string {
  if (language === DEFAULT_SITE_LANGUAGE) return path;
  const split = path.search(/[?#]/);
  const pathname = split < 0 ? path : path.slice(0, split);
  const rest = split < 0 ? "" : path.slice(split);
  return `/${language}${pathname === "/" ? "" : pathname}${rest}`;
}

/**
 * Where a link on a page in `language` leads: the page in that language, or the English one
 * for the owner's own pages, which are written in English alone.
 */
export function linkPath(language: SiteLanguage, path: string): string {
  return isTranslated(language, path) ? localePath(language, path) : path;
}

/**
 * The page a path shows, whatever its language: `/ar/day/2027-03-14` and `/day/2027-03-14`
 * are both `/day/2027-03-14`. A client component may read either `/day/…` or the route it
 * was rendered at, `/en/day/…`, so this takes the `en` of the route off too.
 */
export function pagePathOf(pathname: string): string {
  if (pathname === `/${DEFAULT_SITE_LANGUAGE}`) return "/";
  if (pathname.startsWith(`/${DEFAULT_SITE_LANGUAGE}/`)) return pathname.slice(DEFAULT_SITE_LANGUAGE.length + 1);
  return splitLanguage(pathname).path;
}

/**
 * An address read back: `/ar/day/2027-03-14` is the Arabic day page `/day/2027-03-14`. A
 * path with no language of its own is English's.
 */
export function splitLanguage(pathname: string): { readonly language: SiteLanguage; readonly path: string } {
  for (const language of SITE_LANGUAGES) {
    if (language === DEFAULT_SITE_LANGUAGE) continue;
    if (pathname === `/${language}`) return { language, path: "/" };
    if (pathname.startsWith(`/${language}/`)) return { language, path: pathname.slice(language.length + 1) };
  }
  return { language: DEFAULT_SITE_LANGUAGE, path: pathname };
}

/**
 * The same page in `language`, from the address it is at now, its query and fragment kept:
 * `/ar/minute/2027-03-14/09:41?x=1#share` in English is `/minute/2027-03-14/09:41?x=1#share`.
 * What the language switch leads to.
 */
export function samePageIn(language: SiteLanguage, address: { pathname: string; search?: string; hash?: string }): string {
  return linkPath(language, `${pagePathOf(address.pathname)}${address.search ?? ""}${address.hash ?? ""}`);
}

/**
 * `path` in every language it is offered in, keyed by the language's tag (`zh-Hans`, since a
 * Chinese page names its script: M7.24), and in English for any other reader.
 */
export function languageAlternates(
  path: string,
  shown: ReadonlySet<SiteLanguage> = SHOWN_LANGUAGES,
): Readonly<Record<string, string> & { "x-default": string }> {
  const each = Object.fromEntries(languagesOf(path, shown).map((language) => [LANGUAGE_TAG[language], localePath(language, path)]));
  return { ...each, "x-default": localePath(DEFAULT_SITE_LANGUAGE, path) };
}

/**
 * A page's addresses, for its metadata: where it is in `language`, and the same page
 * in each of the others, so that a search engine offers each reader the page in theirs.
 */
export function alternatesOf(
  language: SiteLanguage,
  path: string,
): { canonical: string; languages: Readonly<Record<string, string> & { "x-default": string }> } {
  return { canonical: localePath(language, path), languages: languageAlternates(path) };
}
