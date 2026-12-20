import type { SampleItem } from "@/lib/certificate/sample";
import { CLASSIC_THEME, NATIONAL_PREFIX } from "@/lib/certificate/themes";
import { HOME } from "@/lib/i18n/copy/home";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { occasionById, occasionTitle } from "@/lib/occasions/resolve";

// The home page's certificates:
// samples drawn by the site's own renderer, printed without a name, so what a
// visitor sees is what an entry receives. Each can be seen in every configured language.
// How a sample is drawn and served is lib/certificate/sample.ts, shared
// with each occasion's page.

/**
 * An occasion the showcase lists. Every sample opens in the page's language, where the
 * certificate is issued in it, else in English (the owner's choice, M7.23), and a switch shows
 * it in each of the others.
 */
export type ShowcaseItem = Pick<SampleItem, "theme">;

/** In the order the page lists them. */
export const SHOWCASE: readonly ShowcaseItem[] = [
  { theme: CLASSIC_THEME },
  { theme: "birth" },
  { theme: "birthday" },
  { theme: "first-meeting" },
  { theme: "engagement" },
  { theme: "wedding" },
  { theme: "anniversary" },
  { theme: "graduation" },
  { theme: "new-home" },
  { theme: "journey" },
];

/** The sample the page opens on. */
export const SHOWCASE_FIRST = "wedding";

export function showcaseName({ theme }: ShowcaseItem, language: SiteLanguage = "en"): string {
  if (theme === CLASSIC_THEME) return HOME[language].showcase.classic;
  const occasion = occasionById(theme);
  if (occasion === null) return theme;
  // Every national day is اليوم الوطني in Arabic, Fête nationale in French and Día nacional in
  // Spanish, so outside English it is told apart by its country.
  return language !== "en" && theme.startsWith(NATIONAL_PREFIX) ? occasionTitle(occasion, language) : occasion.names[language];
}

export function showcaseNote({ theme }: ShowcaseItem, language: SiteLanguage = "en"): string | null {
  const words = HOME[language].showcase;
  if (theme === CLASSIC_THEME) return words.noOccasion;
  return theme.startsWith(NATIONAL_PREFIX) ? words.national : null;
}
