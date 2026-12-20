import { afterEach, describe, expect, it, vi } from "vitest";

import { addDays } from "@/lib/pricing/date";
import { clockToMinuteIndex } from "@/lib/pricing/minute";
import {
  claimableRange,
  dateBandOf,
  isClaimableDate,
  minuteBandOf,
  price,
  pricedRange,
  standardMinuteQuote,
} from "@/lib/pricing/price";

/** The date every worked example in the pricing spec is evaluated on. */
const TODAY = "2026-09-12";

function at(date: string, clock: string, today: string = TODAY) {
  return price(date, clockToMinuteIndex(clock), today);
}

/** A today that puts `date` in the named band, for a date-band or minute-band test. */
function todayFor(date: string, daysUntil: number) {
  return addDays(date, -daysUntil);
}

// The owner's lower schedule, $6 / $8 / $10 / $12 and ×1.25 / ×1.5.
describe("worked examples from the pricing spec", () => {
  it("1987-06-03 · 09:41 is $12, archive, standard", () => {
    const quote = at("1987-06-03", "09:41");
    expect(quote.cents).toBe(1200);
    expect(quote.band).toBe("archive");
    expect(quote.reason).toEqual({
      minute_band: "standard",
      date_band: "standard",
      floor_applied: true,
    });
  });

  it("2026-10-03 · 14:20 is $10, imminent", () => {
    const quote = at("2026-10-03", "14:20");
    expect(quote.cents).toBe(1000);
    expect(quote.band).toBe("imminent");
  });

  it("2026-12-31 · 23:15 is $12, approaching on a marquee date", () => {
    const quote = at("2026-12-31", "23:15");
    expect(quote.cents).toBe(1200);
    expect(quote.band).toBe("approaching");
    expect(quote.reason.date_band).toBe("marquee");
  });

  // 11:11 was $120 until M7.9. It is now what every other minute of that date is: the
  // buyer did not choose it, and the date is the only scarcity they did not choose either.
  it("2027-02-14 · 11:11 is $12, like every minute of that date", () => {
    const quote = at("2027-02-14", "11:11");
    expect(quote.cents).toBe(1200);
    expect(quote.cents).toBe(at("2027-02-14", "09:41").cents);
    expect(quote.reason).toEqual({
      minute_band: "standard",
      date_band: "marquee",
      floor_applied: true,
    });
  });

  it("2027-07-15 · 09:41 is $6, catalogue", () => {
    const quote = at("2027-07-15", "09:41");
    expect(quote.cents).toBe(600);
    expect(quote.band).toBe("catalogue");
  });

  it("1999-12-31 · 00:00 is $18, archive on a marquee date", () => {
    const quote = at("1999-12-31", "00:00");
    expect(quote.cents).toBe(1800);
    expect(quote.band).toBe("archive");
    expect(quote.reason.minute_band).toBe("standard");
    expect(quote.reason.date_band).toBe("marquee");
  });
});

describe("the proximity glide", () => {
  const date = "2027-06-15"; // standard date, standard minute, so only the floor moves

  it.each([
    [181, "catalogue", 600],
    [180, "approaching", 800],
    [31, "approaching", 800],
    [30, "imminent", 1000],
    [0, "imminent", 1000],
    [-1, "archive", 1200],
  ])("d = %i sits in the %s band at %i cents", (daysUntil, band, cents) => {
    const quote = at(date, "09:41", todayFor(date, daysUntil));
    expect(quote.band).toBe(band);
    expect(quote.cents).toBe(cents);
  });

  it("is what sets every price now, since no minute costs more than the floor", () => {
    for (const daysUntil of [5000, 181, 180, 31, 30, 0, -1, -5000]) {
      const quote = at(date, "11:11", todayFor(date, daysUntil));
      expect(quote.cents).toBe(at(date, "09:41", todayFor(date, daysUntil)).cents);
    }
  });
});

