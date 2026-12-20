import { describe, expect, it } from "vitest";

import {
  adjacentDay,
  adjacentMonth,
  claimableYears,
  datesOfMonth,
  formatMonth,
  monthOf,
  monthsOfYear,
  selectedDateFromPath,
  weekdayIndex,
  weekdayInitial,
  WEEKDAY_INITIALS,
} from "@/lib/day/navigation";

/** The registry's today: the range runs to the end of next year from it. */
const TODAY = "2026-09-23";

describe("the day strip's weekday initials", () => {
  it("name the day of the week in UTC, Sunday first", () => {
    expect(weekdayInitial("2026-09-16")).toBe("W");
    expect(weekdayInitial("2027-12-25")).toBe("S");
    expect(weekdayInitial("2027-12-27")).toBe("M");
    expect(weekdayInitial("1950-01-01")).toBe("S");
    expect(weekdayInitial("2028-02-29")).toBe("T");
  });
});

// The date picker lays a month out in weeks, Sunday first, as the strip names them.
describe("the weekday a date falls on", () => {
  it("counts from Sunday, in UTC", () => {
    expect(weekdayIndex("2026-09-20")).toBe(0);
    expect(weekdayIndex("2026-09-23")).toBe(3);
    expect(weekdayIndex("1987-06-01")).toBe(1);
    expect(weekdayIndex("2028-02-29")).toBe(2);
    expect(WEEKDAY_INITIALS.en[weekdayIndex("2027-12-25")]).toBe(weekdayInitial("2027-12-25"));
  });
});

describe("moving by a day", () => {
  it("steps across month and year boundaries", () => {
    expect(adjacentDay("2027-02-28", 1, TODAY)).toBe("2027-03-01");
    expect(adjacentDay("2027-01-01", -1, TODAY)).toBe("2026-12-31");
  });

  it("stops at the edges of the claimable range", () => {
    expect(adjacentDay("2027-12-31", 1, TODAY)).toBeNull();
    expect(adjacentDay("1950-01-01", -1, TODAY)).toBeNull();
  });
});

describe("moving by a month", () => {
  it("steps across years", () => {
    expect(monthOf("2027-03-14")).toBe("2027-03");
    expect(adjacentMonth("2026-12", 1, TODAY)).toBe("2027-01");
    expect(adjacentMonth("2027-01", -1, TODAY)).toBe("2026-12");
  });

  it("stops at the edges of the claimable range", () => {
    expect(adjacentMonth("2027-12", 1, TODAY)).toBeNull();
    expect(adjacentMonth("1950-01", -1, TODAY)).toBeNull();
  });
});

// The month picker, raised by the owner in review. With the month arrows alone,
// January 1950 was more than nine hundred presses from today.
describe("jumping to a month and year", () => {
  it("offers every year the claimable range touches, first to last", () => {
    const years = claimableYears(TODAY);
    expect(years[0]).toBe(1950);
    expect(years.at(-1)).toBe(2027);
    expect(years).toHaveLength(78);
    expect(years.every((year, index) => index === 0 || year === years[index - 1] + 1)).toBe(true);
  });

  it("lists the twelve months of a year, in order, by their short names", () => {
    const months = monthsOfYear(1987, TODAY);
    expect(months.map(({ month }) => month)).toEqual([
      "1987-01", "1987-02", "1987-03", "1987-04", "1987-05", "1987-06",
      "1987-07", "1987-08", "1987-09", "1987-10", "1987-11", "1987-12",
    ]);
    expect(months.map(({ short }) => short)).toEqual([
      "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]);
    expect(months.every(({ claimable }) => claimable)).toBe(true);
  });

  it("marks a month outside the range as one that cannot be chosen", () => {
    expect(monthsOfYear(1949, TODAY).some(({ claimable }) => claimable)).toBe(false);
    expect(monthsOfYear(2028, TODAY).some(({ claimable }) => claimable)).toBe(false);
  });
});

describe("the days of a month", () => {
  it("lists every date of the month in order", () => {
    const february = datesOfMonth("2027-02");
    expect(february).toHaveLength(28);
    expect(february[0]).toBe("2027-02-01");
    expect(february[27]).toBe("2027-02-28");
    expect(datesOfMonth("2024-02")).toHaveLength(29);
  });

  it("names the month", () => {
    expect(formatMonth("2027-02")).toBe("February 2027");
    expect(formatMonth("1950-01")).toBe("January 1950");
  });
});

describe("the selected date", () => {
  it("comes from the day page path", () => {
    expect(selectedDateFromPath("/day/2027-03-14", TODAY)).toBe("2027-03-14");
  });

  // Changed: `/` is the home page, and the grid lives at `/day`.
  it("is null on the home page, which shows no grid", () => {
    expect(selectedDateFromPath("/", TODAY)).toBeNull();
    expect(selectedDateFromPath("/day", TODAY)).toBeNull();
  });

  it("is null for any other path, or a date that is not claimable", () => {
    expect(selectedDateFromPath("/archive", TODAY)).toBeNull();
    expect(selectedDateFromPath("/day/2028-01-01", TODAY)).toBeNull();
    expect(selectedDateFromPath("/day/2027-03-14/extra", TODAY)).toBeNull();
  });
});
