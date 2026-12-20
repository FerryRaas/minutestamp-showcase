import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import { BUYER_DATED_OCCASIONS } from "@/lib/occasions/data/buyer-dated";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { COMPUTED_OCCASIONS, FIXED_OCCASIONS } from "@/lib/occasions/data/global";
import { NATIONAL_DAYS, type NationalDays } from "@/lib/occasions/data/national-days";
import { PERSONAL_OCCASIONS } from "@/lib/occasions/data/personal";
import { SEASON_DATES } from "@/lib/pricing/data/season-dates";
import { isValidCalendarDate } from "@/lib/pricing/date";
import type { DatedOccasion, DateRule, OccasionsConfig } from "@/lib/occasions/types";

// The occasions catalogue of the occasions spec as configuration (invariant 10).

/** A national day is named by its own day in English; other languages say "national day". */
/**
 * What a national day is called on its certificate in the languages that name it by what it
 * is rather than by its own name: `اليوم الوطني` `Fête nationale` and
 * `Día nacional`, and `国庆日` and `ナショナルデー`. The country goes beside it.
 */
const NATIONAL_DAY_NAMES = { ar: "اليوم الوطني", fr: "Fête nationale", es: "Día nacional", zh: "国庆日", ja: "ナショナルデー" } as const;

export function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** `national-ca-canada-day`: one dated occasion per day of each country. */
export function nationalOccasions(rows: readonly NationalDays[]): DatedOccasion[] {
  return rows.flatMap(({ country, days }) =>
    days.map(([monthDay, name, fromYear]): DatedOccasion => {
      const [month, day] = monthDay.split("-").map(Number);
      return {
        kind: "dated",
        id: `national-${country.toLowerCase()}-${slug(name)}`,
        names: { en: name, ...NATIONAL_DAY_NAMES },
        rule: { kind: "fixed", month, day },
        isDefault: false,
        fromYear: fromYear ?? null,
        skipYears: [],
        country,
      };
    }),
  );
}

export const defaultOccasionsConfig: OccasionsConfig = {
  dated: [...FIXED_OCCASIONS, ...COMPUTED_OCCASIONS, ...nationalOccasions(NATIONAL_DAYS)],
  personal: PERSONAL_OCCASIONS,
  buyerDated: BUYER_DATED_OCCASIONS,
  seasonDates: SEASON_DATES,
};

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isWeekday = (value: number) => Number.isInteger(value) && value >= 0 && value <= 6;
const isMonth = (value: number) => Number.isInteger(value) && value >= 1 && value <= 12;
/** A month and day that exist in some year: checked against a leap year. */
const isMonthDay = (month: number, day: number) => isMonth(month) && isValidCalendarDate(`2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);

function validateRule(id: string, rule: DateRule): void {
  const fail = (problem: string) => {
    throw new Error(`occasion ${id}: ${problem}`);
  };
  switch (rule.kind) {
    case "fixed":
      if (!isMonthDay(rule.month, rule.day)) fail(`${rule.month}-${rule.day} is not a date in any year`);
      return;
    case "easter":
      if (!Number.isInteger(rule.offsetDays)) fail("the Easter offset must be whole days");
      return;
    case "nth-weekday":
      if (!isMonth(rule.month) || !isWeekday(rule.weekday)) fail("the weekday rule needs a month and a weekday");
      if (!Number.isInteger(rule.nth) || rule.nth < 1 || rule.nth > 5) fail(`nth ${rule.nth} can never fall in a month`);
      if (!Number.isInteger(rule.offsetDays)) fail("the weekday offset must be whole days");
      return;
    case "weekday-on-or-after":
      if (!isMonthDay(rule.month, rule.day) || !isWeekday(rule.weekday)) fail("the weekday rule needs a date and a weekday");
      return;
    case "season":
      if (![3, 6, 9, 12].includes(rule.month)) fail("an equinox or solstice falls in March, June, September or December");
      return;
  }
}

/** Fails loudly on a catalogue the resolver or a certificate could not use. */
export function validateOccasionsConfig(config: OccasionsConfig): void {
  const all = [...config.dated, ...config.personal, ...config.buyerDated];
  const seen = new Set<string>();

  for (const occasion of all) {
    if (!ID.test(occasion.id)) throw new Error(`occasion id ${JSON.stringify(occasion.id)} is not lower-case words joined by hyphens`);
    if (seen.has(occasion.id)) throw new Error(`occasion id ${occasion.id} is a duplicate`);
    seen.add(occasion.id);

    for (const language of CERTIFICATE_LANGUAGES) {
      if (occasion.names[language].trim() === "") throw new Error(`occasion ${occasion.id} has no ${language} name`);
    }
    if (occasion.kind !== "personal" && occasion.country !== null && COUNTRY_NAMES[occasion.country] === undefined) {
      throw new Error(`occasion ${occasion.id}: no names for country ${occasion.country}`);
    }
  }

  for (const occasion of config.dated) {
    validateRule(occasion.id, occasion.rule);
    if (occasion.isDefault && occasion.country !== null) {
      throw new Error(`occasion ${occasion.id}: a national day is never a default`);
    }
    if (occasion.fromYear !== null && !Number.isInteger(occasion.fromYear)) {
      throw new Error(`occasion ${occasion.id}: the first year must be a whole year`);
    }
    if (occasion.skipYears.some((year) => !Number.isInteger(year))) {
      throw new Error(`occasion ${occasion.id}: skipped years must be whole years`);
    }
  }
}
