import { formatDollars, formatLongDate } from "@/lib/day/header";
import { glideSteps, multiplier, ordinal } from "@/lib/home/prices";
import { fill, ltr, plural } from "@/lib/i18n/copy";
import { ABOUT } from "@/lib/i18n/copy/about";
import { dayAndMonth } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { minuteBandName, stepName } from "@/lib/minute/copy";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import { addDays } from "@/lib/pricing/date";
import { MINUTES_PER_DAY, clockToMinuteIndex } from "@/lib/pricing/minute";
import { dateBandOf, minuteBandOf, price } from "@/lib/pricing/price";
import type { CalendarDate, DateBand, MinuteBand, ProximityBand } from "@/lib/pricing/types";

// The published price schedule on /about, which the pricing spec
// requires (implementation requirement 5): "An undisclosed rising price is a dark pattern;
// a disclosed one is a schedule." Every figure comes from the pricing config, and every
// worked example is priced by the resolver itself, so the page cannot drift from what a
// claim costs. The promise itself, in the pricing spec's words, is in lib/i18n/copy/about.ts.
// In each of the site's languages; a function not told one speaks English.

/** How each language joins the last of a list with `and`: French and Spanish. */
const AND: Readonly<Record<SiteLanguage, string>> = { en: " and ", ar: " و", fr: " et ", es: " y ", zh: "和", ja: "と" };

/**
 * `a, b and c`, or `a, b, and c` where the items hold an `and` of their own; `a، وb، وc` in
 * Arabic; `a, b et c`, `a, b y c`, which never take the serial comma.
 */
function inWords(items: readonly string[], language: SiteLanguage, { serial = false } = {}): string {
  if (items.length <= 1) return items.join("");
  if (language === "ar") return `${items.slice(0, -1).join("، ")}، و${items.at(-1)}`;
  if (language === "zh" || language === "ja") return `${items.slice(0, -1).join("、")}${AND[language]}${items.at(-1)}`;
  return `${items.slice(0, -1).join(", ")}${serial && language === "en" ? "," : ""}${AND[language]}${items.at(-1)}`;
}

const NO_BREAK = "\u00a0";

/** `14 February`: a month-day of any year, held together so a line never breaks inside it. */
const dayOfMonth = (monthDay: string, language: SiteLanguage) => dayAndMonth(monthDay, language).replaceAll(" ", NO_BREAK);

/** A figure an Arabic sentence or cell holds left to right, as `$8` and `×1.25` are written. */
const figure = (text: string, language: SiteLanguage) => (language === "ar" ? ltr(text) : text);

export type MinuteBandRow = {
  readonly band: MinuteBand;
  readonly name: string;
  readonly which: string;
  readonly perDay: number;
  readonly base: string;
};

export function minuteBandRows(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): MinuteBandRow[] {
  const words = ABOUT[language].schedule.minutes;
  const { minutes } = config;
  const perDay: Record<MinuteBand, number> = { standard: 0, hour_mark: 0, pattern: 0, signature: 0 };
  for (let minuteIndex = 0; minuteIndex < MINUTES_PER_DAY; minuteIndex += 1) perDay[minuteBandOf(minuteIndex, config)] += 1;

  const onTheHour = minutes.signature_minutes.filter((clock) => clockToMinuteIndex(clock) % 60 === 0);
  const which: Record<MinuteBand, string> = {
    standard: words.standard,
    hour_mark: onTheHour.length === 0 ? words.hourMark : fill(words.hourMarkExcept, { minutes: inWords(onTheHour, language) }),
    pattern: minutes.pattern_minutes.join(language === "ar" ? "، " : ", "),
    signature: inWords(minutes.signature_minutes, language),
  };
  const base: Record<MinuteBand, number> = {
    standard: minutes.standard_cents,
    hour_mark: minutes.hour_mark_cents,
    pattern: minutes.pattern_cents,
    signature: minutes.signature_cents,
  };
  const bands = ["standard", "hour_mark", "pattern", "signature"] as const;
  // Nothing to publish when every minute costs the same: four rows
  // of one number explain less than no table at all. The mechanism stays in the config,
  // so the table returns of its own accord if a band is ever priced differently again.
  if (bands.every((band) => base[band] === base.standard)) return [];

  return bands.map((band) => ({
    band,
    name: minuteBandName(band, language),
    which: which[band],
    perDay: perDay[band],
    base: figure(formatDollars(base[band]), language),
  }));
}

export type DateBandRow = {
  readonly band: DateBand;
  readonly name: string;
  readonly which: string;
  readonly multiplier: string;
};

