import type { SiteLanguage } from "@/lib/i18n/languages";
import { SHOWN_LANGUAGES } from "@/lib/i18n/paths";

// The languages a certificate can be issued in.
// English first: it is the default.
// A language joins this list only with reviewed copy, its own banned words, a translated
// disclosure, moderation that reads it, and a font that covers it; for French and Spanish the
// owner reviews the copy and reads the names, as for Arabic, and
// so for Chinese and Japanese, whose certificate's words the owner reviews before either is
// offered beyond its own pages.

export const CERTIFICATE_LANGUAGES = ["en", "ar", "fr", "es", "zh", "ja"] as const;

export type CertificateLanguage = (typeof CERTIFICATE_LANGUAGES)[number];

export const DEFAULT_CERTIFICATE_LANGUAGE: CertificateLanguage = "en";

/**
 * Each language's name in each of the site's languages (Arabic, French and
 * Spanish), and in itself, for its readers, with the direction it is written in.
 * The site names the languages from here, so one that joins the list shows
 * everywhere without a page being edited.
 */
export const CERTIFICATE_LANGUAGE_NAMES: Readonly<
  Record<
    CertificateLanguage,
    { readonly names: Readonly<Record<SiteLanguage, string>>; readonly native: string; readonly direction: "ltr" | "rtl" }
  >
> = {
  en: { names: { en: "English", ar: "الإنجليزية", fr: "anglais", es: "inglés", zh: "英语", ja: "英語" }, native: "English", direction: "ltr" },
  ar: { names: { en: "Arabic", ar: "العربية", fr: "arabe", es: "árabe", zh: "阿拉伯语", ja: "アラビア語" }, native: "العربية", direction: "rtl" },
  fr: { names: { en: "French", ar: "الفرنسية", fr: "français", es: "francés", zh: "法语", ja: "フランス語" }, native: "Français", direction: "ltr" },
  es: { names: { en: "Spanish", ar: "الإسبانية", fr: "espagnol", es: "español", zh: "西班牙语", ja: "スペイン語" }, native: "Español", direction: "ltr" },
  zh: { names: { en: "Chinese", ar: "الصينية", fr: "chinois", es: "chino", zh: "中文", ja: "中国語" }, native: "简体中文", direction: "ltr" },
  ja: { names: { en: "Japanese", ar: "اليابانية", fr: "japonais", es: "japonés", zh: "日语", ja: "日本語" }, native: "日本語", direction: "ltr" },
};

/**
 * The certificate languages a page in `siteLanguage` offers: each whose site is shown
 * to visitors, and the page's own. A Chinese or a Japanese certificate was offered on its own
 * pages alone from M7.24's fourth batch, and is offered everywhere since its last, when both
 * languages were shown; a language that goes out batch by batch is offered the same way.
 */
export function offeredCertificateLanguages(siteLanguage: SiteLanguage): readonly CertificateLanguage[] {
  return CERTIFICATE_LANGUAGES.filter((language) => SHOWN_LANGUAGES.has(language) || language === siteLanguage);
}

/**
 * The certificate a page in `siteLanguage` shows first: one in its own language when the
 * registry issues one, else `otherwise`, English unless said.
 */
export function certificateLanguageFor(
  siteLanguage: SiteLanguage,
  otherwise: CertificateLanguage = DEFAULT_CERTIFICATE_LANGUAGE,
): CertificateLanguage {
  return CERTIFICATE_LANGUAGES.find((language) => language === siteLanguage) ?? otherwise;
}

/** A certificate language's name as a page in `siteLanguage` writes it: `Arabic`, `العربية`. */
export function languageName(language: CertificateLanguage, siteLanguage: SiteLanguage = "en"): string {
  return CERTIFICATE_LANGUAGE_NAMES[language].names[siteLanguage];
}

/** How each language joins the last of a list, and the rest. */
const LIST_WORDS: Readonly<Record<SiteLanguage, readonly [string, string]>> = {
  en: [" or ", ", "],
  // Arabic repeats its "or" rather than list with commas: الإنجليزية أو العربية أو الفرنسية.
  ar: [" أو ", " أو "],
  fr: [" ou ", ", "],
  es: [" o ", ", "],
  // Chinese and Japanese list with the enumeration comma, and no spaces.
  zh: ["或", "、"],
  ja: ["、または", "、"],
};

/** `English or Arabic`, `English, Arabic or French`: the languages in the site's words, those a page offers unless said. */
export function languagesInWords(languages?: readonly CertificateLanguage[], siteLanguage: SiteLanguage = "en"): string {
  const names = (languages ?? offeredCertificateLanguages(siteLanguage)).map((language) => languageName(language, siteLanguage));
  if (names.length < 2) return names[0] ?? "";
  const [or, comma] = LIST_WORDS[siteLanguage];
  return `${names.slice(0, -1).join(comma)}${or}${names[names.length - 1]}`;
}
