import type { CellStatus } from "@/lib/registry/types";

// When a minute is taken just before its buyer pays (2026-10-02, the owner's review), the
// claim offers the nearest one still free on the same day rather than only the grid. Pure.

/**
 * The free minute closest to `minuteIndex` on the same day, the later of two as close, or
 * null when none is free. A day never runs into the next: its 1440 minutes are its own.
 */
export function nearestAvailableMinute(statuses: readonly CellStatus[], minuteIndex: number): number | null {
  for (let distance = 1; distance < statuses.length; distance += 1) {
    for (const candidate of [minuteIndex + distance, minuteIndex - distance]) {
      if (candidate >= 0 && candidate < statuses.length && statuses[candidate] === "available") return candidate;
    }
  }
  return null;
}
