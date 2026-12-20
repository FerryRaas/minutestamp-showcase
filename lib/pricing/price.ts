import { defaultPricingConfig, validatePricingConfig, type PricingConfig } from "@/lib/pricing/config";
import {
  addDays,
  dayOfMonthOf,
  daysBetween,
  isLastDayOfMonth,
  isValidCalendarDate,
  monthDayOf,
  toDayNumber,
} from "@/lib/pricing/date";
import { MINUTES_PER_DAY, clockToMinuteIndex, isValidMinuteIndex } from "@/lib/pricing/minute";
import type {
  CalendarDate,
  DateBand,
  DateRange,
  MinuteBand,
  PriceQuote,
  PriceStep,
  ProximityBand,
} from "@/lib/pricing/types";

/**
 * Lists turned into lookups, once per config object. Validation runs here too, so a
 * config that could break the never-falls promise fails on first use rather than
 * silently mispricing.
 */
type CompiledConfig = {
  readonly patternMinutes: ReadonlySet<number>;
  readonly signatureMinutes: ReadonlySet<number>;
  readonly marqueeMonthDays: ReadonlySet<string>;
  readonly notableDates: ReadonlySet<string>;
  readonly notableDaysOfMonth: ReadonlySet<number>;
  readonly pricedStart: number;
  readonly pricedEnd: number;
};

const compiled = new WeakMap<PricingConfig, CompiledConfig>();

function compile(config: PricingConfig): CompiledConfig {
  const cached = compiled.get(config);
  if (cached !== undefined) return cached;

  validatePricingConfig(config);
  const fresh: CompiledConfig = {
    patternMinutes: new Set(config.minutes.pattern_minutes.map(clockToMinuteIndex)),
    signatureMinutes: new Set(config.minutes.signature_minutes.map(clockToMinuteIndex)),
    marqueeMonthDays: new Set(config.dates.marquee_month_days),
    notableDates: new Set(config.dates.notable_dates),
    notableDaysOfMonth: new Set(config.dates.notable_days_of_month),
    pricedStart: toDayNumber(pricedRange(config).start),
    pricedEnd: toDayNumber(pricedRange(config).end),
  };
  compiled.set(config, fresh);
  return fresh;
}

/**
 * A band that costs no more than a standard minute is not a band, it is a name. Since the
 * minute axis was removed every minute is priced the same, and
 * calling 13:00 an "Hour mark minute" in a price reason would promise a premium that is
 * not charged. So a band only survives here while its price is its own; the lists and the
 * hour rule stay, and pricing one apart in config brings its name back with it.
 */
function resolveMinuteBand(
  config: PricingConfig,
  lookups: CompiledConfig,
  minuteIndex: number,
): { band: MinuteBand; baseCents: number } {
  const standard = config.minutes.standard_cents;
  const named = (band: MinuteBand, baseCents: number) =>
    baseCents === standard ? { band: "standard" as const, baseCents: standard } : { band, baseCents };

  if (lookups.signatureMinutes.has(minuteIndex)) return named("signature", config.minutes.signature_cents);
  if (lookups.patternMinutes.has(minuteIndex)) return named("pattern", config.minutes.pattern_cents);
  if (minuteIndex % 60 === 0) return named("hour_mark", config.minutes.hour_mark_cents);
  return { band: "standard", baseCents: standard };
}

function resolveDateBand(
  config: PricingConfig,
  lookups: CompiledConfig,
  date: CalendarDate,
): { band: DateBand; multiplierBp: number } {
  if (lookups.marqueeMonthDays.has(monthDayOf(date))) {
    return { band: "marquee", multiplierBp: config.dates.marquee_multiplier_bp };
  }
  const dayOfMonth = dayOfMonthOf(date);
  const notable = lookups.notableDates.has(date)
    || lookups.notableDaysOfMonth.has(dayOfMonth)
    || (config.dates.notable_month_firsts && dayOfMonth === 1)
    || (config.dates.notable_month_lasts && isLastDayOfMonth(date));
  if (notable) {
    return { band: "notable", multiplierBp: config.dates.notable_multiplier_bp };
  }
  return { band: "standard", multiplierBp: config.dates.standard_multiplier_bp };
}

function resolveGlide(
  config: PricingConfig,
  daysUntil: number,
): { band: ProximityBand; floorCents: number } {
  let band: ProximityBand = "catalogue";
  let floorCents = config.glide.catalogue_floor_cents;
  for (const step of config.glide.steps) {
    if (daysUntil <= step.applies_when_days_until_at_most) {
      band = step.band;
      floorCents = step.floor_cents;
    }
  }
  return { band, floorCents };
}

/**
 * `max(minute_base, floor) * multiplier`, rounded to the nearest dollar. The whole
 * calculation is integer: cents times basis points, divided by 1_000_000 dollars.
 */
function quoteCents(baseCents: number, floorCents: number, multiplierBp: number): number {
  return Math.round((Math.max(baseCents, floorCents) * multiplierBp) / 1_000_000) * 100;
}

/**
 * The next dated increase for this minute, or null when nothing ahead costs more.
 * Steps that do not raise the price are skipped rather than reported, so a pattern
 * minute never promises a change that will not show up.
 */
function resolveNextStep(
  config: PricingConfig,
  date: CalendarDate,
  daysUntil: number,
  baseCents: number,
  multiplierBp: number,
  currentCents: number,
): PriceStep | null {
  for (const step of config.glide.steps) {
    if (step.applies_when_days_until_at_most >= daysUntil) continue;
    const cents = quoteCents(baseCents, step.floor_cents, multiplierBp);
    if (cents > currentCents) {
      return {
        cents,
        band: step.band,
        effective_from: addDays(date, -step.applies_when_days_until_at_most),
      };
    }
  }
  return null;
}

