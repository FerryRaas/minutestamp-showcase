"use client";

import { ArrowRight, Clock, Sparkles, Tag } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { MiniGrid } from "@/components/day/mini-grid";
import { useFinder } from "@/components/home/finder-context";
import { LocalLink, useLanguage } from "@/components/language";
import { NearestOpen } from "@/components/minute/nearest-open";
import { formatLongDate } from "@/lib/day/header";
import { finderMinute } from "@/lib/home/finder";
import { fill } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import { statusLabel } from "@/lib/minute/copy";
import { claimPath, formatNotation } from "@/lib/notation";
import type { CalendarDate } from "@/lib/pricing/types";
import type { CellStatus, DayView } from "@/lib/registry/types";

// The hero's picture: the grid card of the
// chosen date, its real 1440 minutes read from `/api/day`, the chosen minute ringed and its
// popover open, the present minute in --live on today's: the visitor's own minute and date,
// while its price is reckoned from the registry's today, Anywhere on Earth. The grid is still the brand;
// here it is shown, not operated, so the cells take no pointer.

type Day = { readonly statuses: readonly CellStatus[]; readonly claimedCount: number };

type Place = { readonly top: number; readonly left: number; readonly placement: "above" | "below" } | "static";

/** Below this width the popover sits under the grid rather than over it. */
const STATIC_BELOW = 460;
/** Half the hero popover's width (19.5rem, room for both its buttons) and its margin from the card's edge. */
const POPOVER_HALF_WIDTH = 156;
const EDGE = 8;

const LEGEND: readonly CellStatus[] = ["available", "pending", "claimed"];

export function FinderCard() {
  const { selection, now, today } = useFinder();
  const language = useLanguage();
  const words = HOME[language].card;
  const [days, setDays] = useState<Readonly<Record<CalendarDate, Day>>>({});
  const [place, setPlace] = useState<Place | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const cellsRef = useRef<HTMLDivElement>(null);

  const date = selection?.date ?? null;
  const day = date === null ? undefined : days[date];
  const loaded = day !== undefined;

  // Each date is read once; the day view is cached by date on the server too.
  useEffect(() => {
    if (date === null || loaded) return;
    const controller = new AbortController();
    fetch(`/api/day/${date}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<DayView>) : Promise.reject(new Error(String(response.status)))))
      .then((view) => setDays((known) => ({ ...known, [date]: { statuses: view.cells.map((cell) => cell.status), claimedCount: view.claimed_count } })))
      .catch(() => {});
    return () => controller.abort();
  }, [date, loaded]);

  const minuteIndex = selection?.minuteIndex ?? null;
  const nowIndex = now !== null && date === now.date ? now.minuteIndex : null;

  // The popover opens over the grid from the chosen cell: above it in the grid's lower half,
  // below it in the upper, so it covers the grid rather than what lies beyond the card.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const grid = cellsRef.current;
    if (body === null || grid === null || minuteIndex === null) return;
    function measure() {
      if (body === null || grid === null || minuteIndex === null) return;
      const cell = grid.children[minuteIndex];
      if (!(cell instanceof HTMLElement)) return;
      if (body.clientWidth < STATIC_BELOW) {
        setPlace("static");
        return;
      }
      const frame = body.getBoundingClientRect();
      const rect = cell.getBoundingClientRect();
      const centre = rect.left - frame.left + rect.width / 2;
      const left = Math.min(Math.max(centre, POPOVER_HALF_WIDTH + EDGE), frame.width - POPOVER_HALF_WIDTH - EDGE);
      const above = rect.top - frame.top > frame.height / 2;
      setPlace({ top: (above ? rect.top : rect.bottom) - frame.top, left, placement: above ? "above" : "below" });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, [minuteIndex]);

  const copy =
    selection !== null && today !== null && day !== undefined
      ? finderMinute({ ...selection, status: day.statuses[selection.minuteIndex] ?? "available", claimedCount: day.claimedCount, today, language })
      : null;

  return (
    <section className="grid-card grid-card--hero" aria-label={words.label}>
      <div className="grid-card__bar">
        <p className="grid-card__title">
          <Clock aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.title}
          <span className="grid-card__date">{date === null ? "" : fill(words.of, { date: formatLongDate(date, language) })}</span>
        </p>
        <ul className="grid-legend" aria-label={words.key}>
          {LEGEND.map((status) => (
            <li key={status}>
              <span className="grid-legend__swatch" data-status={status} aria-hidden="true" />
              {statusLabel(status, language)}
            </li>
          ))}
        </ul>
      </div>

      <div ref={bodyRef} className="grid-card__body mini-grid">
        <MiniGrid statuses={day?.statuses ?? null} activeIndex={minuteIndex} nowIndex={nowIndex} cellsRef={cellsRef} />

        {selection !== null && place !== null && (
          <div
            key={`${selection.date}|${selection.minuteIndex}`}
            role="group"
            aria-label={formatNotation(selection.date, selection.minuteIndex)}
            className={place === "static" ? "minute-popover minute-popover--static" : "minute-popover"}
            data-placement={place === "static" ? undefined : place.placement}
            style={place === "static" ? undefined : { top: place.top, left: place.left }}
          >
            <p className="minute-popover__notation tabular" dir="ltr">
              {formatNotation(selection.date, selection.minuteIndex)}
            </p>
            {copy === null ? (
              <p className="minute-popover__reading">{words.reading}</p>
            ) : (
              <>
                <ul className="minute-popover__rows">
                  <li>
                    <span className="status-dot" data-status={copy.status} aria-hidden="true" />
                    {copy.statusLabel}
                  </li>
                  {copy.price !== null && (
                    <li>
                      <Tag aria-hidden="true" size={14} strokeWidth={1.75} />
                      <b className="tabular" dir="ltr">
                        {copy.price.amount}
                      </b>
                      <span>{copy.price.reason}</span>
                    </li>
                  )}
                  {copy.hook !== null && (
                    <li className="minute-popover__hook">
                      <Sparkles aria-hidden="true" size={14} strokeWidth={1.75} />
                      <span>{copy.hook}</span>
                    </li>
                  )}
                </ul>
                {/* Taken or being claimed: the open minutes nearest to it. */}
                {copy.status !== "available" && day !== undefined && (
                  <NearestOpen date={selection.date} statuses={day.statuses} minuteIndex={selection.minuteIndex} compact />
                )}
                <div className="minute-popover__actions">
                  {copy.status === "available" && (
                    <LocalLink href={claimPath(selection.date, selection.minuteIndex)} className="btn-primary grow justify-center">
                      {words.claim}
                      <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
                    </LocalLink>
                  )}
                  {copy.entryHref !== null && (
                    <LocalLink href={copy.entryHref} className="btn-secondary grow justify-center">
                      {words.entry}
                    </LocalLink>
                  )}
                  <LocalLink href={copy.dayHref} className="btn-secondary grow justify-center">
                    {words.day}
                  </LocalLink>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
