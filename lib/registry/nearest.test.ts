import { describe, expect, it } from "vitest";

import { nearestAvailableMinute } from "@/lib/registry/nearest";
import type { CellStatus } from "@/lib/registry/types";

// 2026-10-02, the owner's review: a minute taken just before its buyer pays offers the
// nearest one still free on the same day.

const day = (taken: Readonly<Record<number, CellStatus>>): CellStatus[] =>
  Array.from({ length: 1440 }, (_, index) => taken[index] ?? "available");

describe("the nearest available minute", () => {
  it("is the closest free minute on the same day, the later one when two are as close", () => {
    expect(nearestAvailableMinute(day({ 581: "claimed" }), 581)).toBe(582);
    expect(nearestAvailableMinute(day({ 581: "pending", 582: "claimed" }), 581)).toBe(580);
    expect(nearestAvailableMinute(day({ 580: "claimed", 581: "claimed", 582: "pending", 583: "claimed" }), 581)).toBe(579);
  });

  it("stays inside the day, and is null when every other minute is taken", () => {
    expect(nearestAvailableMinute(day({ 0: "claimed" }), 0)).toBe(1);
    expect(nearestAvailableMinute(day({ 1439: "claimed", 1438: "claimed" }), 1439)).toBe(1437);
    expect(nearestAvailableMinute(Array.from({ length: 1440 }, (): CellStatus => "claimed"), 700)).toBeNull();
  });
});
