import type { SiteLanguage } from "@/lib/i18n/languages";
import type { CalendarDate } from "@/lib/pricing/types";

// The shapes of the occasions spec in configuration.

/**
 * A name in every language of the site, which holds every certificate language: the site
 * names occasions and countries in French and Spanish too.
 */
export type LocalizedName = Readonly<Record<SiteLanguage, string>>;

/** 0 is Sunday, as `Date.prototype.getUTCDay` counts. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DateRule =
  /** The same Gregorian month and day every year. */
  | { readonly kind: "fixed"; readonly month: number; readonly day: number }
  /** Easter by the Gregorian or the Julian computus, given as a Gregorian date, plus an offset. */
  | { readonly kind: "easter"; readonly calendar: "gregorian" | "julian"; readonly offsetDays: number }
  /** The nth weekday of a month (`nth` from 1), plus an offset. */
  | {
      readonly kind: "nth-weekday";
      readonly month: number;
      readonly weekday: Weekday;
      readonly nth: number;
      readonly offsetDays: number;
    }
  /** The first given weekday on or after a month and day. */
  | { readonly kind: "weekday-on-or-after"; readonly month: number; readonly day: number; readonly weekday: Weekday }
  /** The UTC date of the equinox or solstice in that month, from the dates pricing uses. */
  | { readonly kind: "season"; readonly month: 3 | 6 | 9 | 12 };

/** An occasion whose date the product knows: fixed or computed. National days are these. */
export type DatedOccasion = {
  readonly kind: "dated";
  readonly id: string;
  readonly names: LocalizedName;
  readonly rule: DateRule;
  /** Applied when the buyer chooses nothing. Global occasions only. */
  readonly isDefault: boolean;
  /** The year of its first occurrence, when that falls inside the claimable range. */
  readonly fromYear: number | null;
  /** Years it was not held. */
  readonly skipYears: readonly number[];
  /** ISO 3166 code of a national day's country; null for a global occasion. */
  readonly country: string | null;
};

export type BuyerCalendar =
  | "hijri"
  | "chinese"
  | "korean"
  | "hindu"
  | "sikh"
  | "buddhist"
  | "solar-hijri"
  | "hebrew"
  | "nepali";

/** An occasion on a calendar the product does not compute: the buyer decides the date. */
export type BuyerDatedOccasion = {
  readonly kind: "buyer-dated";
  readonly id: string;
  readonly names: LocalizedName;
  readonly calendar: BuyerCalendar;
  readonly country: string | null;
};

export type PersonalOccasion = {
  readonly kind: "personal";
  readonly id: string;
  readonly names: LocalizedName;
};

export type Occasion = DatedOccasion | BuyerDatedOccasion | PersonalOccasion;

export type OccasionsConfig = {
  /** In catalogue order: fixed, then computed, then national days by country. */
  readonly dated: readonly DatedOccasion[];
  readonly personal: readonly PersonalOccasion[];
  readonly buyerDated: readonly BuyerDatedOccasion[];
  /** UTC dates of the equinoxes and solstices, for `season` rules. */
  readonly seasonDates: readonly CalendarDate[];
};
