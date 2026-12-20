import type { CalendarDate } from "@/lib/pricing/types";

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function lastDayOfMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

type DateParts = { readonly year: number; readonly month: number; readonly day: number };

function partsOf(value: string): DateParts | null {
  const match = CALENDAR_DATE.exec(value);
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > lastDayOfMonth(year, month)) return null;
  return { year, month, day };
}

export function isValidCalendarDate(value: string): boolean {
  return partsOf(value) !== null;
}

export function parseCalendarDate(value: string): DateParts {
  const parts = partsOf(value);
  if (parts === null) {
    throw new RangeError(`expected a YYYY-MM-DD calendar date, received ${JSON.stringify(value)}`);
  }
  return parts;
}

/** Whole days since 1970-01-01 UTC. Negative before it. */
export function toDayNumber(date: CalendarDate): number {
  const { year, month, day } = parseCalendarDate(date);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export function fromDayNumber(day: number): CalendarDate {
  const date = new Date(day * MS_PER_DAY);
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${dayOfMonth}`;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromDayNumber(toDayNumber(date) + days);
}

/** Whole days from `from` to `to`, evaluated on the 00:00 UTC boundary. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return toDayNumber(to) - toDayNumber(from);
}

/** The `MM-DD` of a date, for calendar rules that apply to every year. */
export function monthDayOf(date: CalendarDate): string {
  return date.slice(5);
}

export function dayOfMonthOf(date: CalendarDate): number {
  return parseCalendarDate(date).day;
}

export function isLastDayOfMonth(date: CalendarDate): boolean {
  const { year, month, day } = parseCalendarDate(date);
  return day === lastDayOfMonth(year, month);
}
