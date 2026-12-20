import { formatLongDate } from "@/lib/day/header";
import { fill, plural } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import type { SiteLanguage } from "@/lib/i18n/languages";

// The home page's strip of recent entries:
// the latest entries and how long ago
// each was stamped, with the name where its registrant chose to show it and a person approved
// it, and the minute alone otherwise. Never a count (invariant 6).

/** How many entries the strip carries. */
export const STRIP_COUNT = 24;

/**
 * The strip does not appear until the registry holds this many entries, so that a first few
 * do not read as an empty room (the owner: after the first tens of entries). Configuration.
 */
export const STRIP_MINIMUM = 10;

const MINUTE = 60_000;

/** `Just now`, `44 minutes ago`, `Yesterday`, `7 days ago`, and after a month the date. */
export function timeAgo(iso: string, nowMs: number, language: SiteLanguage = "en"): string {
  const words = HOME[language].recent;
  const minutes = Math.floor((nowMs - Date.parse(iso)) / MINUTE);
  if (minutes < 1) return words.justNow;
  if (minutes < 60) return plural(language, minutes, words.minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(language, hours, words.hours);
  const days = Math.floor(hours / 24);
  if (days === 1) return words.yesterday;
  if (days < 30) return plural(language, days, words.days);
  return fill(words.on, { date: formatLongDate(iso.slice(0, 10), language) });
}

/** `18 September 2026, 21:07 UTC`: the stamp in full, shown until the page knows the time. */
export function stampedOn(iso: string, language: SiteLanguage = "en"): string {
  return fill(HOME[language].recent.stamped, { date: formatLongDate(iso.slice(0, 10), language), time: iso.slice(11, 16) });
}