describe("minute bands", () => {
  const date = "2027-06-15";
  const today = todayFor(date, 365);

  // Axis 2, removed. The clock a minute shows does not change
  // what it costs: every one of these was priced apart before, and none is now.
  it.each(["00:00", "12:00", "13:00", "00:01", "11:11", "03:30", "01:23", "09:41", "14:20"])(
    "%s costs what every minute of that day costs",
    (clock) => {
      const quote = at(date, clock, today);
      expect(quote.reason.minute_band).toBe("standard");
      expect(quote.cents).toBe(600);
    },
  );
});

describe("minuteBandOf", () => {
  it("classifies a minute on its own, for seeding the minutes table", () => {
    // With the lists empty, every minute classifies as standard — including the ones that
    // once had names. The function still reads the config, so naming them again is config.
    for (const clock of ["00:00", "13:00", "03:30", "09:41"]) {
      expect(minuteBandOf(clockToMinuteIndex(clock))).toBe("standard");
    }
  });

  it("agrees with price() for every minute of the day", () => {
    const date = "2027-06-15";
    const today = todayFor(date, 365);
    for (let minuteIndex = 0; minuteIndex < 1440; minuteIndex += 1) {
      expect(minuteBandOf(minuteIndex)).toBe(price(date, minuteIndex, today).reason.minute_band);
    }
  });

  it("refuses a minute index outside 0..1439", () => {
    expect(() => minuteBandOf(1440)).toThrow(RangeError);
    expect(() => minuteBandOf(-1)).toThrow(RangeError);
  });
});

describe("dateBandOf", () => {
  it("classifies a date on its own, for the day and month views", () => {
    expect(dateBandOf("2027-02-14")).toBe("marquee");
    expect(dateBandOf("2027-03-20")).toBe("notable");
    expect(dateBandOf("2008-06-20")).toBe("notable");
    expect(dateBandOf("2027-03-13")).toBe("standard");
    expect(dateBandOf("2027-06-15")).toBe("standard");
  });

  it("agrees with price() across a whole year", () => {
    for (let offset = 0; offset < 365; offset += 1) {
      const date = addDays("2027-01-01", offset);
      expect(dateBandOf(date)).toBe(price(date, 581, "2026-09-12").reason.date_band);
    }
  });

  it("refuses a date outside the priced range or malformed", () => {
    expect(() => dateBandOf("2051-01-01")).toThrow(RangeError);
    expect(() => dateBandOf("1949-12-31")).toThrow(RangeError);
    expect(() => dateBandOf("2027-02-30")).toThrow(RangeError);
  });

  it("names the band of a date that has not opened yet", () => {
    expect(dateBandOf("2029-12-25")).toBe("marquee");
  });
});

describe("standardMinuteQuote", () => {
  it("quotes a standard minute of the date, for views that show one price per day", () => {
    for (const [date, today] of [["2027-03-14", "2026-09-13"], ["2027-02-14", "2026-09-13"], ["1987-06-03", "2026-09-13"]]) {
      const quote = standardMinuteQuote(date!, today!);
      expect(quote.reason.minute_band).toBe("standard");
      expect(quote).toEqual(at(date!, "09:41", today!));
    }
  });
});

// Settled by the owner: the range runs to 31 December of next year, so another year
// opens each 1 January, on the registry's today. It never runs past the last year the
// calendar lists are generated for.
describe("isClaimableDate", () => {
  it("is true only for real dates from 1950 to the end of next year", () => {
    expect(isClaimableDate("1950-01-01", TODAY)).toBe(true);
    expect(isClaimableDate("2027-12-31", TODAY)).toBe(true);
    expect(isClaimableDate("1949-12-31", TODAY)).toBe(false);
    expect(isClaimableDate("2028-01-01", TODAY)).toBe(false);
    expect(isClaimableDate("2027-02-30", TODAY)).toBe(false);
    expect(isClaimableDate("tomorrow", TODAY)).toBe(false);
  });

  it("opens another year each 1 January", () => {
    expect(isClaimableDate("2028-01-01", "2026-12-31")).toBe(false);
    expect(isClaimableDate("2028-01-01", "2027-01-01")).toBe(true);
    expect(isClaimableDate("2028-12-31", "2027-01-01")).toBe(true);
    expect(isClaimableDate("2029-01-01", "2027-12-31")).toBe(false);
  });

  it("never opens a year the calendar lists do not reach", () => {
    expect(isClaimableDate("2050-12-31", "2049-01-01")).toBe(true);
    expect(isClaimableDate("2050-12-31", "2063-06-01")).toBe(true);
    expect(isClaimableDate("2051-01-01", "2063-06-01")).toBe(false);
  });

  it("refuses everything when today is not a date, rather than guessing one", () => {
    expect(isClaimableDate("2027-03-14", "soon")).toBe(false);
  });
});

