import type { MetadataRoute } from "next";

import { SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";
import { languageAlternates, languagesOf, localePath, SHOWN_LANGUAGES } from "@/lib/i18n/paths";
import { MOMENTS, momentMinute } from "@/lib/moments/moments";
import { countryPages, NATIONAL_DAYS_PATH, occasionPages, OCCASIONS_PATH } from "@/lib/occasions/pages";
import { entryPath } from "@/lib/notation";
import type { RecentEntry } from "@/lib/registry/source";

// What a search engine may read, and what it should come back for.
//
// Both answers hang on one switch. A Vercel Preview is kept out of search results by a
// header the platform adds; a domain of one's own carries nothing of the kind, so from the
// moment minutestamp.com resolves, an unopened registry is indexable — a half-built page
// cached as the first thing anyone finds. Until `REGISTRY_OPEN=on`, the site answers every
// visitor normally and asks every crawler to stay away.

/** Enough entries to be found by, not so many that the map becomes a copy of the registry. */
export const SITEMAP_ENTRIES = 500;

/** The pages that exist regardless of what has been entered, in the order they matter. */
const STANDING_PAGES: readonly { path: string; changeFrequency: "daily" | "monthly" | "yearly"; priority: number }[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/moments", changeFrequency: "monthly", priority: 0.7 },
  { path: OCCASIONS_PATH, changeFrequency: "monthly", priority: 0.7 },
  { path: NATIONAL_DAYS_PATH, changeFrequency: "monthly", priority: 0.7 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/refunds", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

/**
 * Paths no crawler is invited into: a claim in progress, a payment, the private page a
 * receipt names, a gift's card, the certificate that carries a withheld name, and the
 * owner's own pages. Each already refuses indexing in its own metadata; saying it here too
 * keeps them out of the crawl, not only out of the index.
 */
const PRIVATE_PAGES: readonly string[] = ["/claim/", "/checkout/", "/manage/", "/moderation/", "/numbers/", "/dev/"];

/** Each private page in every language it has an address in, and the private images. */
const PRIVATE_PATHS: readonly string[] = [
  ...SITE_LANGUAGES.flatMap((language) => PRIVATE_PAGES.map((path) => localePath(language, path))),
  "/api/gift-card/",
  "/api/private-certificate/",
];

/**
 * The day pages in every language, and the data a page reads as it is browsed (2026-10-12).
 * Crawlers walking from each day to the next through every date and language were 95% of
 * the site's functions and most of its cache writes, for pages that list nothing worth
 * arriving at: a day is a grid to browse, and each entry in it is mapped on its own.
 */
const BROWSED_PATHS: readonly string[] = [
  ...SITE_LANGUAGES.map((language) => localePath(language, "/day/")),
  "/api/day/",
  "/api/month/",
  "/api/minute/",
];

/**
 * The bots that fetch a shared link to draw its preview in a chat or a feed. They read
 * robots.txt, and one kept out of a day page would show a bare link where the day's card
 * should be; they fetch one page when someone shares it, and never walk the site.
 */
const PREVIEW_BOTS: readonly string[] = ["Twitterbot", "facebookexternalhit", "WhatsApp", "TelegramBot", "Slackbot", "LinkedInBot", "Discordbot"];

/**
 * AI crawlers and AI tokens, turned away from the whole site (2026-10-12, the owner's word:
 * the registry is not offered to AI products, for training or for answers). Google-Extended
 * and Applebot-Extended are tokens, not crawlers: they keep the site out of Google's and
 * Apple's AI while Googlebot and Applebot still read it for search. The firewall's AI bots
 * rule refuses the crawlers that ignore this file; this says it to the ones that read it.
 */
const AI_BOTS: readonly string[] = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
  "Diffbot",
];

export function robotsFor({ open, site }: { open: boolean; site: URL }): MetadataRoute.Robots {
  if (!open) return { rules: [{ userAgent: "*", disallow: "/" }] };

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS, ...BROWSED_PATHS] },
      { userAgent: [...PREVIEW_BOTS], allow: "/", disallow: [...PRIVATE_PATHS] },
      { userAgent: [...AI_BOTS], disallow: "/" },
    ],
    sitemap: new URL("/sitemap.xml", site).href,
  };
}

/** A page for the map, by its path in English; `inEachLanguage` gives it its addresses. */
type MapPage = Omit<MetadataRoute.Sitemap[number], "url" | "alternates"> & { readonly path: string };

/**
 * Each page at its address in every language it is offered in, one after the other, each
 * naming all of them, so a search engine offers each reader the page in theirs. A
 * language not yet shown to visitors is not listed; a page offered in English alone names none.
 */
function inEachLanguage(pages: readonly MapPage[], site: URL, shown: ReadonlySet<SiteLanguage>): MetadataRoute.Sitemap {
  const at = (path: string) => new URL(path, site).href;
  return pages.flatMap(({ path, ...page }) => {
    const languages = languagesOf(path, shown);
    const alternates = { languages: Object.fromEntries(Object.entries(languageAlternates(path, shown)).map(([language, href]) => [language, at(href)])) };
    return languages.map((language) => ({ url: at(localePath(language, path)), ...page, ...(languages.length > 1 ? { alternates } : {}) }));
  });
}

/**
 * The map: the few pages that explain the registry, then the entries themselves, which are
 * the whole of the content. No day page since 2026-10-12, when crawlers were kept out of
 * them (BROWSED_PATHS); until then each day that held an entry was listed. Since M7.22
 * every page is listed in each of the site's languages.
 *
 * Empty while the registry is closed, to say the same thing robots.txt says.
 */
export function sitemapFor({
  open,
  site,
  entries,
  shown = SHOWN_LANGUAGES,
}: {
  open: boolean;
  site: URL;
  entries: readonly RecentEntry[];
  shown?: ReadonlySet<SiteLanguage>;
}): MetadataRoute.Sitemap {
  if (!open) return [];

  const pages: readonly MapPage[] = [
    ...STANDING_PAGES,
    ...entries.map((entry) => ({
      path: entryPath(entry.date, entry.minuteIndex),
      lastModified: new Date(entry.stampedAt),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
    // Each occasion's page and each country's: what someone searching for the day finds.
    ...[...occasionPages(), ...countryPages()].map((page) => ({
      path: page.path,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    // Each moment's minute, entered or not: it is a page someone searches for by name.
    ...MOMENTS.map((moment) => entryPath(moment.date, momentMinute(moment)))
      .filter((path) => !entries.some((entry) => entryPath(entry.date, entry.minuteIndex) === path))
      .map((path) => ({ path, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
  return inEachLanguage(pages, site, shown);
}
