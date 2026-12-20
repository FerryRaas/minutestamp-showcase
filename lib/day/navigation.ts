import { MONTH_NAMES, monthYear } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { addDays, lastDayOfMonth } from "@/lib/pricing/date";
import { claimableRange, isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// Pure helpers for the date navigator. Shared by server and client components. Since M7.11
// the range grows a year each January, so each helper is told the registry's today, which
// decides where the range ends; none of them reads the clock.

const DAY_PATH = /^\/day\/([^/]+)$/;

/** The claimable day `offset` days away, or null past either end of the range. */
export function adjacentDay(date: CalendarDate, offset: number, today: CalendarDate): CalendarDate | null {
  const next = addDays(date, offset);
  return isClaimableDate(next, today) ? next : null;
}

/** `2027-03-14` -> `2027-03` */
export function monthOf(date: CalendarDate): string {
  return date.slice(0, 7);
}

/** The month `offset` months away, or null if it has no claimable day. */
export function adjacentMonth(month: string, offset: number, today: CalendarDate): string | null {
  const [year, monthNumber] = month.split("-").map(Number);
  const total = year * 12 + (monthNumber - 1) + offset;
  const next = `${String(Math.floor(total / 12)).padStart(4, "0")}-${String((total % 12) + 1).padStart(2, "0")}`;

  const { start, end } = claimableRange(today);
  return next < monthOf(start) || next > monthOf(end) ? null : next;
}

/** Every year the claimable range touches, first to last: the month picker's years. */
export function claimableYears(today: CalendarDate): number[] {
  const { start, end } = claimableRange(today);
  const first = Number(start.slice(0, 4));
  return Array.from({ length: Number(end.slice(0, 4)) - first + 1 }, (_, index) => first + index);
}

/**
 * The months as the picker shows them. Arabic has no short forms of its own, and its names
 * are short enough to show whole; French and Spanish take their usual ones.
 */
const SHORT_MONTHS: Readonly<Record<SiteLanguage, readonly string[]>> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ar: MONTH_NAMES.ar,
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"],
  zh: MONTH_NAMES.zh,
  ja: MONTH_NAMES.ja,
};

export type PickerMonth = { month: string; short: string; claimable: boolean };

/** The twelve months of `year` for the month picker, each saying whether it has a claimable day. */
export function monthsOfYear(year: number, today: CalendarDate, language: SiteLanguage = "en"): PickerMonth[] {
  const { start, end } = claimableRange(today);
  return SHORT_MONTHS[language].map((short, index) => {
    const month = `${String(year).padStart(4, "0")}-${String(index + 1).padStart(2, "0")}`;
    return { month, short, claimable: month >= monthOf(start) && month <= monthOf(end) };
  });
}

/** Every date of a `YYYY-MM` month, in order. */
export function datesOfMonth(month: string): CalendarDate[] {
  const [year, monthNumber] = month.split("-").map(Number);
  return Array.from({ length: lastDayOfMonth(year, monthNumber) }, (_, index) =>
    `${month}-${String(index + 1).padStart(2, "0")}`,
  );
}

/**
 * The weekdays by their initials, Sunday first, as the strip and the date picker head them;
 * in Arabic the one-letter forms Arabic calendars use.
 */
export const WEEKDAY_INITIALS: Readonly<Record<SiteLanguage, readonly string[]>> = {
  en: ["S", "M", "T", "W", "T", "F", "S"],
  ar: ["ح", "ن", "ث", "ر", "خ", "ج", "س"],
  fr: ["D", "L", "M", "M", "J", "V", "S"],
  es: ["D", "L", "M", "X", "J", "V", "S"],
  // As Chinese and Japanese calendars head their columns.
  zh: ["日", "一", "二", "三", "四", "五", "六"],
  ja: ["日", "月", "火", "水", "木", "金", "土"],
};

/** `2026-09-20` -> `0`: the weekday in UTC, counted from Sunday. */
export function weekdayIndex(date: CalendarDate): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** `2027-12-25` -> `S`: the initial of its weekday in UTC, for the day strip. */
export function weekdayInitial(date: CalendarDate, language: SiteLanguage = "en"): string {
  return WEEKDAY_INITIALS[language][weekdayIndex(date)];
}

/** `2027-02` -> `February 2027`, `فبراير 2027`. */
export function formatMonth(month: string, language: SiteLanguage = "en"): string {
  return monthYear(month, language);
}

/** The date a grid page shows: the day in a `/day/...` path. Until M2c.4 `/` showed today. */
export function selectedDateFromPath(pathname: string, today: CalendarDate): CalendarDate | null {
  const match = DAY_PATH.exec(pathname);
  return match !== null && isClaimableDate(match[1], today) ? match[1] : null;
}