describe("the ranges", () => {
  it("opens what today allows, and prices every date it will ever open", () => {
    expect(claimableRange(TODAY)).toEqual({ start: "1950-01-01", end: "2027-12-31" });
    expect(claimableRange("2027-01-01")).toEqual({ start: "1950-01-01", end: "2028-12-31" });
    expect(claimableRange("2063-06-01")).toEqual({ start: "1950-01-01", end: "2050-12-31" });
    expect(pricedRange()).toEqual({ start: "1950-01-01", end: "2050-12-31" });
  });
});

describe("minute band counts per day", () => {
  it("matches the counts published in the pricing spec", () => {
    const date = "2027-06-15";
    const today = todayFor(date, 365);
    const counts: Record<string, number> = {};

    for (let minuteIndex = 0; minuteIndex < 1440; minuteIndex += 1) {
      const { minute_band } = price(date, minuteIndex, today).reason;
      counts[minute_band] = (counts[minute_band] ?? 0) + 1;
    }

    // One band, every minute of the day.
    expect(counts).toEqual({ standard: 1440 });
  });
});

describe("date bands", () => {
  const clock = "09:41";

  function bandOf(date: string) {
    return at(date, clock, todayFor(date, 365)).reason.date_band;
  }

  it("puts the six marquee month-days above notable, in every year", () => {
    for (const date of ["2027-01-01", "2027-02-14", "2027-07-04", "2027-10-31", "2027-12-25", "2027-12-31"]) {
      expect(bandOf(date)).toBe("marquee");
    }
    expect(bandOf("1951-12-25")).toBe("marquee");
    expect(bandOf("1987-07-04")).toBe("marquee");
  });

  // They were until the owner lowered the schedule. One day in nine was dearer for a
  // coincidence of the calendar, and a child born on the 1st paid more for it.
  it("no longer treats month firsts, month lasts and 13ths as notable", () => {
    for (const date of ["2027-03-01", "2027-03-31", "2027-03-13", "2027-02-28", "2024-02-29"]) {
      expect(bandOf(date)).toBe("standard");
    }
  });

  it("treats the actual UTC day of each equinox and solstice as notable", () => {
    expect(bandOf("2008-06-20")).toBe("notable");
    expect(bandOf("2008-06-21")).toBe("standard");
    expect(bandOf("1997-09-22")).toBe("notable");
    expect(bandOf("1997-09-23")).toBe("standard");
    expect(bandOf("2026-09-23")).toBe("notable");
  });

  it("leaves every other date standard", () => {
    for (const date of ["1987-06-03", "2026-10-03", "2027-07-15", "2027-06-15"]) {
      expect(bandOf(date)).toBe("standard");
    }
  });
});

describe("rounding", () => {
  const date = "2027-03-20"; // the March equinox, notable, x1.25

  it.each([
    [181, 800], // max(6, 6) x 1.25 = 7.5, rounds to 8
    [180, 1000], // max(6, 8) x 1.25 = 10
    [30, 1300], // max(6, 10) x 1.25 = 12.5, rounds to 13
    [-1, 1500], // max(6, 12) x 1.25 = 15
  ])("rounds to the nearest dollar at d = %i", (daysUntil, cents) => {
    expect(at(date, "09:41", todayFor(date, daysUntil)).cents).toBe(cents);
  });

  it("never returns a fractional cent", () => {
    for (const daysUntil of [400, 100, 10, -10]) {
      for (const clock of ["09:41", "13:00", "11:11", "00:00"]) {
        const quote = at("2027-02-14", clock, todayFor("2027-02-14", daysUntil));
        expect(Number.isInteger(quote.cents)).toBe(true);
        expect(quote.cents % 100).toBe(0);
      }
    }
  });
});

