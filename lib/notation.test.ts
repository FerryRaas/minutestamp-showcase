import { describe, expect, it } from "vitest";

import { entryPath, formatNotation } from "@/lib/notation";

describe("the notation", () => {
  it("writes date · clock time · ordinal, exactly as the project rules do", () => {
    expect(formatNotation("2027-03-14", 581)).toBe("2027-03-14 · 09:41 · #582");
    expect(formatNotation("1950-01-01", 0)).toBe("1950-01-01 · 00:00 · #1");
    expect(formatNotation("2027-12-31", 1439)).toBe("2027-12-31 · 23:59 · #1440");
  });

  it("refuses an invalid minute index", () => {
    expect(() => formatNotation("2027-03-14", 1440)).toThrow(RangeError);
  });
});

describe("the entry page path", () => {
  it("is /minute/[date]/[HH:MM]", () => {
    expect(entryPath("2027-03-14", 581)).toBe("/minute/2027-03-14/09:41");
    expect(entryPath("1987-06-03", 0)).toBe("/minute/1987-06-03/00:00");
  });
});
