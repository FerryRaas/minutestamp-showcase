import { describe, expect, it } from "vitest";

import { defaultPricingConfig, validatePricingConfig, type PricingConfig } from "@/lib/pricing/config";
import { SEASON_DATES } from "@/lib/pricing/data/season-dates";
import { isValidCalendarDate } from "@/lib/pricing/date";

/** Deep clone so a test can break one value without leaking into the next test. */
function mutableConfig(): PricingConfig {
  return structuredClone(defaultPricingConfig) as PricingConfig;
}

describe("default pricing config", () => {
  it("matches the numbers published in the pricing spec", () => {
    const { claimable_range, glide, minutes, dates } = defaultPricingConfig;

    expect(claimable_range).toEqual({ start: "1950-01-01", years_ahead: 1, last_year: 2050 });

    // The owner's: $6, $8, $10 and $12, steps of $2.
    expect(glide.catalogue_floor_cents).toBe(600);
    expect(glide.steps).toEqual([
      { band: "approaching", applies_when_days_until_at_most: 180, floor_cents: 800 },
      { band: "imminent", applies_when_days_until_at_most: 30, floor_cents: 1000 },
      { band: "archive", applies_when_days_until_at_most: -1, floor_cents: 1200 },
    ]);

    // Every minute of a day costs the same, and no
    // more than the lowest step, or the lowest step would never be the price of anything.
    expect(minutes.standard_cents).toBe(600);
    expect(minutes.hour_mark_cents).toBe(600);
    expect(minutes.pattern_cents).toBe(600);
    expect(minutes.signature_cents).toBe(600);
    expect(minutes.standard_cents).toBeLessThanOrEqual(glide.catalogue_floor_cents);
    expect(minutes.pattern_minutes).toEqual([]);
    expect(minutes.signature_minutes).toEqual([]);

    expect(dates.standard_multiplier_bp).toBe(10_000);
    // M7.13: ×1.25 and ×1.5, and only the days that are an event in themselves are notable:
    // the solstices and equinoxes, not every 1st, 13th and last of a month.
    expect(dates.notable_multiplier_bp).toBe(12_500);
    expect(dates.marquee_multiplier_bp).toBe(15_000);
    expect(dates.marquee_month_days).toEqual(["01-01", "02-14", "07-04", "10-31", "12-25", "12-31"]);
    expect(dates.notable_days_of_month).toEqual([]);
    expect(dates.notable_month_firsts).toBe(false);
    expect(dates.notable_month_lasts).toBe(false);
    expect(dates.notable_dates).toBe(SEASON_DATES);
  });

  it("passes its own validation", () => {
    expect(() => validatePricingConfig(defaultPricingConfig)).not.toThrow();
  });
});

describe("the minute's own time of day", () => {
  const { minutes } = defaultPricingConfig;

  it("no longer changes what a minute costs", () => {
    // Axis 2, removed by the owner: a buyer does not choose their
    // minute, so charging more for 11:11 prices a coincidence and bills the meaning.
    const bases = [minutes.standard_cents, minutes.hour_mark_cents, minutes.pattern_cents, minutes.signature_cents];
    expect(new Set(bases).size).toBe(1);
    expect(bases[0]).toBe(600);
  });

  it("names no minute as special any more", () => {
    expect(minutes.pattern_minutes).toEqual([]);
    expect(minutes.signature_minutes).toEqual([]);
  });

  it("keeps the mechanism, so a band can be priced apart again without new code", () => {
    const apart = { ...defaultPricingConfig, minutes: { ...minutes, signature_cents: 9500, signature_minutes: ["00:00"] } };
    expect(() => validatePricingConfig(apart)).not.toThrow();
  });
});

