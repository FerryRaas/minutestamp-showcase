import { describe, expect, it } from "vitest";

import { NEAREST_OPEN_COUNT, nearestOpen, nearestOpenLinks } from "@/lib/day/nearest";
import type { CellStatus } from "@/lib/registry/types";

// When the minute someone asked for is taken or being claimed, the page offers the
// open minutes nearest to it in the day, rather than leaving them to hunt on the grid.

function day(taken: Readonly<Record<number, CellStatus>>): CellStatus[] {
  return Array.from({ length: 1440 }, (_, minute) => taken[minute] ?? "available");
}

describe("the nearest open minutes", () => {
  it("takes the closest on either side, and reads them in clock order", () => {
    expect(nearestOpen(day({ 581: "claimed" }), 581)).toEqual([579, 580, 582]);
  });

  it("steps over minutes that are taken or being claimed", () => {
    const statuses = day({ 580: "claimed", 581: "claimed", 582: "pending", 583: "claimed" });
    expect(nearestOpen(statuses, 581)).toEqual([578, 579, 584]);
  });

  it("looks one way only at the ends of the day", () => {
    expect(nearestOpen(day({ 0: "claimed" }), 0)).toEqual([1, 2, 3]);
    expect(nearestOpen(day({ 1439: "claimed" }), 1439)).toEqual([1436, 1437, 1438]);
  });

  it("offers what it can, and nothing at all on a full day", () => {
    const nearlyFull = Array.from({ length: 1440 }, (_, minute): CellStatus => (minute === 700 ? "available" : "claimed"));
    expect(nearestOpen(nearlyFull, 581)).toEqual([700]);
    expect(nearestOpen(Array.from({ length: 1440 }, (): CellStatus => "claimed"), 581)).toEqual([]);
    expect(nearestOpen(day({}), 581, 0)).toEqual([]);
  });

  it("never offers the minute that was asked for", () => {
    expect(nearestOpen(day({}), 581)).not.toContain(581);
    expect(NEAREST_OPEN_COUNT).toBe(3);
  });

  it("names each as a time, linking to its own page", () => {
    expect(nearestOpenLinks("2027-03-14", [579, 580, 582])).toEqual([
      { clock: "09:39", href: "/minute/2027-03-14/09:39" },
      { clock: "09:40", href: "/minute/2027-03-14/09:40" },
      { clock: "09:42", href: "/minute/2027-03-14/09:42" },
    ]);
  });
});
