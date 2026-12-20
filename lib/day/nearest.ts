import { entryPath } from "@/lib/notation";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";
import type { CellStatus } from "@/lib/registry/types";

// When a minute is taken or being claimed, the open minutes nearest to it.
// Pure, and day-scoped like everything else about a day: it never looks past the
// date's own 1440 minutes.

export const NEAREST_OPEN_COUNT = 3;

/**
 * The open minutes closest in time to `minuteIndex`, at most `count`, in clock order. At an
 * equal distance the earlier minute is taken first.
 */
export function nearestOpen(statuses: readonly CellStatus[], minuteIndex: number, count = NEAREST_OPEN_COUNT): number[] {
  const found: number[] = [];
  const isOpen = (minute: number) => minute >= 0 && minute < MINUTES_PER_DAY && statuses[minute] === "available";

  for (let step = 1; step < MINUTES_PER_DAY && found.length < count; step += 1) {
    for (const minute of [minuteIndex - step, minuteIndex + step]) {
      if (found.length < count && isOpen(minute)) found.push(minute);
    }
  }
  return found.sort((a, b) => a - b);
}

export type NearestOpenLink = { readonly clock: string; readonly href: string };

export function nearestOpenLinks(date: CalendarDate, minutes: readonly number[]): NearestOpenLink[] {
  return minutes.map((minute) => ({ clock: minuteIndexToClock(minute), href: entryPath(date, minute) }));
}
