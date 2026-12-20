import { fromDayNumber, lastDayOfMonth, toDayNumber } from "@/lib/pricing/date";
import { MINUTES_PER_DAY } from "@/lib/pricing/minute";
import { dateBandOf, price, pricedRange } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import { publicName, type ClaimRecord, type ClaimsSource, type HeldStatus } from "@/lib/registry/source";
import type { CellStatus, DayView, MinuteView, MonthDay } from "@/lib/registry/types";

// Turns claims into the read API's views. Nothing here reads the clock: the minute view
// takes `today` as an argument, and the day and month views do not depend on it, which
// is what lets them be cached by date alone.

function cellStatus(held: HeldStatus | undefined): CellStatus {
  if (held === "active") return "claimed";
  if (held === "pending") return "pending";
  return "available";
}

export async function readDay(source: ClaimsSource, date: CalendarDate): Promise<DayView> {
  const [held, claimedCount] = await Promise.all([
    source.heldMinutes(date),
    source.claimedCount(date),
  ]);
  const statusByMinute = new Map(held.map((minute) => [minute.minuteIndex, minute.status]));

  return {
    claimed_count: claimedCount,
    date_band: dateBandOf(date),
    cells: Array.from({ length: MINUTES_PER_DAY }, (_, minuteIndex) => ({
      minute_index: minuteIndex,
      status: cellStatus(statusByMinute.get(minuteIndex)),
      tier: null,
    })),
  };
}

/**
 * Every day of a `YYYY-MM` month that lies inside the dates the registry prices. Whether the
 * month is open today is the route's to have checked (`parseMonthParam`), which keeps this
 * free of the clock and so cacheable for good.
 */
export async function readMonth(source: ClaimsSource, month: string): Promise<MonthDay[]> {
  const [year, monthNumber] = month.split("-").map(Number);
  const { start, end } = pricedRange();
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(lastDayOfMonth(year, monthNumber)).padStart(2, "0")}`;
  const first = monthStart < start ? start : monthStart;
  const last = monthEnd > end ? end : monthEnd;

  const counts = await source.claimedCounts(first, last);

  const days: MonthDay[] = [];
  for (let day = toDayNumber(first); day <= toDayNumber(last); day += 1) {
    const date = fromDayNumber(day);
    days.push({ date, claimed_count: counts.get(date) ?? 0, date_band: dateBandOf(date) });
  }
  return days;
}

/**
 * A minute that is free, or held only by a pending checkout that may still expire, is
 * priced for `today`. A claimed minute shows its entry and no price. The registrant's
 * name and message stay hidden until moderation approves them (invariant 9), and unless
 * the registrant chose to show them.
 */
export function composeMinuteView(
  date: CalendarDate,
  minuteIndex: number,
  claim: ClaimRecord | null,
  today: CalendarDate,
): MinuteView {
  if (claim === null || claim.status === "pending") {
    return {
      date,
      minute_index: minuteIndex,
      status: claim === null ? "available" : "pending",
      price: price(date, minuteIndex, today),
      entry: null,
    };
  }

  const shown = publicName(claim);
  return {
    date,
    minute_index: minuteIndex,
    status: "claimed",
    price: null,
    entry: {
      registry_number: claim.registryNumber,
      display_name: shown.name,
      message: shown.message,
      is_first_on_date: claim.isFirstOnDate,
      certificate_url: claim.certificateUrl,
      stamped_at: claim.stampedAt,
      // A choice from the catalogue, not typed text: nothing for moderation to hold back.
      occasion: claim.occasion,
      certificate_language: claim.certificateLanguage,
      name_withheld: shown.withheld,
      tier: null,
    },
  };
}
