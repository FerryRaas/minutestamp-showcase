"use client";

import { CalendarCheck, CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { CalendarPicker } from "@/components/day/calendar-picker";
import { useSlidingStrip } from "@/components/day/use-sliding-strip";
import { LocalLink, useLanguage, useLocalPath } from "@/components/language";
import { useLocalToday } from "@/components/use-clock";
import { formatLongDate } from "@/lib/day/header";
import { heatLevel } from "@/lib/day/heat";
import {
  adjacentDay,
  adjacentMonth,
  datesOfMonth,
  formatMonth,
  monthOf,
  selectedDateFromPath,
  weekdayInitial,
} from "@/lib/day/navigation";
import { DAY } from "@/lib/i18n/copy/day";
import { pagePathOf } from "@/lib/i18n/paths";
import { isClaimableDate } from "@/lib/pricing/price";
import type { MonthDay } from "@/lib/registry/types";

// The date navigator: a month strip with per-day heat and arrow keys
// between days. The month's name opens a picker of months and years; jumping to a
// date by typing it is the command bar's. It lives in the grid layout, so it
// survives day-to-day navigation; the selected date comes from the URL.

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function NavigatorSkeleton() {
  return <div className="h-24" aria-hidden="true" />;
}

/**
 * `today` is the day prices are reckoned from, which decides where heat stops; the day
 * marked as today is the visitor's own, once the page knows their clock.
 */
export function DateNavigator({ today }: { today: string }) {
  const visitorToday = useLocalToday() ?? today;
  const router = useRouter();
  const language = useLanguage();
  const localPath = useLocalPath();
  const words = DAY[language].navigator;
  // An Arabic page's address carries its language; the day is the same either way.
  const selected = selectedDateFromPath(pagePathOf(usePathname()), today);
  const selectedMonth = monthOf(selected ?? today);

  const [shownMonth, setShownMonth] = useState(selectedMonth);
  const [followed, setFollowed] = useState(selected);
  const [counts, setCounts] = useState<Record<string, Record<string, number>>>({});
  const stripRef = useRef<HTMLOListElement>(null);

  // When the selected date changes, the strip follows it.
  if (followed !== selected) {
    setFollowed(selected);
    setShownMonth(selectedMonth);
  }

  const monthCounts = counts[shownMonth];
  const loaded = monthCounts !== undefined;

  useEffect(() => {
    if (loaded) return;
    const controller = new AbortController();
    fetch(`/api/month/${shownMonth}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<MonthDay[]>) : []))
      .then((days) => {
        const byDate: Record<string, number> = {};
        for (const day of days) byDate[day.date] = day.claimed_count;
        setCounts((previous) => ({ ...previous, [shownMonth]: byDate }));
      })
      .catch(() => {
        // Aborted by a month change, or offline: the strip simply shows no heat.
      });
    return () => controller.abort();
  }, [shownMonth, loaded]);

  // Arrow keys move one day, unless the visitor is typing. Each press steps from the
  // date last asked for, not the date on screen: the URL only changes once the new day
  // arrives, and presses made before that must add up rather than repeat the same step.
  const intended = useRef<string | null>(null);

  useEffect(() => {
    if (selected === intended.current) intended.current = null;
  }, [selected]);

  useEffect(() => {
    if (selected === null) return;
    const shown = selected;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (isTypingTarget(event.target)) return;
      // On an Arabic page the days run right to left, so the left arrow is the next day.
      const forward = document.documentElement.dir === "rtl" ? -1 : 1;
      const offset = event.key === "ArrowLeft" ? -forward : event.key === "ArrowRight" ? forward : 0;
      const next = offset === 0 ? null : adjacentDay(intended.current ?? shown, offset, today);
      if (next === null) return;
      event.preventDefault();
      intended.current = next;
      router.push(localPath(`/day/${next}`), { scroll: false });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, router, today, localPath]);

  // The strip slides under wheel, drag and swipe, and keeps the selected day in its middle.
  useSlidingStrip(stripRef, `${shownMonth}|${selected ?? ""}`);

  const previousMonth = adjacentMonth(shownMonth, -1, today);
  const nextMonth = adjacentMonth(shownMonth, 1, today);
  const days = datesOfMonth(shownMonth).filter((date) => isClaimableDate(date, today));

  return (
    <nav aria-label={words.label} className="date-nav">
      <div className="date-nav__bar">
        <div className="flex items-center gap-1 min-[30rem]:gap-2">
          <button
            type="button"
            className="icon-button"
            aria-label={words.previousMonth}
            disabled={previousMonth === null}
            onClick={() => previousMonth !== null && setShownMonth(previousMonth)}
          >
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
          <h2 className="date-nav__month">
            <CalendarPicker
              pick="month"
              shown={shownMonth}
              onPick={setShownMonth}
              today={today}
              visitorToday={visitorToday}
              align="start"
              trigger={{
                className: "calendar-picker__month",
                children: (
                  <>
                    <CalendarDays aria-hidden="true" size={16} strokeWidth={1.75} />
                    {/* Said aloud when the arrows beside it change the month, and nothing else is. */}
                    <span aria-live="polite">{formatMonth(shownMonth, language)}</span>
                    <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className="calendar-picker__chevron" />
                  </>
                ),
              }}
            />
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label={words.nextMonth}
            disabled={nextMonth === null}
            onClick={() => nextMonth !== null && setShownMonth(nextMonth)}
          >
            <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
        </div>

        {/* Back to the visitor's own today from any month, in one press. */}
        <LocalLink
          href={`/day/${visitorToday}`}
          scroll={false}
          className="date-nav__today"
          aria-current={selected === visitorToday ? "date" : undefined}
        >
          <CalendarCheck aria-hidden="true" size={15} strokeWidth={1.75} />
          {words.today}
        </LocalLink>
      </div>

      <ol ref={stripRef} className="date-nav__strip">
        {days.map((date) => {
          const heat = monthCounts ? heatLevel({ date, today, claimedCount: monthCounts[date] ?? 0 }) : 0;
          return (
            <li key={date}>
              <LocalLink
                href={`/day/${date}`}
                scroll={false}
                draggable={false}
                className="strip-day"
                aria-label={formatLongDate(date, language)}
                aria-current={date === selected ? "date" : undefined}
                data-heat={heat === 0 ? undefined : heat}
                data-today={date === visitorToday ? "" : undefined}
              >
                <span className="strip-day__weekday" aria-hidden="true">
                  {weekdayInitial(date, language)}
                </span>
                <span className="strip-day__number tabular">{Number(date.slice(8))}</span>
                <span className="strip-day__heat" aria-hidden="true" />
              </LocalLink>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
