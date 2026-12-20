import { fill, plural } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { nationalDayName } from "@/lib/occasions/national-day-names";
import { shortWhen, whenItFalls, type CountryPage, type OccasionPage } from "@/lib/occasions/pages";
import { parseCalendarDate } from "@/lib/pricing/date";
import { pricedRange } from "@/lib/pricing/price";
import type { BuyerCalendar, OccasionsConfig } from "@/lib/occasions/types";

// What an occasion's page and a country's page say: in the tab, in
// a search result, and at the head of the page. Nothing here depends on today, so the pages
// are built once; what does (the next date, its price, the years open) streams in on the page.
// In each of the site's languages.

export type PageCopy = {
  readonly eyebrow: string;
  readonly heading: string;
  readonly lede: string;
  /** The tab and the search result's heading. */
  readonly title: string;
  readonly description: string;
};

const CALENDAR_KEYS = {
  hijri: "hijri",
  chinese: "chinese",
  korean: "korean",
  hindu: "hindu",
  sikh: "sikh",
  buddhist: "buddhist",
  "solar-hijri": "solarHijri",
  hebrew: "hebrew",
  nepali: "nepali",
} as const satisfies Readonly<Record<BuyerCalendar, string>>;

/** `from 1950 to 31 December of next year`: the range, in words that stay true as it grows. */
function openRange(language: SiteLanguage): string {
  return fill(OCCASIONS[language].page.range, { start: parseCalendarDate(pricedRange().start).year });
}

function sentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function occasionPageCopy(
  page: OccasionPage,
  language: SiteLanguage = "en",
  config: OccasionsConfig = defaultOccasionsConfig,
): PageCopy {
  const words = OCCASIONS[language].page;
  const { occasion } = page;
  const name = occasion.names[language];
  const common = {
    eyebrow: words.occasion,
    heading: name,
    title: fill(words.title, { name }),
  };

  switch (occasion.kind) {
    case "dated": {
      const when = whenItFalls(occasion, language, config);
      return {
        ...common,
        lede: fill(words.dated.lede, { when: sentence(when) }),
        description: fill(words.dated.description, { name, when }),
      };
    }
    case "buyer-dated": {
      const calendar = words.calendars[CALENDAR_KEYS[occasion.calendar]];
      return {
        ...common,
        lede: fill(words.buyerDated.lede, { calendar }),
        description: fill(words.buyerDated.description, { name, calendar }),
      };
    }
    case "personal": {
      const range = openRange(language);
      return {
        ...common,
        lede: fill(words.personal.lede, { range }),
        // English runs the name into its sentence (`the minute of a birth`); the others set it first.
        description: fill(words.personal.description, { name: language === "en" ? `${name.charAt(0).toLowerCase()}${name.slice(1)}` : name, range }),
      };
    }
  }
}

export function countryPageCopy(
  page: CountryPage,
  language: SiteLanguage = "en",
  config: OccasionsConfig = defaultOccasionsConfig,
): PageCopy {
  const words = OCCASIONS[language].page;
  const [day] = page.days;
  const name = nationalDayName(day, language);
  const country = page.name[language];
  const when = whenItFalls(day, language, config);
  return {
    eyebrow: words.nationalDay,
    heading: country,
    lede: fill(words.country.lede, { day: name, when }),
    title: fill(words.country.title, { country, day: name, short: shortWhen(day, language, config) }),
    description: fill(words.country.description, { country, day: name, when }),
  };
}

/** `194 countries`, `194 دولة`. */
export function countriesInWords(count: number, language: SiteLanguage): string {
  return plural(language, count, OCCASIONS[language].countries);
}
