"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

import { CalendarPicker } from "@/components/day/calendar-picker";
import { useLanguage, useLocalPath } from "@/components/language";
import { useLocalToday } from "@/components/use-clock";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import type { CalendarDate } from "@/lib/pricing/types";

// Choose the date, on the page of an occasion that has none the registry knows: a life's
// moments, and those on a calendar it does not compute. The grid card's picker,
// opening on today; the date chosen opens its day.

export function OccasionDatePicker({ today }: { today: CalendarDate }) {
  const router = useRouter();
  const localPath = useLocalPath();
  const words = OCCASIONS[useLanguage()].next;
  const visitorToday = useLocalToday() ?? today;
  return (
    <div className="occasion-picker__anchor">
      <CalendarPicker
        pick="date"
        shown={today}
        onPick={(chosen) => router.push(localPath(`/day/${chosen}`))}
        today={today}
        visitorToday={visitorToday}
        align="start"
        trigger={{
          className: "btn-primary",
          children: (
            <>
              <CalendarDays aria-hidden="true" size={16} strokeWidth={1.75} />
              <span>{words.choose}</span>
              <ChevronDown aria-hidden="true" size={15} strokeWidth={1.75} className="calendar-picker__chevron" />
            </>
          ),
        }}
      />
    </div>
  );
}
