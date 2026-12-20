import { describe, expect, it } from "vitest";

import {
  addDays,
  daysBetween,
  fromDayNumber,
  isValidCalendarDate,
  lastDayOfMonth,
  toDayNumber,
} from "@/lib/pricing/date";
import { clockToMinuteIndex, isValidMinuteIndex, minuteIndexToClock } from "@/lib/pricing/minute";

describe("calendar dates", () => {
  it("counts days from the UTC epoch", () => {
    expect(toDayNumber("1970-01-01")).toBe(0);
    expect(toDayNumber("1970-01-02")).toBe(1);
    expect(toDayNumber("1969-12-31")).toBe(-1);
  });

  it("reproduces the d values of the worked examples in the pricing spec", () => {
    expect(daysBetween("2026-09-12", "2026-10-03")).toBe(21);
    expect(daysBetween("2026-09-12", "2026-12-31")).toBe(110);
    expect(daysBetween("2026-09-12", "2027-02-14")).toBe(155);
    expect(daysBetween("2026-09-12", "2027-07-15")).toBe(306);
    expect(daysBetween("2026-09-12", "1987-06-03")).toBeLessThan(0);
  });

  it("adds days across month, year and leap-day boundaries", () => {
    expect(addDays("2027-07-15", -180)).toBe("2027-01-16");
    expect(addDays("2026-12-31", -30)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2023-02-28", 1)).toBe("2023-03-01");
  });

  it("round-trips through day numbers", () => {
    for (const date of ["1950-01-01", "2000-02-29", "2026-09-12", "2027-12-31"]) {
      expect(fromDayNumber(toDayNumber(date))).toBe(date);
    }
  });

  it("knows the length of a month", () => {
    expect(lastDayOfMonth(2024, 2)).toBe(29);
    expect(lastDayOfMonth(2023, 2)).toBe(28);
    expect(lastDayOfMonth(1900, 2)).toBe(28);
    expect(lastDayOfMonth(2000, 2)).toBe(29);
    expect(lastDayOfMonth(2027, 4)).toBe(30);
    expect(lastDayOfMonth(2027, 12)).toBe(31);
  });

  it("rejects anything that is not a YYYY-MM-DD calendar date", () => {
    expect(isValidCalendarDate("2027-03-14")).toBe(true);
    expect(isValidCalendarDate("2027-02-30")).toBe(false);
    expect(isValidCalendarDate("2027-13-01")).toBe(false);
    expect(isValidCalendarDate("2027-00-10")).toBe(false);
    expect(isValidCalendarDate("2027-1-1")).toBe(false);
    expect(isValidCalendarDate("20270101")).toBe(false);
    expect(isValidCalendarDate("2027-03-14T00:00:00Z")).toBe(false);
    expect(isValidCalendarDate("")).toBe(false);
  });
});

describe("minute index", () => {
  it("maps the index to 24-hour clock time", () => {
    expect(minuteIndexToClock(0)).toBe("00:00");
    expect(minuteIndexToClock(581)).toBe("09:41");
    expect(minuteIndexToClock(720)).toBe("12:00");
    expect(minuteIndexToClock(1439)).toBe("23:59");
  });

  it("maps clock time back to the index", () => {
    expect(clockToMinuteIndex("00:00")).toBe(0);
    expect(clockToMinuteIndex("09:41")).toBe(581);
    expect(clockToMinuteIndex("23:59")).toBe(1439);
  });

  it("rejects invalid clock times and indexes", () => {
    expect(() => clockToMinuteIndex("24:00")).toThrow(RangeError);
    expect(() => clockToMinuteIndex("09:60")).toThrow(RangeError);
    expect(() => clockToMinuteIndex("9:41")).toThrow(RangeError);
    expect(isValidMinuteIndex(0)).toBe(true);
    expect(isValidMinuteIndex(1439)).toBe(true);
    expect(isValidMinuteIndex(1440)).toBe(false);
    expect(isValidMinuteIndex(-1)).toBe(false);
    expect(isValidMinuteIndex(12.5)).toBe(false);
    expect(isValidMinuteIndex(Number.NaN)).toBe(false);
  });
});
