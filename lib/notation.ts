import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

/** `2027-03-14 · 09:41 · #582`. The one way an entry is written, everywhere. */
export function formatNotation(date: CalendarDate, minuteIndex: number): string {
  return `${date} · ${minuteIndexToClock(minuteIndex)} · #${minuteIndex + 1}`;
}

/** The canonical entry page, `/minute/2027-03-14/09:41`. */
export function entryPath(date: CalendarDate, minuteIndex: number): string {
  return `/minute/${date}/${minuteIndexToClock(minuteIndex)}`;
}

/** Where a minute is claimed, `/claim/2027-03-14/09:41`. */
export function claimPath(date: CalendarDate, minuteIndex: number): string {
  return `/claim/${date}/${minuteIndexToClock(minuteIndex)}`;
}