export function dateBandRows(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): DateBandRow[] {
  const words = ABOUT[language].schedule.dates;
  const { dates } = config;
  const edges = [dates.notable_month_firsts ? words.first : null, dates.notable_month_lasts ? words.last : null].filter(
    (edge): edge is string => edge !== null,
  );
  const notable = [
    ...(edges.length === 0 ? [] : [fill(words.edges, { edges: edges.join(AND[language]) })]),
    // English writes the day `13th`; the others the number, their words around it.
    ...dates.notable_days_of_month.map((day) => fill(words.dayOfMonth, { day: language === "en" ? ordinal(day) : day })),
    ...(dates.notable_dates.length === 0 ? [] : [words.seasons]),
  ];
  const which = notable.length === 0 ? words.none : inWords(notable, language, { serial: true });
  const times = (bp: number) => figure(multiplier(bp, language), language);
  return [
    { band: "standard", name: words.standard, which: words.standardWhich, multiplier: times(dates.standard_multiplier_bp) },
    { band: "notable", name: words.notable, which: which.charAt(0).toUpperCase() + which.slice(1), multiplier: times(dates.notable_multiplier_bp) },
    {
      band: "marquee",
      name: words.marquee,
      which: inWords(dates.marquee_month_days.map((monthDay) => dayOfMonth(monthDay, language)), language),
      multiplier: times(dates.marquee_multiplier_bp),
    },
  ];
}

export type StepRow = {
  readonly band: ProximityBand;
  readonly name: string;
  readonly when: string;
  /** The least any minute of the date costs on this step, before its multiplier. */
  readonly floor: string;
};

export function stepRows(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): StepRow[] {
  const floors = [config.glide.catalogue_floor_cents, ...config.glide.steps.map((step) => step.floor_cents)];
  return glideSteps(config, language).map((step, index) => ({
    band: step.band,
    name: step.name,
    when: step.when,
    floor: figure(formatDollars(floors[index]), language),
  }));
}

/** Worked examples: the same minutes, placed by distance rather than by a day that passes. */
const EXAMPLES: readonly { clock: string; date: CalendarDate; daysAway: number | null }[] = [
  { clock: "09:41", date: "2027-07-15", daysAway: 306 },
  { clock: "14:20", date: "2026-10-03", daysAway: 21 },
  { clock: "23:15", date: "2026-12-31", daysAway: 110 },
  { clock: "11:11", date: "2027-02-14", daysAway: 155 },
  { clock: "09:41", date: "1987-06-03", daysAway: null },
  { clock: "00:00", date: "1999-12-31", daysAway: null },
];

/** A day after every past example, for pricing them; any later day prices them the same. */
const PAST_EXAMPLES_PRICED_ON: CalendarDate = "2026-09-12";

export type WorkedExample = {
  readonly minute: string;
  readonly date: string;
  readonly step: string;
  readonly calculation: string;
  readonly price: string;
};

export function workedExamples(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): WorkedExample[] {
  const words = ABOUT[language].schedule.example;
  const { minutes, dates, glide } = config;
  const bases: Record<MinuteBand, number> = {
    standard: minutes.standard_cents,
    hour_mark: minutes.hour_mark_cents,
    pattern: minutes.pattern_cents,
    signature: minutes.signature_cents,
  };
  const multipliers: Record<DateBand, number> = {
    standard: dates.standard_multiplier_bp,
    notable: dates.notable_multiplier_bp,
    marquee: dates.marquee_multiplier_bp,
  };
  const floorOf = (band: ProximityBand) =>
    band === "catalogue" ? glide.catalogue_floor_cents : (glide.steps.find((step) => step.band === band)?.floor_cents ?? 0);

  return EXAMPLES.map(({ clock, date, daysAway }) => {
    const today = daysAway === null ? PAST_EXAMPLES_PRICED_ON : addDays(date, -daysAway);
    const quote = price(date, clockToMinuteIndex(clock), today, config);
    const base = bases[quote.reason.minute_band];
    const floor = floorOf(quote.band);
    const bp = multipliers[quote.reason.date_band];
    // The sum shown must be the sum charged.
    if (Math.round((Math.max(base, floor) * bp) / 10_000 / 100) * 100 !== quote.cents) {
      throw new Error(`the worked example ${date} ${clock} does not add up to its price`);
    }
    const band = dateBandOf(date, config);
    const place = band === "standard" ? words.standard : dayOfMonth(date.slice(5), language);
    return {
      minute: clock,
      date: daysAway === null ? formatLongDate(date, language) : fill(words.away, { place, days: plural(language, daysAway, words.days) }),
      step: stepName(quote.band, language),
      // The page's two steps, done: the higher of the two, times the date's multiplier.
      calculation: `${figure(formatDollars(Math.max(base, floor)), language)} × ${multiplier(bp, language).slice(1)}`,
      price: figure(formatDollars(quote.cents), language),
    };
  });
}

export type PriceRule = { readonly title: string; readonly text: string };

/** Requirements 2, 3 and 6 of the pricing spec, said plainly. */
export function priceRules(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): PriceRule[] {
  const { clock, held, once, minutes } = ABOUT[language].schedule.rules;
  return [
    clock,
    { title: held.title, text: fill(held.text, { minutes: plural(language, config.lock.hold_minutes, minutes) }) },
    once,
  ];
}
