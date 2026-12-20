import { DEFAULT_SITE_LANGUAGE, isSiteLanguage, type SiteLanguage } from "@/lib/i18n/languages";

// The quiet suggestion to a browser set to another of the site's languages:
// one line, on an English page only, never a redirect. Pure, so
// the rule is tested apart from the browser that asks it.

/** Where this browser keeps that the suggestion was closed, or a language chosen. */
export const SUGGESTION_STORAGE_KEY = "minutestamp:language-suggestion";

/**
 * A Chinese browser that reads Traditional: `zh-Hant`, or Taiwan's, Hong Kong's or Macau's
 * unless it names Simplified. The site's Chinese is Simplified, which they are not offered;
 * the switch still leads there.
 */
function readsTraditional(parts: readonly string[]): boolean {
  if (parts[0] !== "zh" || parts.includes("hans")) return false;
  return parts.includes("hant") || parts.some((part) => part === "tw" || part === "hk" || part === "mo");
}

/**
 * The language to suggest to a browser whose languages, most preferred first, are `browser`,
 * on a page in `page` that is offered in `available`; or null. The first of the browser's
 * languages the page is offered in decides: a browser set to English first, then Arabic, reads
 * English, and is offered nothing; one set to French first, while French is not yet offered,
 * is offered its next. Only an English page suggests.
 */
export function suggestedLanguage(
  browser: readonly string[],
  page: SiteLanguage,
  available: readonly SiteLanguage[],
): SiteLanguage | null {
  if (page !== DEFAULT_SITE_LANGUAGE) return null;
  for (const tag of browser) {
    const parts = tag.toLowerCase().split("-");
    const base = parts[0];
    if (!isSiteLanguage(base) || !available.includes(base) || readsTraditional(parts)) continue;
    return base !== page ? base : null;
  }
  return null;
}
