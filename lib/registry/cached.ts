import { cacheLife, cacheTag } from "next/cache";

import { database } from "@/db/client";
import type { CalendarDate } from "@/lib/pricing/types";
import { createDatabaseClaimsSource } from "@/lib/registry/database-source";
import { createFakeClaimsSource } from "@/lib/registry/fake-source";
import { readDay, readMonth } from "@/lib/registry/read";
import { retryingReads } from "@/lib/registry/retry";
import { claimsSourceKind, type ClaimRecord, type ClaimsSource, type HeldEntry, type MinuteOfDate, type RecentEntry } from "@/lib/registry/source";
import { dayTag, entryTag, monthTag, recentTag } from "@/lib/registry/tags";
import type { DayView, MonthDay } from "@/lib/registry/types";

// Cached reads for the API routes and, later, the pages. The data model spec: the day view
// is read by everyone on every page load, so it must not query the database per visitor.
// `use cache: remote` shares entries across server instances, which plain `use cache`
// does not do on serverless hosting. Entries are keyed by date only, never by today:
// prices are computed outside the cache, per request. The tags let M3 invalidate a date
// the moment it changes; the hours lifetime is only a backstop.

let fakeSource: ClaimsSource | undefined;

function claimsSource(): ClaimsSource {
  if (claimsSourceKind(process.env) === "fake") {
    fakeSource ??= createFakeClaimsSource();
    return fakeSource;
  }
  return retryingReads(createDatabaseClaimsSource(database()));
}

export async function getDay(date: CalendarDate): Promise<DayView> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(dayTag(date));
  return readDay(claimsSource(), date);
}

export async function getMonth(month: string): Promise<MonthDay[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(monthTag(month));
  return readMonth(claimsSource(), month);
}

export async function getEntryByRegistryNumber(registryNumber: string): Promise<HeldEntry | null> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(entryTag(registryNumber));
  return claimsSource().entryByRegistryNumber(registryNumber);
}

/**
 * The home page's Recently entered. Hours, like every other read here: every
 * route that changes a claim revalidates `recent` (`tagsForClaimOn`), so a new entry shows
 * the moment it is made, and how long ago is worked out in the browser from its stamp.
 * Cached for minutes, it was the read that woke the database for nearly every visit to the
 * home page, and on Neon's free plan the hours it is awake are what run out.
 */
export async function getRecentEntries(limit: number): Promise<readonly RecentEntry[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(recentTag());
  return claimsSource().recentEntries(limit);
}

export async function getHeldClaim(date: CalendarDate, minuteIndex: number): Promise<ClaimRecord | null> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(dayTag(date));
  return claimsSource().heldClaim(date, minuteIndex);
}

/**
 * Which of these minutes are held, in one read under every one of their days' tags. The
 * moments ask about all of theirs at once: one read each opened a connection each, up to the
 * whole pool, whenever the home page met an empty cache.
 */
export async function getHeldAmong(minutes: readonly MinuteOfDate[]): Promise<readonly MinuteOfDate[]> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag(...new Set(minutes.map((minute) => dayTag(minute.date))));
  return claimsSource().heldAmong(minutes);
}
