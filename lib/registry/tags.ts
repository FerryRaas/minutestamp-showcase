import type { CalendarDate } from "@/lib/pricing/types";

export function dayTag(date: CalendarDate): string {
  return `day:${date}`;
}

/**
 * A certificate's lookup. M3 must revalidate it when the entry goes active, and whenever
 * moderation decides on its name, since the certificate draws the approved name.
 */
export function entryTag(registryNumber: string): string {
  return `entry:${registryNumber}`;
}

export function monthTag(month: string): string {
  return `month:${month}`;
}

/** The home page's Recently entered, which any claim going active changes. */
export function recentTag(): string {
  return "recent";
}

/**
 * Every cached read a claim on this date can change. M3 must revalidate these when a
 * claim is created, goes active, or expires, since cached reads otherwise live for hours.
 */
export function tagsForClaimOn(date: CalendarDate): string[] {
  return [dayTag(date), monthTag(date.slice(0, 7)), recentTag()];
}
