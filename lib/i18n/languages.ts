// The languages the site is written in.
// English first: it is the default, and
// it keeps every address it had; another language is the same path under its code,
// `/ar/day/2027-03-14`, `/zh/day/2027-03-14`. A language joins this list on the terms M2b set
// for a certificate language: reviewed copy, its own banned words, and a font that covers it.
// Which of them visitors are shown the way to is `SHOWN_LANGUAGES` in lib/i18n/paths.ts.

export const SITE_LANGUAGES = ["en", "ar", "fr", "es", "zh", "ja"] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

export const DEFAULT_SITE_LANGUAGE: SiteLanguage = "en";

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return typeof value === "string" && (SITE_LANGUAGES as readonly string[]).includes(value);
}

/** Which way each language is written; an Arabic page mirrors. */
export const SITE_LANGUAGE_DIRECTION: Readonly<Record<SiteLanguage, "ltr" | "rtl">> = {
  en: "ltr",
  ar: "rtl",
  fr: "ltr",
  es: "ltr",
  zh: "ltr",
  ja: "ltr",
};

/** Each language as the owner's own pages and notices name it, which are in English. */
export const LANGUAGE_NAMES_IN_ENGLISH: Readonly<Record<SiteLanguage, string>> = {
  en: "English",
  ar: "Arabic",
  fr: "French",
  es: "Spanish",
  zh: "Chinese",
  ja: "Japanese",
};

/** Each language in its own words, for the switch between them. */
export const SITE_LANGUAGE_NAMES: Readonly<Record<SiteLanguage, string>> = {
  en: "English",
  ar: "العربية",
  fr: "Français",
  es: "Español",
  zh: "简体中文",
  ja: "日本語",
};

/**
 * The language as a page and its links declare it (`lang`, `hreflang`). Chinese names its
 * script, since a device draws a Han character in the forms its language tag asks for, and
 * `zh` alone leaves Simplified or Traditional to the device.
 */
export const LANGUAGE_TAG: Readonly<Record<SiteLanguage, string>> = {
  en: "en",
  ar: "ar",
  fr: "fr",
  es: "es",
  zh: "zh-Hans",
  ja: "ja",
};

/**
 * The locale `Intl` formats and chooses plurals in. Arabic keeps Western digits, so
 * its numbering system is named: `ar` alone writes ٠١٢. French is France's and Spanish is
 * Spain's, as the owner chose; Chinese is Simplified, the mainland's.
 */
export const INTL_LOCALE: Readonly<Record<SiteLanguage, string>> = {
  en: "en-GB",
  ar: "ar-u-nu-latn",
  fr: "fr-FR",
  es: "es-ES",
  zh: "zh-Hans-CN",
  ja: "ja-JP",
};

/** `en_GB`, `ar_AR`: the language a link preview declares (Open Graph's `og:locale`). */
export const OPEN_GRAPH_LOCALE: Readonly<Record<SiteLanguage, string>> = {
  en: "en_GB",
  ar: "ar_AR",
  fr: "fr_FR",
  es: "es_ES",
  zh: "zh_CN",
  ja: "ja_JP",
};