describe("next step", () => {
  it("names the next price and the day it lands on", () => {
    expect(at("2027-07-15", "09:41").next_step).toEqual({
      cents: 800,
      band: "approaching",
      effective_from: "2027-01-16",
    });
    expect(at("2026-12-31", "23:15").next_step).toEqual({
      cents: 1500, // max(6, 10) x 1.5
      band: "imminent",
      effective_from: "2026-12-01",
    });
    expect(at("2026-10-03", "14:20").next_step).toEqual({
      cents: 1200,
      band: "archive",
      effective_from: "2026-10-04",
    });
  });

  it("is null once no further increase can happen", () => {
    // Only a date already past. Nothing about a minute puts it above the floor any more,
    // so every minute of a date still to come has a step ahead of it.
    for (const clock of ["09:41", "13:00", "11:11", "00:00"]) {
      expect(at("1987-06-03", clock).next_step, clock).toBeNull();
      expect(at("2027-07-15", clock).next_step, clock).not.toBeNull();
    }
  });

  it("quotes exactly what the price becomes on that day", () => {
    for (const [date, clock] of [["2027-07-15", "09:41"], ["2026-12-31", "23:15"], ["2026-10-03", "14:20"]]) {
      const step = at(date!, clock!).next_step;
      expect(step).not.toBeNull();
      expect(at(date!, clock!, step!.effective_from).cents).toBe(step!.cents);
      expect(at(date!, clock!, addDays(step!.effective_from, -1)).cents).toBeLessThan(step!.cents);
    }
  });
});

describe("input validation", () => {
  it("refuses dates outside the priced range", () => {
    expect(() => at("2051-01-01", "09:41")).toThrow(RangeError);
    expect(() => at("1949-12-31", "09:41")).toThrow(RangeError);
  });

  it("accepts the exact edges of the priced range", () => {
    expect(() => at("1950-01-01", "09:41")).not.toThrow();
    expect(() => at("2050-12-31", "09:41")).not.toThrow();
  });

  // Whether a date is open is a separate question (isClaimableDate). A date that opens
  // later already has a price, the catalogue floor, which is what makes its opening a
  // step that cannot fall.
  it("prices a date before it opens, at the catalogue floor", () => {
    expect(at("2029-06-15", "09:41").cents).toBe(600);
  });

  it("refuses malformed dates", () => {
    expect(() => price("2027-02-30", 581, TODAY)).toThrow(RangeError);
    expect(() => price("2027-1-1", 581, TODAY)).toThrow(RangeError);
    expect(() => price("yesterday", 581, TODAY)).toThrow(RangeError);
    expect(() => price("2027-03-14", 581, "2026-9-12")).toThrow(RangeError);
  });

  it("refuses minute indexes outside 0..1439", () => {
    expect(() => price("2027-03-14", -1, TODAY)).toThrow(RangeError);
    expect(() => price("2027-03-14", 1440, TODAY)).toThrow(RangeError);
    expect(() => price("2027-03-14", 12.5, TODAY)).toThrow(RangeError);
    expect(() => price("2027-03-14", Number.NaN, TODAY)).toThrow(RangeError);
  });

  it("allows a today outside the claimable range, since today keeps moving", () => {
    expect(() => price("2027-03-14", 581, "2031-05-05")).not.toThrow();
    expect(() => price("2027-03-14", 581, "1900-01-01")).not.toThrow();
  });
});

describe("purity", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ignores the system clock entirely", () => {
    const before = at("2027-03-14", "09:41");

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2099-12-31T23:59:59Z"));
    const during = at("2027-03-14", "09:41");
    vi.setSystemTime(new Date("1900-01-01T00:00:00Z"));
    const alsoDuring = at("2027-03-14", "09:41");

    expect(during).toEqual(before);
    expect(alsoDuring).toEqual(before);
  });

  it("returns the same answer for the same arguments", () => {
    expect(at("2027-02-14", "11:11")).toEqual(at("2027-02-14", "11:11"));
  });
});
