import { describe, expect, it } from "vitest";

import { MOMENTS } from "@/lib/moments/moments";
import { countryPages, occasionPages } from "@/lib/occasions/pages";
import type { RecentEntry } from "@/lib/registry/source";
import { robotsFor, sitemapFor } from "@/lib/seo/crawling";
import { registryIsOpen } from "@/lib/site";

// What crawlers are told before the registry opens, and after. The one that matters
// is the first: a custom domain has no header keeping it out of search results, so until
// the switch is thrown the answer to every crawler is no.

const site = new URL("https://minutestamp.com");

const entries: readonly RecentEntry[] = [
  { date: "2027-03-14", minuteIndex: 581, occasion: "birth", stampedAt: "2026-09-19T08:00:00.000Z", name: null },
  { date: "2027-03-14", minuteIndex: 600, occasion: null, stampedAt: "2026-09-20T11:30:00.000Z", name: null },
  { date: "1969-07-20", minuteIndex: 1222, occasion: null, stampedAt: "2026-09-18T22:05:00.000Z", name: null },
];

const urls = (map: ReturnType<typeof sitemapFor>) => map.map((page) => page.url);
/** The English pages of a map: each is listed in every other language too, under /ar, /fr, /es, /zh and /ja. */
const english = (map: ReturnType<typeof sitemapFor>) => map.filter((page) => !/^\/(ar|fr|es|zh|ja)(\/|$)/.test(new URL(page.url).pathname));

describe("the switch that opens the registry", () => {
  it("is off unless it is set to exactly on", () => {
    expect(registryIsOpen({})).toBe(false);
    expect(registryIsOpen({ REGISTRY_OPEN: "" })).toBe(false);
    expect(registryIsOpen({ REGISTRY_OPEN: "true" })).toBe(false);
    expect(registryIsOpen({ REGISTRY_OPEN: "ON" })).toBe(false);
    expect(registryIsOpen({ REGISTRY_OPEN: "on" })).toBe(true);
  });
});

