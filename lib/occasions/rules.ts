import { addDays, isValidCalendarDate, lastDayOfMonth, toDayNumber } from "@/lib/pricing/date";
import type { CalendarDate } from "@/lib/pricing/types";
import type { DateRule, Weekday } from "@/lib/occasions/types";

// Where each date rule of the occasions spec falls in a given year. Pure.

function dateOf(year: number, month: number, day: number): CalendarDate {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function weekdayOf(date: CalendarDate): Weekday {
  // 1970-01-01, day 0, was a Thursday.
  return ((((toDayNumber(date) + 4) % 7) + 7) % 7) as Weekday;
}

/** Western Easter: the anonymous Gregorian algorithm (Meeus, Astronomical Algorithms, ch. 8). */
function gregorianEaster(year: number): CalendarDate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return dateOf(year, Math.floor(n / 31), (n % 31) + 1);
}

/**
 * Orthodox Easter: the Julian computus (Meeus, ch. 8), moved to the Gregorian calendar,
 * which runs 13 days ahead of the Julian from March 1900 to February 2100.
 */
function julianEaster(year: number): CalendarDate {
  const d = (19 * (year % 19) + 15) % 30;
  const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
  const n = d + e + 114;
  return addDays(dateOf(year, Math.floor(n / 31), (n % 31) + 1), 13);
}

/** The date a rule gives in `year`, or null when it has none that year. */
export function dateInYear(rule: DateRule, year: number, seasonDates: readonly CalendarDate[]): CalendarDate | null {
  switch (rule.kind) {
    case "fixed": {
      const date = dateOf(year, rule.month, rule.day);
      return isValidCalendarDate(date) ? date : null;
    }
    case "easter": {
      const easter = rule.calendar === "gregorian" ? gregorianEaster(year) : julianEaster(year);
      return addDays(easter, rule.offsetDays);
    }
    case "nth-weekday": {
      const first = (rule.weekday - weekdayOf(dateOf(year, rule.month, 1)) + 7) % 7 + 1;
      const day = first + 7 * (rule.nth - 1);
      return day > lastDayOfMonth(year, rule.month) ? null : addDays(dateOf(year, rule.month, day), rule.offsetDays);
    }
    case "weekday-on-or-after": {
      const start = dateOf(year, rule.month, rule.day);
      return addDays(start, (rule.weekday - weekdayOf(start) + 7) % 7);
    }
    case "season": {
      const prefix = dateOf(year, rule.month, 1).slice(0, 8);
      return seasonDates.find((date) => date.startsWith(prefix)) ?? null;
    }
  }
}
