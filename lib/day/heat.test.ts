import { describe, expect, it } from "vitest";

import { HEAT_THRESHOLDS, heatLevel } from "@/lib/day/heat";

const TODAY = "2026-09-14";

describe("the month strip heat", () => {
  it("steps at fixed shares of the day's 1440 minutes, the same in every month", () => {
    expect(HEAT_THRESHOLDS).toEqual([1, 15, 72, 216]);
    const level = (claimedCount: number) => heatLevel({ date: "2027-03-14", today: TODAY, claimedCount });

    expect(level(0)).toBe(0);
    expect(level(1)).toBe(1);
    expect(level(14)).toBe(1);
    expect(level(15)).toBe(2);
    expect(level(71)).toBe(2);
    expect(level(72)).toBe(3);
    expect(level(215)).toBe(3);
    expect(level(216)).toBe(4);
    expect(level(1440)).toBe(4);
  });

  it("counts today as a date still to come", () => {
    expect(heatLevel({ date: TODAY, today: TODAY, claimedCount: 100 })).toBe(3);
  });

  it("never marks a past date, however full (settled in M1.5)", () => {
    expect(heatLevel({ date: "2026-09-13", today: TODAY, claimedCount: 1440 })).toBe(0);
    expect(heatLevel({ date: "1987-06-03", today: TODAY, claimedCount: 300 })).toBe(0);
  });
});
