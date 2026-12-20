import type { SiteLanguage } from "@/lib/i18n/languages";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { dateInYear } from "@/lib/occasions/rules";
import { parseCalendarDate } from "@/lib/pricing/date";
import { pricedRange } from "@/lib/pricing/price";
import type { CalendarDate, DateRange } from "@/lib/pricing/types";
import type { DatedOccasion, Occasion, OccasionsConfig } from "@/lib/occasions/types";

// Which occasions a date has, and which applies when the buyer chooses nothing.
// Pure.

/** Whether an occasion can be offered. Until its design exists, it cannot. */
export type IsOffered = (id: string) => boolean;

const everything: IsOffered = () => true;

function fallsOn(occasion: DatedOccasion, date: CalendarDate, config: OccasionsConfig): boolean {
  const { year } = parseCalendarDate(date);
  if (occasion.fromYear !== null && year < occasion.fromYear) return false;
  if (occasion.skipYears.includes(year)) return false;
  return dateInYear(occasion.rule, year, config.seasonDates) === date;
}

/** The dated occasions on a date: defaults first, then the rest, each in catalogue order. */
export function occasionsOn(
  date: CalendarDate,
  config: OccasionsConfig = defaultOccasionsConfig,
  isOffered: IsOffered = everything,
): readonly DatedOccasion[] {
  const on = config.dated.filter((occasion) => isOffered(occasion.id) && fallsOn(occasion, date, config));
  return [...on.filter((occasion) => occasion.isDefault), ...on.filter((occasion) => !occasion.isDefault)];
}

/** The occasion a certificate takes when the buyer chooses none, or null for the classic design. */
export function defaultOccasionOn(
  date: CalendarDate,
  config: OccasionsConfig = defaultOccasionsConfig,
  isOffered: IsOffered = everything,
): DatedOccasion | null {
  return occasionsOn(date, config, isOffered).find((occasion) => occasion.isDefault) ?? null;
}

/**
 * The Personalize step's list: personal occasions, then the date's, then buyer-dated ones.
 * Personal first since 2026-10-02, at the owner's word: a birth or a wedding is what most
 * minutes are claimed for, and the date's own were often a far country's national day. The
 * date's default stays chosen, and the form keeps a chosen occasion at hand wherever it is.
 */
export function chooserOccasions(
  date: CalendarDate,
  config: OccasionsConfig = defaultOccasionsConfig,
  isOffered: IsOffered = everything,
): readonly Occasion[] {
  return [
    ...config.personal.filter((occasion) => isOffered(occasion.id)),
    ...occasionsOn(date, config, isOffered),
    ...config.buyerDated.filter((occasion) => isOffered(occasion.id)),
  ];
}

export function occasionById(id: string, config: OccasionsConfig = defaultOccasionsConfig): Occasion | null {
  return [...config.dated, ...config.personal, ...config.buyerDated].find((occasion) => occasion.id === id) ?? null;
}

/** How many countries the catalogue keeps a national day for, each counted once. */
export function countriesWithNationalDays(config: OccasionsConfig = defaultOccasionsConfig): number {
  return new Set(config.dated.flatMap((occasion) => (occasion.country === null ? [] : [occasion.country]))).size;
}

/**
 * An occasion as the site lists it in English: its name, and a national day's country
 * unless the name already says it (`Independence Day · Mexico`, `Canada Day`).
 */
export function occasionTitle(occasion: Occasion, language: SiteLanguage = "en"): string {
  const name = occasion.names[language];
  const code = occasion.kind === "personal" ? null : occasion.country;
  const country = code === null ? null : (COUNTRY_NAMES[code]?.[language] ?? null);
  return country === null || name.toLowerCase().includes(country.toLowerCase()) ? name : `${name} · ${country}`;
}

/**
 * The date an occasion next falls on, on or after `from`, within `range`; or, when none is
 * left in the range, the latest date it fell on before. Null only for an occasion that never
 * falls inside the range. The command bar opens a day by it, and passes the range
 * open today; left out, it is every date the registry prices.
 */
export function nextOccurrence(
  occasion: DatedOccasion,
  from: CalendarDate,
  config: OccasionsConfig = defaultOccasionsConfig,
  range: DateRange = pricedRange(),
): CalendarDate | null {
  const held = (year: number): CalendarDate | null => {
    if (occasion.fromYear !== null && year < occasion.fromYear) return null;
    if (occasion.skipYears.includes(year)) return null;
    const date = dateInYear(occasion.rule, year, config.seasonDates);
    return date !== null && date >= range.start && date <= range.end ? date : null;
  };
  const [first, fromYear, last] = [range.start, from, range.end].map((date) => parseCalendarDate(date).year);
  for (let year = Math.max(fromYear, first); year <= last; year += 1) {
    const date = held(year);
    if (date !== null && date >= from) return date;
  }
  for (let year = Math.min(fromYear, last); year >= first; year -= 1) {
    const date = held(year);
    if (date !== null && date < from) return date;
  }
  return null;
}

/** Every date an occasion falls on within `range`, oldest first: an occasion page's years. */
export function occurrencesIn(
  occasion: DatedOccasion,
  range: DateRange,
  config: OccasionsConfig = defaultOccasionsConfig,
): CalendarDate[] {
  const [first, last] = [range.start, range.end].map((date) => parseCalendarDate(date).year);
  const dates: CalendarDate[] = [];
  for (let year = first; year <= last; year += 1) {
    const date = dateInYear(occasion.rule, year, config.seasonDates);
    if (date !== null && date >= range.start && date <= range.end && fallsOn(occasion, date, config)) dates.push(date);
  }
  return dates;
}
