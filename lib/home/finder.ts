import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { firstEntryHook, priceReasonParts, statusLabel } from "@/lib/minute/copy";
import { entryPath, formatNotation } from "@/lib/notation";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { claimableRange, isClaimableDate, price } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import type { CellStatus } from "@/lib/registry/types";

// The home page's finder: a date and a typed
// 24-hour time, and the chosen minute's popover. It took over the Archive page's form, so
// the Archive's rules for past dates hold here too. Pure, shared by the page, the form and
// the proxy that redirects the Archive's old address.

/** What a date outside the range is told: the range open on `today`. */
export function finderDateMessage(today: CalendarDate, language: SiteLanguage = "en"): string {
  const { start, end } = claimableRange(today);
  return fill(HOME[language].finder.dateError, { start: formatLongDate(start, language), end: formatLongDate(end, language) });
}

export const FINDER_MESSAGES = {
  time: HOME.en.finder.timeError,
  hour: HOME.en.finder.hourError,
} as const;

/** `14:20`, `14.20`, `14,20`, `1420`, `9:41`: hours and minutes, any separator or none. */
const TIME = /^(\d{1,2})[:.,]?(\d{2})$/;
/** With the exact minute unknown, the hour alone, `14`, or its hour mark, `14:00`. */
const HOUR = /^(\d{1,2})(?::00)?$/;

/** A typed time as a minute index, or null. With `hourOnly`, the hour's `HH:00`. */
export function parseFinderTime(text: string, hourOnly = false): number | null {
  const trimmed = text.trim();
  if (hourOnly) {
    const match = HOUR.exec(trimmed);
    const hour = Number(match?.[1]);
    return match !== null && hour < 24 ? hour * 60 : null;
  }
  const match = TIME.exec(trimmed);
  if (match === null) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

export type FinderChoice =
  | { readonly ok: true; readonly date: CalendarDate; readonly minuteIndex: number }
  | { readonly ok: false; readonly field: "date" | "time"; readonly message: string };

export function parseFinderChoice(
  { date, time, hourOnly }: { date: string; time: string; hourOnly: boolean },
  today: CalendarDate,
  language: SiteLanguage = "en",
): FinderChoice {
  if (!isClaimableDate(date, today)) return { ok: false, field: "date", message: finderDateMessage(today, language) };
  const minuteIndex = parseFinderTime(time, hourOnly);
  const words = HOME[language].finder;
  if (minuteIndex === null) return { ok: false, field: "time", message: hourOnly ? words.hourError : words.timeError };
  return { ok: true, date, minuteIndex };
}

/**
 * Where `/archive` sends a request: a date and a time to that minute's entry
 * page, a date alone to its grid, anything else home. Old links keep landing, and the
 * finder submits here when scripts are off.
 */
export function archiveRedirect(params: URLSearchParams, today: CalendarDate): string {
  const date = params.get("date") ?? "";
  if (!isClaimableDate(date, today)) return "/";
  const choice = parseFinderChoice({ date, time: params.get("time") ?? "", hourOnly: params.get("unknown") === "on" }, today);
  return choice.ok ? entryPath(choice.date, choice.minuteIndex) : `/day/${date}`;
}

export type FinderMinuteCopy = {
  readonly notation: string;
  readonly status: CellStatus;
  readonly statusLabel: string;
  /** An available minute's price and reason; a past date's names no step. */
  readonly price: { readonly amount: string; readonly reason: string } | null;
  /** `You would hold entry #1 of 1440 for 3 June 1987.` while it is true. */
  readonly hook: string | null;
  /** A claimed minute's entry. */
  readonly entryHref: string | null;
  /** The day's grid, opening this minute's popover. */
  readonly dayHref: string;
};

export function finderMinute({
  date,
  minuteIndex,
  status,
  claimedCount,
  today,
  language = "en",
}: {
  date: CalendarDate;
  minuteIndex: number;
  status: CellStatus;
  claimedCount: number;
  today: CalendarDate;
  language?: SiteLanguage;
}): FinderMinuteCopy {
  const available = status === "available";
  return {
    notation: formatNotation(date, minuteIndex),
    status,
    statusLabel: statusLabel(status, language),
    price: available ? priceReasonParts(price(date, minuteIndex, today), language) : null,
    hook: available ? firstEntryHook({ date, claimedCount, today, language }) : null,
    entryHref: status === "claimed" ? entryPath(date, minuteIndex) : null,
    dayHref: `/day/${date}#${minuteIndexToClock(minuteIndex)}`,
  };
}
