import { describe, expect, it } from "vitest";

import {
  parseClockParam,
  parseDateParam,
  parseMinuteIndexParam,
  parseMonthParam,
} from "@/lib/registry/params";

/** The registry's today: the range runs to the end of next year from it. */
const TODAY = "2026-09-23";

describe("clock parameter of the entry page", () => {
  it("accepts the canonical 24-hour HH:MM only", () => {
    expect(parseClockParam("09:41")).toBe(581);
    expect(parseClockParam("00:00")).toBe(0);
    expect(parseClockParam("23:59")).toBe(1439);
  });

  it("accepts the colon percent-encoded, as some apps send it", () => {
    expect(parseClockParam("09%3A41")).toBe(581);
    expect(parseClockParam("09%3a41")).toBe(581);
  });

  it("refuses every other spelling", () => {
    for (const raw of ["9:41", "0941", "09.41", "24:00", "09:60", "#582", "581", "", "%E0%A4%A"]) {
      expect(parseClockParam(raw), raw).toBeNull();
    }
  });
});

describe("date parameter", () => {
  it("accepts a claimable date", () => {
    expect(parseDateParam("2027-03-14", TODAY)).toEqual({ ok: true, value: "2027-03-14" });
    expect(parseDateParam("1950-01-01", TODAY)).toEqual({ ok: true, value: "1950-01-01" });
  });

  it("answers 400 to anything that is not a date", () => {
    for (const raw of ["2027-02-30", "2027-3-14", "banana", ""]) {
      expect(parseDateParam(raw, TODAY)).toMatchObject({ ok: false, status: 400 });
    }
  });

  it("answers 404 to a real date outside the claimable range", () => {
    expect(parseDateParam("2028-01-01", TODAY)).toMatchObject({ ok: false, status: 404 });
    expect(parseDateParam("1949-12-31", TODAY)).toMatchObject({ ok: false, status: 404 });
  });
});

describe("month parameter", () => {
  it("accepts a month that overlaps the claimable range", () => {
    expect(parseMonthParam("2027-03", TODAY)).toEqual({ ok: true, value: "2027-03" });
    expect(parseMonthParam("1950-01", TODAY)).toEqual({ ok: true, value: "1950-01" });
    expect(parseMonthParam("2027-12", TODAY)).toEqual({ ok: true, value: "2027-12" });
  });

  it("answers 400 to anything that is not YYYY-MM", () => {
    for (const raw of ["2027-13", "2027-00", "2027-3", "2027-03-01", ""]) {
      expect(parseMonthParam(raw, TODAY)).toMatchObject({ ok: false, status: 400 });
    }
  });

  it("answers 404 to a month entirely outside the claimable range", () => {
    expect(parseMonthParam("2028-01", TODAY)).toMatchObject({ ok: false, status: 404 });
    expect(parseMonthParam("1949-12", TODAY)).toMatchObject({ ok: false, status: 404 });
  });
});

describe("minute index parameter", () => {
  it("accepts the canonical integers 0 to 1439", () => {
    expect(parseMinuteIndexParam("0")).toEqual({ ok: true, value: 0 });
    expect(parseMinuteIndexParam("581")).toEqual({ ok: true, value: 581 });
    expect(parseMinuteIndexParam("1439")).toEqual({ ok: true, value: 1439 });
  });

  it("answers 400 to anything else, including a clock time or a padded number", () => {
    for (const raw of ["1440", "-1", "09:41", "5.5", "0581", "", "abc"]) {
      expect(parseMinuteIndexParam(raw)).toMatchObject({ ok: false, status: 400 });
    }
  });
});
