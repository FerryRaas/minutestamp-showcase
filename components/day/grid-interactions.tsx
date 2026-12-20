"use client";

import { ArrowRight, CalendarDays, Check, ChevronDown, CircleAlert, Clock, Link2, Tag, User } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { FOCUS_MINUTE } from "@/components/command-bar";
import { CalendarPicker } from "@/components/day/calendar-picker";
import { LocalLink, useLanguage, useLocalPath } from "@/components/language";
import { useLocalToday } from "@/components/use-clock";
import type { OccasionMark } from "@/lib/certificate/emblem";
import { nearestOpen, nearestOpenLinks } from "@/lib/day/nearest";
import { minutePopover } from "@/lib/day/popover";
import { DAY } from "@/lib/i18n/copy/day";
import { HOME } from "@/lib/i18n/copy/home";
import { statusLabel } from "@/lib/minute/copy";
import { claimPath } from "@/lib/notation";
import type { CellStatus, MinuteView } from "@/lib/registry/types";

// Popovers and search on top of the server-rendered grid.
// The 1440 cells stay plain markup: one delegated listener finds the cell,
// and a cell's minute index is its position, so no cell carries extra attributes.

// A popover opens after a short rest on a cell. Once one is open, moving on to another
// cell takes a longer rest, so a pointer crossing cells on its way into the popover
// does not drag the popover away from the minute it was heading for.
const OPEN_DELAY_MS = 120;
const SWITCH_DELAY_MS = 300;
const POPOVER_HALF_WIDTH = 136;
const NOTICE_MS = 1800;

type Active = {
  readonly minuteIndex: number;
  readonly status: CellStatus;
  /** For a minute that cannot be claimed, the open ones nearest to it. */
  readonly nearest: readonly number[];
  readonly pinned: boolean;
  readonly top: number;
  readonly left: number;
  readonly placement: "above" | "below";
};

function hoursOf(grid: HTMLElement): HTMLElement[] {
  return Array.from(grid.querySelectorAll<HTMLElement>(".day-grid__hour"));
}

/** The day as the grid already shows it, for the nearest open minutes. */
function statusesOf(grid: HTMLElement): CellStatus[] {
  return hoursOf(grid).flatMap((hour) => Array.from(hour.querySelectorAll<HTMLElement>(".cell"), statusOf));
}

function cellAt(grid: HTMLElement, minuteIndex: number): HTMLElement | null {
  const hour = hoursOf(grid)[Math.floor(minuteIndex / 60)];
  const cell = hour?.querySelector(".day-grid__cells")?.children[minuteIndex % 60];
  return cell instanceof HTMLElement ? cell : null;
}

function minuteIndexOf(grid: HTMLElement, cell: HTMLElement): number | null {
  const row = cell.parentElement;
  const hour = row?.parentElement;
  if (!row || !hour) return null;
  const hourIndex = hoursOf(grid).indexOf(hour);
  const minute = Array.from(row.children).indexOf(cell);
  return hourIndex < 0 || minute < 0 ? null : hourIndex * 60 + minute;
}

function statusOf(cell: HTMLElement): CellStatus {
  const status = cell.dataset.status;
  return status === "claimed" || status === "pending" ? status : "available";
}

/** Where a cell's popover goes: above the cell unless it is near the top, kept inside the grid. */
function describeCell(surface: HTMLElement, cell: HTMLElement, pinned: boolean): Active | null {
  const minuteIndex = minuteIndexOf(surface, cell);
  if (minuteIndex === null) return null;

  const box = surface.getBoundingClientRect();
  const rect = cell.getBoundingClientRect();
  const centre = rect.left - box.left + rect.width / 2;
  const placement = rect.top - box.top > 180 ? "above" : "below";
  const status = statusOf(cell);
  return {
    minuteIndex,
    status,
    // Read from the grid already on screen, rather than sent again from the server.
    nearest: status === "available" ? [] : nearestOpen(statusesOf(surface), minuteIndex),
    pinned,
    top: placement === "above" ? rect.top - box.top : rect.bottom - box.top,
    left: Math.min(Math.max(centre, POPOVER_HALF_WIDTH), Math.max(POPOVER_HALF_WIDTH, box.width - POPOVER_HALF_WIDTH)),
    placement,
  };
}

/** A minute named in the address, `/day/2027-03-14#09:41`, as the command bar sends it. */
const MINUTE_HASH = /^#(\d{2}):(\d{2})$/;

/** Every third hour, which fits across a phone. */
const HOUR_MARKS = [0, 3, 6, 9, 12, 15, 18, 21];

const LEGEND: readonly CellStatus[] = ["available", "pending", "claimed"];

