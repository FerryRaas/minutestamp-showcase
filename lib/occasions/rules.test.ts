import { describe, expect, it } from "vitest";

import { SEASON_DATES } from "@/lib/pricing/data/season-dates";
import { dateInYear, weekdayOf } from "@/lib/occasions/rules";
import type { DateRule } from "@/lib/occasions/types";

// The date rules of the occasions spec, against dates checked in published calendars.

const on = (rule: DateRule, year: number) => dateInYear(rule, year, SEASON_DATES);

describe("weekdays", () => {
  it("counts Sunday as 0", () => {
    expect(weekdayOf("1970-01-01")).toBe(4);
    expect(weekdayOf("2027-03-14")).toBe(0);
    expect(weekdayOf("1950-01-01")).toBe(0);
  });
});

describe("fixed dates", () => {
  it("fall on the same month and day every year", () => {
    expect(on({ kind: "fixed", month: 2, day: 14 }, 1950)).toBe("1950-02-14");
    expect(on({ kind: "fixed", month: 12, day: 31 }, 2027)).toBe("2027-12-31");
  });

  it("have no date in a year that lacks the day", () => {
    expect(on({ kind: "fixed", month: 2, day: 29 }, 2024)).toBe("2024-02-29");
    expect(on({ kind: "fixed", month: 2, day: 29 }, 2027)).toBeNull();
    expect(on({ kind: "fixed", month: 2, day: 29 }, 1900)).toBeNull();
  });
});

describe("Easter", () => {
  const western: DateRule = { kind: "easter", calendar: "gregorian", offsetDays: 0 };
  const orthodox: DateRule = { kind: "easter", calendar: "julian", offsetDays: 0 };

  it("follows the Gregorian computus", () => {
    expect(on(western, 1950)).toBe("1950-04-09");
    expect(on(western, 1981)).toBe("1981-04-19");
    expect(on(western, 2008)).toBe("2008-03-23");
    expect(on(western, 2019)).toBe("2019-04-21");
    expect(on(western, 2024)).toBe("2024-03-31");
    expect(on(western, 2025)).toBe("2025-04-20");
    expect(on(western, 2026)).toBe("2026-04-05");
    expect(on(western, 2027)).toBe("2027-03-28");
  });

  it("follows the Julian computus for the Orthodox churches, given in Gregorian dates", () => {
    expect(on(orthodox, 2011)).toBe("2011-04-24");
    expect(on(orthodox, 2021)).toBe("2021-05-02");
    expect(on(orthodox, 2023)).toBe("2023-04-16");
    expect(on(orthodox, 2024)).toBe("2024-05-05");
    expect(on(orthodox, 2025)).toBe("2025-04-20");
    expect(on(orthodox, 2026)).toBe("2026-04-12");
    expect(on(orthodox, 2027)).toBe("2027-05-02");
  });

  it("offsets Carnival and Mothering Sunday from Western Easter", () => {
    expect(on({ kind: "easter", calendar: "gregorian", offsetDays: -47 }, 2025)).toBe("2025-03-04");
    expect(on({ kind: "easter", calendar: "gregorian", offsetDays: -47 }, 2027)).toBe("2027-02-09");
    expect(on({ kind: "easter", calendar: "gregorian", offsetDays: -21 }, 2025)).toBe("2025-03-30");
    expect(on({ kind: "easter", calendar: "gregorian", offsetDays: -21 }, 2027)).toBe("2027-03-07");
  });
});

describe("weekday rules", () => {
  it("finds the nth weekday of a month", () => {
    const mothersDay: DateRule = { kind: "nth-weekday", month: 5, weekday: 0, nth: 2, offsetDays: 0 };
    const fathersDay: DateRule = { kind: "nth-weekday", month: 6, weekday: 0, nth: 3, offsetDays: 0 };
    const thanksgivingUs: DateRule = { kind: "nth-weekday", month: 11, weekday: 4, nth: 4, offsetDays: 0 };
    const thanksgivingCanada: DateRule = { kind: "nth-weekday", month: 10, weekday: 1, nth: 2, offsetDays: 0 };

    expect(on(mothersDay, 2026)).toBe("2026-05-10");
    expect(on(mothersDay, 2027)).toBe("2027-05-09");
    expect(on(fathersDay, 2027)).toBe("2027-06-20");
    expect(on(thanksgivingUs, 2026)).toBe("2026-11-26");
    expect(on(thanksgivingUs, 2027)).toBe("2027-11-25");
    expect(on(thanksgivingCanada, 2026)).toBe("2026-10-12");
    expect(on(thanksgivingCanada, 2027)).toBe("2027-10-11");
  });

  it("has no date when the month has no such weekday", () => {
    expect(on({ kind: "nth-weekday", month: 2, weekday: 1, nth: 5, offsetDays: 0 }, 2027)).toBeNull();
  });

  it("opens Oktoberfest on the Saturday after 15 September", () => {
    const opening: DateRule = { kind: "weekday-on-or-after", month: 9, day: 16, weekday: 6 };
    expect(on(opening, 2000)).toBe("2000-09-16");
    expect(on(opening, 2018)).toBe("2018-09-22");
    expect(on(opening, 2019)).toBe("2019-09-21");
    expect(on(opening, 2023)).toBe("2023-09-16");
    expect(on(opening, 2024)).toBe("2024-09-21");
    expect(on(opening, 2025)).toBe("2025-09-20");
    expect(on(opening, 2026)).toBe("2026-09-19");
  });

  it("finds the first weekday on or after a day, for Midsummer Eve", () => {
    const midsummerEve: DateRule = { kind: "weekday-on-or-after", month: 6, day: 19, weekday: 5 };
    expect(on(midsummerEve, 2026)).toBe("2026-06-19");
    expect(on(midsummerEve, 2027)).toBe("2027-06-25");
  });
});

describe("season dates", () => {
  it("come from the UTC dates pricing already uses", () => {
    expect(on({ kind: "season", month: 3 }, 1950)).toBe("1950-03-21");
    expect(on({ kind: "season", month: 6 }, 2008)).toBe("2008-06-20");
    expect(on({ kind: "season", month: 3 }, 2027)).toBe("2027-03-20");
  });

  it("have no date outside the years that list covers", () => {
    expect(on({ kind: "season", month: 3 }, 1949)).toBeNull();
    expect(on({ kind: "season", month: 12 }, 2051)).toBeNull();
  });
});