describe("season dates", () => {
  it("holds four verified events for every year the range will ever reach", () => {
    expect(SEASON_DATES).toHaveLength((2050 - 1950 + 1) * 4);
    expect(new Set(SEASON_DATES).size).toBe(SEASON_DATES.length);
    expect([...SEASON_DATES]).toEqual([...SEASON_DATES].sort());

    for (const date of SEASON_DATES) {
      expect(isValidCalendarDate(date)).toBe(true);
      expect(date >= "1950-01-01" && date <= "2050-12-31").toBe(true);
    }

    for (let year = 1950; year <= 2050; year += 1) {
      expect(SEASON_DATES.filter((d) => d.startsWith(`${year}-`))).toHaveLength(4);
    }
  });

  it("uses the UTC day the event actually fell on", () => {
    // Spot values checked against an independent published table, in UT.
    expect(SEASON_DATES).toContain("2008-06-20"); // 23:59:15 UT, the closest call in the range
    expect(SEASON_DATES).not.toContain("2008-06-21");
    expect(SEASON_DATES).toContain("1997-09-22"); // 23:55:33 UT
    expect(SEASON_DATES).not.toContain("1997-09-23");
    expect(SEASON_DATES).toContain("1974-03-21"); // 00:06:36 UT
    expect(SEASON_DATES).toContain("1964-09-23"); // 00:16:51 UT
    expect(SEASON_DATES).toContain("2026-09-23");
    expect(SEASON_DATES).toContain("2027-12-22");
    // The list runs to 2050. Checked against Espenak's table, 2001 to 2100, in GMT.
    expect(SEASON_DATES).toContain("2043-12-22"); // 00:01:28 UT here, 00:02 in the table
    expect(SEASON_DATES).not.toContain("2043-12-21");
    expect(SEASON_DATES).toContain("2040-03-20"); // 00:11 UT
  });

  // The range grows a year each January and stops at `last_year`. Raise that
  // without regenerating the list and the solstices of the new years would price as plain
  // days, silently. This is what makes it loud.
  it("reaches the last year the range may open", () => {
    const { last_year } = defaultPricingConfig.claimable_range;
    expect(SEASON_DATES.at(-1)?.startsWith(`${last_year}-`)).toBe(true);
  });
});

describe("config validation", () => {
  it("rejects a glide whose floors do not rise", () => {
    const config = mutableConfig();
    // The imminent step below the approaching one: a date's price would fall as it neared.
    (config.glide.steps[1] as { floor_cents: number }).floor_cents = 700;
    expect(() => validatePricingConfig(config)).toThrow(/floor/i);
  });

  it("rejects a glide whose windows are not ordered", () => {
    const config = mutableConfig();
    (config.glide.steps[1] as { applies_when_days_until_at_most: number })
      .applies_when_days_until_at_most = 200;
    expect(() => validatePricingConfig(config)).toThrow(/window/i);
  });

  it("rejects a catalogue floor above the first step", () => {
    const config = mutableConfig();
    (config.glide as { catalogue_floor_cents: number }).catalogue_floor_cents = 1200;
    expect(() => validatePricingConfig(config)).toThrow(/floor/i);
  });

  it("rejects minute bases that do not follow band precedence", () => {
    const config = mutableConfig();
    (config.minutes as { pattern_cents: number }).pattern_cents = 100;
    expect(() => validatePricingConfig(config)).toThrow(/minute band/i);
  });

  it("rejects multipliers that fall below the standard multiplier", () => {
    const config = mutableConfig();
    (config.dates as { notable_multiplier_bp: number }).notable_multiplier_bp = 5_000;
    expect(() => validatePricingConfig(config)).toThrow(/multiplier/i);
  });

  it("rejects a malformed claimable range", () => {
    type Range = { start: string; years_ahead: number; last_year: number };
    const malformed: ((range: Range) => void)[] = [
      (range) => (range.start = "1950-13-01"),
      (range) => (range.last_year = 1949),
      (range) => (range.years_ahead = -1),
      (range) => (range.years_ahead = 0.5),
    ];
    for (const breakIt of malformed) {
      const config = mutableConfig();
      breakIt(config.claimable_range as Range);
      expect(() => validatePricingConfig(config)).toThrow(/range/i);
    }
  });

  it("rejects malformed calendar lists", () => {
    const config = mutableConfig();
    (config.minutes.pattern_minutes as string[]).push("25:00");
    expect(() => validatePricingConfig(config)).toThrow(/pattern/i);
  });
});
