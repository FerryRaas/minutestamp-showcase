"use client";

import { LocalLink, useLanguage } from "@/components/language";
import { nearestOpen, nearestOpenLinks } from "@/lib/day/nearest";
import { HOME } from "@/lib/i18n/copy/home";
import type { CalendarDate } from "@/lib/pricing/types";
import type { CellStatus } from "@/lib/registry/types";

// The open minutes nearest a minute that is taken or being claimed, on the entry
// page and in both popovers. Nothing is shown on a day with none left.
export function NearestOpen({
  date,
  statuses,
  minuteIndex,
  compact = false,
}: {
  date: CalendarDate;
  statuses: readonly CellStatus[];
  minuteIndex: number;
  /** In a popover, where the label is shorter and the row narrower. */
  compact?: boolean;
}) {
  const words = HOME[useLanguage()].nearest;
  const links = nearestOpenLinks(date, nearestOpen(statuses, minuteIndex));
  if (links.length === 0) return null;

  return (
    <p className={compact ? "nearest nearest--compact" : "nearest"}>
      <span className="nearest__label">{compact ? words.short : words.long}</span>
      {links.map(({ clock, href }) => (
        <LocalLink key={href} href={href} className="nearest__minute tabular">
          {clock}
        </LocalLink>
      ))}
    </p>
  );
}
