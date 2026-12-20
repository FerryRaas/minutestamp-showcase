import type { CalendarDate } from "@/lib/pricing/types";

/** Today's calendar date in UTC: a fallback for showing a day when the visitor's zone is unknown. */
export function utcToday(now: Date = new Date()): CalendarDate {
  return now.toISOString().slice(0, 10);
}

/** Anywhere on Earth is UTC−12: the last place on Earth a date ends. */
const ANYWHERE_ON_EARTH_OFFSET_MS = -12 * 60 * 60 * 1000;

/**
 * The registry's today, which every price is reckoned from:
 * the date Anywhere on Earth, so a date counts as today until it has ended
 * everywhere, and no visitor's own today is ever priced as past. One clock for everyone,
 * so a minute has one price at any moment. Request handlers read the clock here and pass
 * the result into `price()`, which never reads it itself (invariant 3).
 */
export function registryToday(now: Date = new Date()): CalendarDate {
  return new Date(now.getTime() + ANYWHERE_ON_EARTH_OFFSET_MS).toISOString().slice(0, 10);
}

// Where the visitor is (settled). A minute of the registry is a date and a clock
// time with no time zone: the 09:41 on the clock where it happened. So what
// is shown as "now" and "today" follows the visitor's clock; prices are reckoned from
// `registryToday()`.

export type LocalMinute = { readonly date: CalendarDate; readonly minuteIndex: number };

/** The date and minute on the clock in `timeZone`, the browser's own when none is given. */
export function localMinute(at: Date, timeZone?: string): LocalMinute {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((candidate) => candidate.type === type)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minuteIndex: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

/** `EDT`, `UTC`, `GMT+3`: the zone's short name in English, as the site writes it. */
export function zoneLabel(at: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "short" }).formatToParts(at);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? "";
}

/**
 * Today on the clock in `timeZone`, an IANA name such as a host reports from the visitor's
 * address; UTC's today when the name is missing or unknown.
 */
export function todayIn(timeZone: string | null | undefined, now: Date = new Date()): CalendarDate {
  if (!timeZone) return utcToday(now);
  try {
    return localMinute(now, timeZone).date;
  } catch {
    return utcToday(now);
  }
}