// Two ranges, when the owner settled that the range grows a year each January.
// What a date costs and whether it can be claimed today are separate questions: the
// resolver prices every date the range will ever open, and a date that opens next January
// already has its price, the catalogue floor. That is what keeps its opening from being a
// step that could fall (invariant 2).

/** Every date the resolver prices, open yet or not: the start to the end of the last year. */
export function pricedRange(config: PricingConfig = defaultPricingConfig): DateRange {
  return { start: config.claimable_range.start, end: `${config.claimable_range.last_year}-12-31` };
}

/**
 * The dates open for claims on `today`, the registry's today (lib/clock.ts): from the start
 * to 31 December of the year `years_ahead` past today's, and never past the last year. So
 * another year opens each 1 January, and a date once open stays open. Pure, like `price`.
 */
export function claimableRange(today: CalendarDate, config: PricingConfig = defaultPricingConfig): DateRange {
  const { start, years_ahead, last_year } = config.claimable_range;
  const year = Math.min(Number(today.slice(0, 4)) + years_ahead, last_year);
  return { start, end: `${String(year).padStart(4, "0")}-12-31` };
}

/** True for a real calendar date inside `range`, both ends included. */
export function isDateIn(date: string, range: DateRange): boolean {
  return isValidCalendarDate(date) && date >= range.start && date <= range.end;
}

/** True for a real calendar date open for claims on `today`. */
export function isClaimableDate(
  date: string,
  today: CalendarDate,
  config: PricingConfig = defaultPricingConfig,
): boolean {
  return isValidCalendarDate(today) && isDateIn(date, claimableRange(today, config));
}

/**
 * True for a real calendar date the resolver prices, open yet or not: a date the registry
 * could hold an entry for, now or once it opens. For reading what names an entry, never for
 * deciding what can be claimed.
 */
export function isPricedDate(date: string, config: PricingConfig = defaultPricingConfig): boolean {
  if (!isValidCalendarDate(date)) return false;
  const lookups = compile(config);
  const dayNumber = toDayNumber(date);
  return dayNumber >= lookups.pricedStart && dayNumber <= lookups.pricedEnd;
}

/** The calendar prestige band of a claimable date, for views that show a date without a minute. */
export function dateBandOf(
  date: CalendarDate,
  config: PricingConfig = defaultPricingConfig,
): DateBand {
  if (!isPricedDate(date, config)) {
    throw new RangeError(`${JSON.stringify(date)} is not a date the registry prices`);
  }
  return resolveDateBand(config, compile(config), date).band;
}

/**
 * The quote for a standard minute of the date: the one price a view shows when it
 * speaks for a whole day rather than a particular minute.
 */
export function standardMinuteQuote(
  date: CalendarDate,
  today: CalendarDate,
  config: PricingConfig = defaultPricingConfig,
): PriceQuote {
  const lookups = compile(config);
  for (let minuteIndex = 0; minuteIndex < MINUTES_PER_DAY; minuteIndex += 1) {
    if (resolveMinuteBand(config, lookups, minuteIndex).band === "standard") {
      return price(date, minuteIndex, today, config);
    }
  }
  throw new Error("the pricing config leaves no standard minute in the day");
}

/**
 * The time-of-day band of a minute on its own. Seeds `minutes.band`, so the table is
 * always derived from the same config that prices the minute.
 */
export function minuteBandOf(
  minuteIndex: number,
  config: PricingConfig = defaultPricingConfig,
): MinuteBand {
  if (!isValidMinuteIndex(minuteIndex)) {
    throw new RangeError(`minute_index must be an integer in 0..1439, received ${minuteIndex}`);
  }
  return resolveMinuteBand(config, compile(config), minuteIndex).band;
}

/**
 * What one minute of one date costs on the day `today` names: the date Anywhere on Earth
 * (lib/clock.ts, `registryToday`), so steps change at 00:00 UTC−12.
 *
 * Pure: `today` is an argument and the clock is never read. Prices are integer cents.
 * See the pricing spec, "The price formula".
 */
export function price(
  date: CalendarDate,
  minuteIndex: number,
  today: CalendarDate,
  config: PricingConfig = defaultPricingConfig,
): PriceQuote {
  const lookups = compile(config);

  if (!isValidCalendarDate(date)) {
    throw new RangeError(`date must be a YYYY-MM-DD calendar date, received ${JSON.stringify(date)}`);
  }
  if (!isValidCalendarDate(today)) {
    throw new RangeError(`today must be a YYYY-MM-DD calendar date, received ${JSON.stringify(today)}`);
  }
  if (!isValidMinuteIndex(minuteIndex)) {
    throw new RangeError(`minute_index must be an integer in 0..1439, received ${minuteIndex}`);
  }

  if (!isPricedDate(date, config)) {
    const { start, end } = pricedRange(config);
    throw new RangeError(`${date} is outside the dates the registry prices, ${start} to ${end}`);
  }

  const daysUntil = daysBetween(today, date);
  const minute = resolveMinuteBand(config, lookups, minuteIndex);
  const calendar = resolveDateBand(config, lookups, date);
  const glide = resolveGlide(config, daysUntil);

  const cents = quoteCents(minute.baseCents, glide.floorCents, calendar.multiplierBp);

  return {
    cents,
    band: glide.band,
    reason: {
      minute_band: minute.band,
      date_band: calendar.band,
      floor_applied: glide.floorCents > minute.baseCents,
    },
    next_step: resolveNextStep(
      config,
      date,
      daysUntil,
      minute.baseCents,
      calendar.multiplierBp,
      cents,
    ),
  };
}
