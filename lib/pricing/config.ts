import { SEASON_DATES } from "@/lib/pricing/data/season-dates";
import { isValidCalendarDate } from "@/lib/pricing/date";
import { clockToMinuteIndex } from "@/lib/pricing/minute";
import type { CalendarDate, ProximityBand } from "@/lib/pricing/types";

/**
 * One step of the proximity glide. A step applies when the whole days between today
 * and the date are at most `applies_when_days_until_at_most`; the nearest applicable
 * step wins. Everything further out than every step is the Catalogue band.
 */
export type GlideStep = {
  readonly band: ProximityBand;
  readonly applies_when_days_until_at_most: number;
  readonly floor_cents: number;
};

export type PricingConfig = {
  readonly claimable_range: {
    readonly start: CalendarDate;
    /**
     * How many years past the registry's current one are open: 1 is through
     * 31 December of next year, so another year opens each 1 January.
     */
    readonly years_ahead: number;
    /**
     * The furthest year the range will ever open, and the last year the resolver prices.
     * The calendar lists are generated through it: a year they do not cover would price its
     * solstices as plain days.
     */
    readonly last_year: number;
  };
  readonly glide: {
    readonly catalogue_floor_cents: number;
    /** Ordered from the furthest window to the nearest. */
    readonly steps: readonly GlideStep[];
  };
  readonly minutes: {
    readonly standard_cents: number;
    readonly hour_mark_cents: number;
    readonly pattern_cents: number;
    readonly signature_cents: number;
    /** 24-hour HH:MM. Settled reading of "and similar" in the pricing spec. */
    readonly pattern_minutes: readonly string[];
    readonly signature_minutes: readonly string[];
  };
  readonly dates: {
    /** Multipliers in basis points, so money stays integral. 16_000 is x1.6. */
    readonly standard_multiplier_bp: number;
    readonly notable_multiplier_bp: number;
    readonly marquee_multiplier_bp: number;
    /** MM-DD, applied in every year. */
    readonly marquee_month_days: readonly string[];
    readonly notable_month_firsts: boolean;
    readonly notable_month_lasts: boolean;
    readonly notable_days_of_month: readonly number[];
    /** Full YYYY-MM-DD dates, for events that move between years. */
    readonly notable_dates: readonly CalendarDate[];
  };
  /** Invariant 4: a price is locked when its pending claim is created, and held this long. */
  readonly lock: {
    readonly hold_minutes: number;
  };
};

/** Every number here comes from the pricing spec. Nothing is a literal elsewhere. */
export const defaultPricingConfig: PricingConfig = {
  claimable_range: {
    start: "1950-01-01",
    years_ahead: 1,
    last_year: 2050,
  },
  // Lowered by the owner, before the registry opened: $6, $8, $10, $12. Most
  // buyers claim a minute that has passed, so the top step is the price most people see,
  // and at $19 it was the one keeping them away. Lowering is possible only before opening;
  // after it, the never-falls promise allows a schedule to rise and never to fall.
  glide: {
    catalogue_floor_cents: 600,
    steps: [
      { band: "approaching", applies_when_days_until_at_most: 180, floor_cents: 800 },
      { band: "imminent", applies_when_days_until_at_most: 30, floor_cents: 1000 },
      { band: "archive", applies_when_days_until_at_most: -1, floor_cents: 1200 },
    ],
  },
  // Every minute of a day costs the same.
  // A buyer does not choose their minute: it is the one their thing happened in. Charging
  // nine times over because that moment landed on 11:11 prices the coincidence, not the
  // scarcity, and bills the meaning it was supposed to honour.
  minutes: {
    standard_cents: 600,
    hour_mark_cents: 600,
    pattern_cents: 600,
    signature_cents: 600,
    pattern_minutes: [],
    signature_minutes: [],
  },
  dates: {
    // M7.13: ×1.25 and ×1.5, and a notable date is one that is an event in itself. Every
    // 1st, 13th and last of a month made one day in nine dearer, and a child born on the
    // 1st paid half as much again for a coincidence nobody chose.
    standard_multiplier_bp: 10_000,
    notable_multiplier_bp: 12_500,
    marquee_multiplier_bp: 15_000,
    marquee_month_days: ["01-01", "02-14", "07-04", "10-31", "12-25", "12-31"],
    notable_month_firsts: false,
    notable_month_lasts: false,
    notable_days_of_month: [],
    notable_dates: SEASON_DATES,
  },
  lock: {
    hold_minutes: 15,
  },
};