export function GridInteractions({
  date,
  today,
  occasion,
  children,
}: {
  date: string;
  /** The registry's today, passed in so an available minute's price is the resolver's (invariant 3). */
  today: string;
  /** The date's default occasion, which every cell of the day shares. */
  occasion: OccasionMark | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const language = useLanguage();
  const localPath = useLocalPath();
  const words = DAY[language].grid;
  const visitorToday = useLocalToday() ?? today;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const noticeTimer = useRef<number | undefined>(undefined);
  const [active, setActive] = useState<Active | null>(null);
  const [names, setNames] = useState<Record<number, { name: string | null; withheld: boolean }>>({});
  const [notice, setNotice] = useState<{ id: number; text: string; failed: boolean } | null>(null);

  function describe(cell: HTMLElement, pinned: boolean): Active | null {
    const surface = surfaceRef.current;
    return surface ? describeCell(surface, cell, pinned) : null;
  }

  function jumpToHour(hour: number) {
    const surface = surfaceRef.current;
    const row = surface === null ? undefined : hoursOf(surface)[hour];
    if (row === undefined) return;
    // A glide, unless the visitor asked for less motion.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
  }

  function cellFrom(target: EventTarget | null): HTMLElement | null {
    return target instanceof HTMLElement && target.classList.contains("cell") ? target : null;
  }

  function onPointerOver(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    // Whatever the pointer is over now cancels a switch still pending from a cell it
    // only passed across. Over the popover, its bridge, or a gap, nothing new starts.
    window.clearTimeout(hoverTimer.current);
    const cell = cellFrom(event.target);
    if (!cell) return;
    hoverTimer.current = window.setTimeout(
      () => setActive((current) => (current?.pinned ? current : describe(cell, false))),
      active === null ? OPEN_DELAY_MS : SWITCH_DELAY_MS,
    );
  }

  function onPointerLeave() {
    window.clearTimeout(hoverTimer.current);
    setActive((current) => (current?.pinned ? current : null));
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const cell = cellFrom(event.target);
    if (!cell) return;
    window.clearTimeout(hoverTimer.current);
    const next = describe(cell, true);
    setActive((current) =>
      current?.pinned && next !== null && current.minuteIndex === next.minuteIndex ? null : next,
    );
  }

  // The command bar opens a minute of this day: at once when asked, or on arrival from another
  // day through the address. The cell scrolls into view and its popover opens, pinned.
  useEffect(() => {
    function focusMinute(minuteIndex: number) {
      const surface = surfaceRef.current;
      const cell = surface ? cellAt(surface, minuteIndex) : null;
      if (!surface || !cell) return;
      // A glide, unless the visitor asked for less motion.
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      cell.scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
      setActive(describeCell(surface, cell, true));
    }
    function onFocusMinute(event: Event) {
      if (event instanceof CustomEvent && typeof event.detail === "number") focusMinute(event.detail);
    }
    const named = MINUTE_HASH.exec(window.location.hash);
    const arrival = named === null ? undefined : window.setTimeout(() => focusMinute(Number(named[1]) * 60 + Number(named[2])), 0);
    window.addEventListener(FOCUS_MINUTE, onFocusMinute);
    return () => {
      window.clearTimeout(arrival);
      window.removeEventListener(FOCUS_MINUTE, onFocusMinute);
    };
  }, []);

  function showNotice(text: string, failed = false) {
    window.clearTimeout(noticeTimer.current);
    setNotice({ id: Date.now(), text, failed });
    noticeTimer.current = window.setTimeout(() => setNotice(null), NOTICE_MS);
  }

  function copyLink(path: string) {
    const url = new URL(path, window.location.origin).href;
    navigator.clipboard
      .writeText(url)
      .then(() => showNotice(words.copied))
      .catch(() => showNotice(words.copyFailed, true));
  }

  // Close on Escape, or on a press anywhere outside the grid and its popover.
  useEffect(() => {
    function onPointerDown(event: globalThis.PointerEvent) {
      const surface = surfaceRef.current;
      if (surface && event.target instanceof Node && surface.contains(event.target)) return;
      setActive(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActive(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(hoverTimer.current);
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  // Outline the active cell directly, so the 1440 cells never re-render.
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || active === null) return;
    const cell = cellAt(surface, active.minuteIndex);
    cell?.setAttribute("data-active", "");
    return () => cell?.removeAttribute("data-active");
  }, [active]);

  // A claimed minute's registrant name comes from the minute API, once per minute.
  const needsName = active !== null && active.status === "claimed" && !(active.minuteIndex in names);
  const nameIndex = active?.minuteIndex;
  useEffect(() => {
    if (!needsName || nameIndex === undefined) return;
    const controller = new AbortController();
    fetch(`/api/minute/${date}/${nameIndex}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<MinuteView>) : null))
      .then((view) => {
        setNames((previous) => ({
          ...previous,
          [nameIndex]: { name: view?.entry?.display_name ?? null, withheld: view?.entry?.name_withheld ?? false },
        }));
      })
      .catch(() => {
        // Aborted by moving to another cell: the next one fetches its own.
      });
    return () => controller.abort();
  }, [date, needsName, nameIndex]);

  const copy =
    active === null
      ? null
      : minutePopover({
          date,
          minuteIndex: active.minuteIndex,
          status: active.status,
          displayName: names[active.minuteIndex]?.name ?? null,
          nameWithheld: names[active.minuteIndex]?.withheld ?? false,
          today,
          language,
        });


  return (
    <section className="grid-card" aria-label={words.title}>
      <div className="grid-card__bar">
        <h2 className="grid-card__title">
          <Clock aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.title}
        </h2>

        <ul className="grid-legend" aria-label={words.key}>
          {LEGEND.map((status) => (
            <li key={status}>
              <span className="grid-legend__swatch" data-status={status} aria-hidden="true" />
              {statusLabel(status, language)}
            </li>
          ))}
        </ul>

        {/*
          A date picker, where the command bar's second trigger was. The
          header's already opens the bar, on every page; this one picks a day without typing.
        */}
        <CalendarPicker
          pick="date"
          shown={date}
          onPick={(chosen) => router.push(localPath(`/day/${chosen}`), { scroll: false })}
          today={today}
          visitorToday={visitorToday}
          align="end"
          trigger={{
            className: "grid-find",
            children: (
              <>
                <CalendarDays aria-hidden="true" size={15} strokeWidth={1.75} />
                <span>{DAY[language].picker.chooseDate}</span>
                <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className="calendar-picker__chevron" />
              </>
            ),
          }}
        />
      </div>

      <div className="grid-card__body">
        {/* On a phone the day is taller than the screen, so its hours can be jumped to. */}
        <nav className="hour-marks" aria-label={words.jump}>
          {HOUR_MARKS.map((hour) => (
            <button key={hour} type="button" className="hour-marks__hour tabular" onClick={() => jumpToHour(hour)}>
              {String(hour).padStart(2, "0")}
            </button>
          ))}
        </nav>

        <div
          ref={surfaceRef}
          className="relative"
          onPointerOver={onPointerOver}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
        >
          {/* On a screen too narrow for twelve touch-sized columns the grid swipes sideways,
              in its own scroller, so the popover beside it is never clipped. */}
          <div className="grid-scroll">{children}</div>

          {active !== null && copy !== null && (
            <div
              // A new minute is a new popover, so it grows again from its own cell.
              key={active.minuteIndex}
              role="dialog"
              aria-label={copy.notation}
              className="minute-popover"
              data-placement={active.placement}
              style={{ top: active.top, left: active.left }}
            >
              {occasion !== null && (
                <p className="minute-popover__occasion">
                  {occasion.emblem !== null && (
                    // eslint-disable-next-line @next/next/no-img-element -- a data: URI of our own drawing, already the right size
                    <img src={occasion.emblem} alt="" width={24} height={24} aria-hidden="true" />
                  )}
                  {occasion.name}
                </p>
              )}
              <p className="minute-popover__notation tabular" dir="ltr">
                {copy.notation}
              </p>
              <ul className="minute-popover__rows">
                <li>
                  <span className="status-dot" data-status={active.status} aria-hidden="true" />
                  {copy.statusLabel}
                </li>
                {copy.nameWithheld && (
                  <li className="minute-popover__withheld">
                    <User aria-hidden="true" size={14} strokeWidth={1.75} />
                    {words.nameWithheld}
                  </li>
                )}
                {copy.displayName !== null && (
                  <li>
                    <User aria-hidden="true" size={14} strokeWidth={1.75} />
                    <b dir="auto">{copy.displayName}</b>
                  </li>
                )}
                {copy.price !== null && (
                  <li>
                    <Tag aria-hidden="true" size={14} strokeWidth={1.75} />
                    <b className="tabular" dir="ltr">
                      {copy.price.amount}
                    </b>
                    <span>{copy.price.reason}</span>
                  </li>
                )}
              </ul>
              {active.nearest.length > 0 && (
                <p className="nearest nearest--compact">
                  <span className="nearest__label">{HOME[language].nearest.short}</span>
                  {nearestOpenLinks(date, active.nearest).map(({ clock, href }) => (
                    <LocalLink key={href} href={href} className="nearest__minute tabular">
                      {clock}
                    </LocalLink>
                  ))}
                </p>
              )}
              <div className="minute-popover__actions">
                {copy.action?.kind === "claim" && (
                  <LocalLink href={claimPath(date, active.minuteIndex)} className="btn-primary grow justify-center">
                    {words.claim}
                    <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
                  </LocalLink>
                )}
                {copy.action?.kind === "view" && (
                  <LocalLink href={copy.action.href} className="btn-secondary grow justify-center">
                    {words.entry}
                    <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
                  </LocalLink>
                )}
                <button
                  type="button"
                  className="icon-button"
                  aria-label={words.copyLink}
                  onClick={() => copyLink(localPath(copy.path))}
                >
                  <Link2 aria-hidden="true" size={16} strokeWidth={1.75} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice !== null && (
          <span key={notice.id} className="notice__body" data-failed={notice.failed ? "" : undefined}>
            {notice.failed ? (
              <CircleAlert aria-hidden="true" size={15} strokeWidth={1.75} />
            ) : (
              <Check aria-hidden="true" size={15} strokeWidth={1.75} />
            )}
            {notice.text}
          </span>
        )}
      </p>
    </section>
  );
}
