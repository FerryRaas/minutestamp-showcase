import { isValidCalendarDate, lastDayOfMonth } from "@/lib/pricing/date";
import { isValidMinuteIndex } from "@/lib/pricing/minute";
import { claimableRange, isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// URL parameters of the read API. Malformed input is a 400; a well-formed date outside
// the claimable range is a 404, as it is for pages. The range is the
// one open on `today`, the registry's, since it grows a year each January.

export type ParamResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly status: 400 | 404; readonly error: string };

const MONTH = /^(\d{4})-(\d{2})$/;
const MINUTE_INDEX = /^(0|[1-9]\d{0,3})$/;

export function parseDateParam(raw: string, today: CalendarDate): ParamResult<CalendarDate> {
  if (!isValidCalendarDate(raw)) {
    return { ok: false, status: 400, error: "date must be a YYYY-MM-DD calendar date" };
  }
  if (!isClaimableDate(raw, today)) {
    return { ok: false, status: 404, error: `${raw} is outside the claimable range` };
  }
  return { ok: true, value: raw };
}

export function parseMonthParam(raw: string, today: CalendarDate): ParamResult<string> {
  const match = MONTH.exec(raw);
  const month = Number(match?.[2]);
  if (match === null || month < 1 || month > 12) {
    return { ok: false, status: 400, error: "month must be YYYY-MM" };
  }

  const first = `${raw}-01`;
  const last = `${raw}-${String(lastDayOfMonth(Number(match[1]), month)).padStart(2, "0")}`;
  const { start, end } = claimableRange(today);
  if (last < start || first > end) {
    return { ok: false, status: 404, error: `${raw} is outside the claimable range` };
  }
  return { ok: true, value: raw };
}

const CANONICAL_CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * The `HH:MM` segment of `/minute/[date]/[HH:MM]` as a minute index, or null. Only the
 * canonical spelling counts, though the colon may arrive percent-encoded.
 */
export function parseClockParam(raw: string): number | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const match = CANONICAL_CLOCK.exec(decoded);
  return match === null ? null : Number(match[1]) * 60 + Number(match[2]);
}

export function parseMinuteIndexParam(raw: string): ParamResult<number> {
  const value = Number(raw);
  if (!MINUTE_INDEX.test(raw) || !isValidMinuteIndex(value)) {
    return { ok: false, status: 400, error: "minute index must be an integer from 0 to 1439" };
  }
  return { ok: true, value };
}
