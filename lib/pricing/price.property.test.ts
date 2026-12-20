import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { fromDayNumber, toDayNumber } from "@/lib/pricing/date";
import { clockToMinuteIndex } from "@/lib/pricing/minute";
import { isClaimableDate, price, pricedRange } from "@/lib/pricing/price";

// Invariant 2 in the project rules and "the property that makes this defensible" in
// the pricing spec: the price of a given minute never falls. The build plan asks for this
// to be checked by walking `today` day by day from 1950 to 2030.
const FIRST_TODAY = toDayNumber("1950-01-01");
const LAST_TODAY = toDayNumber("2030-12-31");

// Every date the resolver prices, open yet or not: a date that opens next January
// already has a price today, and it must not fall on the day it opens either.
const FIRST_CLAIMABLE = toDayNumber(pricedRange().start);
const LAST_CLAIMABLE = toDayNumber(pricedRange().end);

/**
 * Walks every day from 1950 to 2030 and fails on the first day the price is lower
 * than it was the day before.
 */
function assertNeverFalls(date: string, minuteIndex: number): void {
  let previous = 0;
  let previousToday = "";
  for (let day = FIRST_TODAY; day <= LAST_TODAY; day += 1) {
    const today = fromDayNumber(day);
    const { cents } = price(date, minuteIndex, today);
    if (cents < previous) {
      throw new Error(
        `price fell for ${date} minute ${minuteIndex}: ${previous} on ${previousToday} -> ${cents} on ${today}`,
      );
    }
    previous = cents;
    previousToday = today;
  }
}

describe("the price of a given minute never falls", () => {
  const dates = {
    standard: "2027-06-15",
    notable: "2027-03-13",
    marquee: "2027-12-25",
  };
  const minutes = {
    standard: "09:41",
    hour_mark: "13:00",
    pattern: "11:11",
    signature: "00:00",
  };

  const combinations = Object.entries(dates).flatMap(([dateBand, date]) =>
    Object.entries(minutes).map(([minuteBand, clock]) => ({ dateBand, date, minuteBand, clock })),
  );

  it.each(combinations)("holds for a $minuteBand minute on a $dateBand date", ({ date, clock }) => {
    expect(() => assertNeverFalls(date, clockToMinuteIndex(clock))).not.toThrow();
  });

  it("holds at the edges of the claimable range", () => {
    for (const date of ["1950-01-01", "1950-01-02", "2027-12-30", "2027-12-31", "2028-01-01", "2050-12-31"]) {
      expect(() => assertNeverFalls(date, clockToMinuteIndex("09:41"))).not.toThrow();
    }
  });

  it("holds for any date and any minute, walking today day by day", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE, max: LAST_CLAIMABLE }),
        fc.integer({ min: 0, max: 1439 }),
        (day, minuteIndex) => {
          assertNeverFalls(fromDayNumber(day), minuteIndex);
        },
      ),
      { numRuns: 25 },
    );
  }, 60_000);

  it("holds for any two days in any order, over a much larger sample", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE, max: LAST_CLAIMABLE }),
        fc.integer({ min: 0, max: 1439 }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY }),
        (day, minuteIndex, todayA, todayB) => {
          const earlier = fromDayNumber(Math.min(todayA, todayB));
          const later = fromDayNumber(Math.max(todayA, todayB));
          const date = fromDayNumber(day);
          expect(price(date, minuteIndex, later).cents).toBeGreaterThanOrEqual(
            price(date, minuteIndex, earlier).cents,
          );
        },
      ),
      { numRuns: 2_000 },
    );
  });
});

// The range grows a year each January. What it may never do is shrink: an entry
// page, a shared link or a held minute that is open one day must be open the next.
describe("a date once open stays open", () => {
  const LAST_TODAY_TRIED = toDayNumber("2060-12-31");

  it("holds for any date and any two days in either order", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE - 400, max: LAST_CLAIMABLE + 400 }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY_TRIED }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY_TRIED }),
        (day, todayA, todayB) => {
          const date = fromDayNumber(day);
          const earlier = fromDayNumber(Math.min(todayA, todayB));
          const later = fromDayNumber(Math.max(todayA, todayB));
          if (isClaimableDate(date, earlier)) expect(isClaimableDate(date, later)).toBe(true);
        },
      ),
      { numRuns: 5_000 },
    );
  });

  it("is always priced", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE - 400, max: LAST_CLAIMABLE + 400 }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY_TRIED }),
        (day, todayDay) => {
          const date = fromDayNumber(day);
          const today = fromDayNumber(todayDay);
          if (isClaimableDate(date, today)) expect(() => price(date, 581, today)).not.toThrow();
        },
      ),
      { numRuns: 5_000 },
    );
  });
});

describe("the quote describes its own future", () => {
  it("promises a next step that is higher, and that actually lands", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE, max: LAST_CLAIMABLE }),
        fc.integer({ min: 0, max: 1439 }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY }),
        (day, minuteIndex, todayDay) => {
          const date = fromDayNumber(day);
          const today = fromDayNumber(todayDay);
          const quote = price(date, minuteIndex, today);
          if (quote.next_step === null) return;

          expect(quote.next_step.cents).toBeGreaterThan(quote.cents);
          expect(quote.next_step.effective_from > today).toBe(true);
          expect(price(date, minuteIndex, quote.next_step.effective_from).cents).toBe(
            quote.next_step.cents,
          );
        },
      ),
      { numRuns: 2_000 },
    );
  });

  it("stops promising anything once the price can no longer move", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: FIRST_CLAIMABLE, max: LAST_CLAIMABLE }),
        fc.integer({ min: 0, max: 1439 }),
        fc.integer({ min: FIRST_TODAY, max: LAST_TODAY }),
        (day, minuteIndex, todayDay) => {
          const date = fromDayNumber(day);
          const quote = price(date, minuteIndex, fromDayNumber(todayDay));
          if (quote.next_step !== null) return;

          // Nothing after today may ever cost more than today does.
          expect(price(date, minuteIndex, fromDayNumber(LAST_TODAY)).cents).toBe(quote.cents);
        },
      ),
      { numRuns: 500 },
    );
  });
});
