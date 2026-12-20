import { daysBetween } from "@/lib/pricing/date";
import type { CalendarDate } from "@/lib/pricing/types";

/**
 * Claimed minutes needed for each heat level of the month strip: at least one, then 1%,
 * 5% and 15% of the day's 1440. Absolute, so a colour means the same in every month
 * (settled).
 */
export const HEAT_THRESHOLDS = [1, 15, 72, 216] as const;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

/**
 * How full a day looks in the month strip. Past dates are never marked: the Archive
 * shows no count, and heat is a count by another name (settled).
 */
export function heatLevel({
  date,
  today,
  claimedCount,
}: {
  date: CalendarDate;
  today: CalendarDate;
  claimedCount: number;
}): HeatLevel {
  if (daysBetween(today, date) < 0) return 0;
  return HEAT_THRESHOLDS.filter((threshold) => claimedCount >= threshold).length as HeatLevel;
}