/**
 * Fails loudly on a config that could break invariant 2, the never-falls promise, or
 * that could make a band quietly cost less than a lower one.
 */
export function validatePricingConfig(config: PricingConfig): void {
  const { claimable_range, glide, minutes, dates, lock } = config;

  if (!isValidCalendarDate(claimable_range.start)) {
    throw new Error("claimable range must start on a YYYY-MM-DD date");
  }
  if (!Number.isInteger(claimable_range.years_ahead) || claimable_range.years_ahead < 0) {
    throw new Error(`claimable range must open a whole number of years ahead, not ${claimable_range.years_ahead}`);
  }
  if (!Number.isInteger(claimable_range.last_year) || claimable_range.last_year < Number(claimable_range.start.slice(0, 4))) {
    throw new Error(
      `claimable range starts after its last year: ${claimable_range.start} to ${claimable_range.last_year}`,
    );
  }

  if (!Number.isInteger(lock.hold_minutes) || lock.hold_minutes <= 0) {
    throw new Error(`the price lock must hold for a whole number of minutes, not ${lock.hold_minutes}`);
  }

  if (glide.steps.length === 0) {
    throw new Error("the glide needs at least one step");
  }

  let previousWindow = Number.POSITIVE_INFINITY;
  let previousFloor = glide.catalogue_floor_cents;
  for (const step of glide.steps) {
    if (!Number.isInteger(step.applies_when_days_until_at_most)) {
      throw new Error(`glide window for ${step.band} must be a whole number of days`);
    }
    if (step.applies_when_days_until_at_most >= previousWindow) {
      throw new Error(
        `glide windows must narrow step by step; ${step.band} widens it to ${step.applies_when_days_until_at_most}`,
      );
    }
    if (!Number.isInteger(step.floor_cents) || step.floor_cents <= previousFloor) {
      throw new Error(
        `each glide floor must rise: ${step.band} is ${step.floor_cents} after ${previousFloor}`,
      );
    }
    previousWindow = step.applies_when_days_until_at_most;
    previousFloor = step.floor_cents;
  }

  const bases = [
    ["standard", minutes.standard_cents],
    ["hour_mark", minutes.hour_mark_cents],
    ["pattern", minutes.pattern_cents],
    ["signature", minutes.signature_cents],
  ] as const;
  let previousBase = 0;
  for (const [band, base] of bases) {
    if (!Number.isInteger(base) || base < previousBase) {
      throw new Error(
        `minute band bases must not fall as precedence rises: ${band} is ${base} after ${previousBase}`,
      );
    }
    previousBase = base;
  }

  for (const [label, list] of [
    ["pattern minutes", minutes.pattern_minutes],
    ["signature minutes", minutes.signature_minutes],
  ] as const) {
    for (const clock of list) {
      try {
        clockToMinuteIndex(clock);
      } catch {
        throw new Error(`${label} contains ${JSON.stringify(clock)}, which is not an HH:MM time`);
      }
    }
    if (new Set(list).size !== list.length) {
      throw new Error(`${label} contains a duplicate`);
    }
  }

  if (dates.standard_multiplier_bp <= 0) {
    throw new Error("the standard multiplier must be positive");
  }
  if (
    dates.notable_multiplier_bp < dates.standard_multiplier_bp
    || dates.marquee_multiplier_bp < dates.notable_multiplier_bp
  ) {
    throw new Error("date multipliers must not fall as prestige rises");
  }

  for (const monthDay of dates.marquee_month_days) {
    if (!isValidCalendarDate(`2024-${monthDay}`)) {
      throw new Error(`marquee month-day ${JSON.stringify(monthDay)} is not an MM-DD date`);
    }
  }
  for (const date of dates.notable_dates) {
    if (!isValidCalendarDate(date)) {
      throw new Error(`notable dates contain ${JSON.stringify(date)}, which is not a date`);
    }
  }
  for (const day of dates.notable_days_of_month) {
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      throw new Error(`notable day of month ${day} is not a day of a month`);
    }
  }
}
