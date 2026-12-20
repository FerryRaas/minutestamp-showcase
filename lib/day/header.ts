import { fill, ltr } from "@/lib/i18n/copy";
import { DAY } from "@/lib/i18n/copy/day";
import { longDate, weekdayName } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { addDays, daysBetween } from "@/lib/pricing/date";
import { MINUTES_PER_DAY } from "@/lib/pricing/minute";
import { dateBandOf, standardMinuteQuote } from "@/lib/pricing/price";
import type { CalendarDate, DateBand } from "@/lib/pricing/types";

// The words above the day grid, from the architecture spec ("Day header"),
// and from M2c the same facts as stats: a label, a value and a detail each. Pure: `today`
// is passed in, so every wording can be tested without a clock.

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function bandLabel(band: DateBand, language: SiteLanguage): string | null {
  return band === "standard" ? null : DAY[language].head[band];
}

/** `Marquee date`, `Notable date`, or null for a standard one; the entry page's chip too. */
export function dateBandLabel(date: CalendarDate, language: SiteLanguage = "en"): string | null {
  return bandLabel(dateBandOf(date), language);
}

/** One fact of the day header, set as a stat: `Minutes claimed` · `87` · `of 1440`. */
export type DayStat = {
  readonly label: string;
  readonly value: string;
  readonly detail: string | null;
};

export type DayHeaderCopy = {
  /** `14 March 2027` */
  readonly title: string;
  /** The day-scoped count, the entry #1 hook, or nothing. */
  readonly tally: string | null;
  readonly dateBandLabel: string | null;
  readonly priceLine: string;
  /** The day-scoped count, for today and later dates only. Never year-scoped (invariant 6). */
  readonly claimed: DayStat | null;
  /** A standard minute of the date. */
  readonly price: DayStat;
  /** When the price of a standard minute moves next, or null on a past date. */
  readonly nextStep: DayStat | null;
  /** A past date's `entry #1 of 1440 for this date`, while none of it is claimed. */
  readonly hook: string | null;
};

/** `14 March 2027`, or in another of the site's languages, `14 مارس 2027`. */
export function formatLongDate(date: CalendarDate, language: SiteLanguage = "en"): string {
  return longDate(date, language);
}

/** `Sunday`: a date's weekday, as the calendar has it everywhere. */
export function formatWeekday(date: CalendarDate, language: SiteLanguage = "en"): string {
  return weekdayName(date, language);
}

/**
 * `$6`, `$6.50`: a price in US dollars, written the same in every language of the site (the
 * owner's choice, M7.23), as the notation is. Arabic holds it left to right where it sits in
 * a sentence.
 */
export function formatDollars(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

export function dayHeader({
  date,
  today,
  claimedCount,
  language = "en",
}: {
  date: CalendarDate;
  today: CalendarDate;
  claimedCount: number;
  language?: SiteLanguage;
}): DayHeaderCopy {
  const words = DAY[language].head;
  const total = MINUTES_PER_DAY;
  // A price inside an Arabic sentence is kept whole and left to right.
  const inLine = (price: string) => (language === "ar" ? ltr(price) : price);
  const quote = standardMinuteQuote(date, today);
  const title = formatLongDate(date, language);
  const dateBandLabel = bandLabel(quote.reason.date_band, language);
  const now = formatDollars(quote.cents);
  // A past date sits on the Archive step: no count, no glide language, and the entry #1
  // hook only while it is still true.
  if (daysBetween(today, date) < 0) {
    const hook = claimedCount === 0 ? fill(words.hook, { total }) : null;
    return {
      title,
      tally: hook,
      dateBandLabel,
      priceLine: fill(words.pastPrice, { price: inLine(now) }),
      claimed: null,
      price: { label: words.standardMinute, value: now, detail: null },
      nextStep: null,
      hook,
    };
  }

  const step = quote.next_step;
  let priceLine = fill(words.futurePrice, { price: inLine(now) });
  let nextStep: DayStat | null = null;
  if (step !== null) {
    const next = formatDollars(step.cents);
    // The Archive begins the day after the date, which the pricing spec words as "after".
    const when = step.band === "archive"
      ? fill(words.after, { date: formatLongDate(addDays(step.effective_from, -1), language) })
      : fill(words.on, { date: formatLongDate(step.effective_from, language) });
    priceLine = fill(words.moves, { line: priceLine, price: inLine(next), when });
    nextStep = { label: words.nextStep, value: next, detail: when };
  }

  return {
    title,
    tally: fill(words.tally, { count: claimedCount, total }),
    dateBandLabel,
    priceLine,
    claimed: { label: words.claimed, value: String(claimedCount), detail: fill(words.of, { total }) },
    price: { label: words.standardMinute, value: now, detail: words.now },
    nextStep,
    hook: null,
  };
}