describe("robots.txt", () => {
  it("turns every crawler away while the registry is closed, and names no sitemap", () => {
    const robots = robotsFor({ open: false, site });
    expect(robots.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
    expect(robots.sitemap).toBeUndefined();
  });

  it("opens the site once the registry is open, and points at the map", () => {
    const robots = robotsFor({ open: true, site });
    const rule = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
    expect(rule.userAgent).toBe("*");
    expect(rule.allow).toBe("/");
    expect(robots.sitemap).toBe("https://minutestamp.com/sitemap.xml");
  });

  const pages = ["/claim/", "/checkout/", "/manage/", "/moderation/", "/numbers/", "/dev/"];
  // Each private page in every language too, under /ar /fr and /es, and
  // /zh and /ja, which keep crawlers out of pages that are not yet shown too.
  const languages = ["ar", "fr", "es", "zh", "ja"];
  const privatePaths = [...pages, ...languages.flatMap((language) => pages.map((page) => `/${language}${page}`)), "/api/gift-card/", "/api/private-certificate/"];
  const rules = () => {
    const { rules } = robotsFor({ open: true, site });
    return Array.isArray(rules) ? rules : [rules];
  };

  it("keeps crawlers out of a claim, a payment, a registrant's page and images, and the owner's own", () => {
    expect(rules()[0].disallow).toEqual(expect.arrayContaining(privatePaths));
  });

  // 2026-10-12: crawlers walking from day to day through every date and language were 95% of
  // the site's functions and most of its cache writes. A day page is a grid to browse, not a
  // page to arrive at; the entries in it are listed on their own.
  it("keeps crawlers out of the day pages in every language, and the data they read", () => {
    expect(rules()[0].disallow).toEqual([
      ...privatePaths,
      "/day/",
      ...languages.map((language) => `/${language}/day/`),
      "/api/day/",
      "/api/month/",
      "/api/minute/",
    ]);
  });

  // 2026-10-12, the owner's word: the registry is not offered to AI products, for training or
  // for answers. Google-Extended and Applebot-Extended are not crawlers but tokens: they keep a
  // site out of Google's and Apple's AI while their search crawlers still read it.
  it("turns AI crawlers away from the whole site, search engines' AI tokens included", () => {
    const ai = rules()[2];
    expect(ai.userAgent).toEqual(
      expect.arrayContaining(["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "Google-Extended", "Applebot-Extended", "PerplexityBot", "CCBot", "Bytespider", "meta-externalagent"]),
    );
    expect(ai.disallow).toBe("/");
    expect(ai.allow).toBeUndefined();
    expect([rules()[0].userAgent, rules()[1].userAgent].flat()).not.toContain("Googlebot");
  });

  it("lets the bots that draw a shared link's preview read any public page, a day's included", () => {
    const preview = rules()[1];
    expect(preview.userAgent).toEqual(expect.arrayContaining(["Twitterbot", "facebookexternalhit", "WhatsApp", "TelegramBot", "Slackbot", "LinkedInBot", "Discordbot"]));
    expect(preview.disallow).toEqual(privatePaths);
  });
});

describe("sitemap.xml", () => {
  it("is empty while the registry is closed", () => {
    expect(sitemapFor({ open: false, site, entries })).toEqual([]);
  });

  it("lists the pages that explain the registry, at the public origin", () => {
    const map = english(sitemapFor({ open: true, site, entries: [] }));
    expect(urls(map).slice(0, 8)).toEqual([
      "https://minutestamp.com/",
      "https://minutestamp.com/about",
      "https://minutestamp.com/moments",
      "https://minutestamp.com/occasions",
      "https://minutestamp.com/national-days",
      "https://minutestamp.com/terms",
      "https://minutestamp.com/refunds",
      "https://minutestamp.com/privacy",
    ]);
  });

  // Someone searching for Valentine's Day or Saudi National Day finds its page.
  it("lists every occasion's page and every country's", () => {
    const map = urls(english(sitemapFor({ open: true, site, entries: [] })));
    expect(map).toContain("https://minutestamp.com/occasions/valentines-day");
    expect(map).toContain("https://minutestamp.com/occasions/wedding");
    expect(map).toContain("https://minutestamp.com/national-days/saudi-arabia");
    expect(map.filter((url) => url.includes("/occasions/"))).toHaveLength(occasionPages().length);
    expect(map.filter((url) => url.includes("/national-days/"))).toHaveLength(countryPages().length);
  });

  // The minute of the first step on the Moon is a page someone searches for.
  it("lists every moment's minute, entered or not", () => {
    const map = urls(english(sitemapFor({ open: true, site, entries: [] })));
    expect(map).toContain("https://minutestamp.com/minute/1969-07-21/02:56");
    expect(map).toContain("https://minutestamp.com/minute/1953-05-29/11:30");
    expect(map.filter((url) => url.includes("/minute/"))).toHaveLength(MOMENTS.length);
  });

  it("lists every entry at its canonical page, dated by when it was stamped", () => {
    const map = sitemapFor({ open: true, site, entries });
    expect(urls(map)).toContain("https://minutestamp.com/minute/2027-03-14/09:41");
    expect(urls(map)).toContain("https://minutestamp.com/minute/1969-07-20/20:22");

    const entry = map.find((page) => page.url.endsWith("/minute/2027-03-14/09:41"));
    expect(entry?.lastModified).toEqual(new Date("2026-09-19T08:00:00.000Z"));
  });

  it("lists no day page, since crawlers are kept out of them; an entry is listed on its own", () => {
    expect(sitemapFor({ open: true, site, entries }).filter((page) => page.url.includes("/day/"))).toEqual([]);
  });

  it("names no page a crawler is asked to stay out of", () => {
    const robots = robotsFor({ open: true, site });
    const rule = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
    const closed = [rule.disallow ?? []].flat();
    for (const page of sitemapFor({ open: true, site, entries })) {
      const path = new URL(page.url).pathname;
      expect(closed.some((prefix) => path.startsWith(prefix))).toBe(false);
    }
  });

  // Each page in each of the site's languages, each naming all of them; French and
  // Spanish since M7.23's last batch, Chinese and Japanese since M7.24's, by their tags.
  it("lists every page in every language, beside its English, each naming the others", () => {
    const map = sitemapFor({ open: true, site, entries });
    expect(map).toHaveLength(english(map).length * 6);
    expect(urls(map).slice(0, 7)).toEqual([
      "https://minutestamp.com/",
      "https://minutestamp.com/ar",
      "https://minutestamp.com/fr",
      "https://minutestamp.com/es",
      "https://minutestamp.com/zh",
      "https://minutestamp.com/ja",
      "https://minutestamp.com/about",
    ]);
    const languages = {
      en: "https://minutestamp.com/terms",
      ar: "https://minutestamp.com/ar/terms",
      fr: "https://minutestamp.com/fr/terms",
      es: "https://minutestamp.com/es/terms",
      "zh-Hans": "https://minutestamp.com/zh/terms",
      ja: "https://minutestamp.com/ja/terms",
      "x-default": "https://minutestamp.com/terms",
    };
    for (const url of [languages.en, languages.ar, languages.fr, languages.es, languages["zh-Hans"], languages.ja]) {
      expect(map.find((page) => page.url === url)?.alternates).toEqual({ languages });
    }
    const arabicEntry = map.find((page) => page.url === "https://minutestamp.com/ar/minute/2027-03-14/09:41");
    expect(arabicEntry?.lastModified).toEqual(new Date("2026-09-19T08:00:00.000Z"));
  });

  it("lists English alone, naming no other language, while no other is shown", () => {
    const map = sitemapFor({ open: true, site, entries, shown: new Set(["en"]) });
    expect(map).toEqual(english(map));
    expect(map.every((page) => page.alternates === undefined)).toBe(true);
  });

  // While French and Spanish went out batch by batch, the map listed neither.
  it("lists no page in a language not shown to visitors", () => {
    const paths = sitemapFor({ open: true, site, entries, shown: new Set(["en", "ar"]) }).map((page) => new URL(page.url).pathname);
    expect(paths.some((path) => /^\/(fr|es)(\/|$)/.test(path))).toBe(false);
    expect(paths).toContain("/ar/terms");
  });
});
