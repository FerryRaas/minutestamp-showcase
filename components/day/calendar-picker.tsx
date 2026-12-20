"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { useLanguage } from "@/components/language";
import { formatLongDate } from "@/lib/day/header";
import {
  adjacentMonth,
  claimableYears,
  datesOfMonth,
  formatMonth,
  monthOf,
  monthsOfYear,
  WEEKDAY_INITIALS,
  weekdayIndex,
} from "@/lib/day/navigation";
import { fill } from "@/lib/i18n/copy";
import { DAY } from "@/lib/i18n/copy/day";
import { isClaimableDate } from "@/lib/pricing/price";

// One picker, two places.
// Above the strip, the month's name opens it on the twelve months of a year, and picking one
// moves the strip, as the month arrows do. In the grid card's bar it opens on the days of the
// month on show and picking one opens that day: the owner's call, once the bar and the header
// both held the same command bar and neither was needed twice. In both, a year opens every
// year in the range, so any date is a few presses away and none of it is typed.

type View = "days" | "months" | "years";

type Picks =
  | {
      /** Above the strip: a month, which the strip then shows. */
      readonly pick: "month";
      /** The month the strip shows, `YYYY-MM`. */
      readonly shown: string;
      readonly onPick: (month: string) => void;
    }
  | {
      /** In the grid card: a date, which then opens. */
      readonly pick: "date";
      /** The date on show. */
      readonly shown: string;
      readonly onPick: (date: string) => void;
    };

type CalendarPickerProps = Picks & {
  /** The registry's today, which decides what is open. */
  readonly today: string;
  /** The visitor's own today, which carries the dot the strip gives it. */
  readonly visitorToday: string;
  /** What the trigger says and how it is drawn, which differ between the two places. */
  readonly trigger: { readonly className: string; readonly label?: string; readonly children: ReactNode };
  /** Under the navigator the panel hangs from its left edge; in the grid card, from the trigger's right. */
  readonly align: "start" | "end";
};

/**
 * Arrow keys move through a grid of buttons, a row at a time up and down, never onto a
 * disabled one. On an Arabic page the grid runs right to left, and so do the side arrows.
 */
function moveInGrid(event: KeyboardEvent<HTMLElement>) {
  const columns = Number(event.currentTarget.dataset.columns);
  const along = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
  const step = { ArrowLeft: -along, ArrowRight: along, ArrowUp: -columns, ArrowDown: columns }[event.key];
  if (step === undefined) return;
  event.preventDefault();
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
  const next = buttons[buttons.indexOf(document.activeElement as HTMLButtonElement) + step];
  if (next !== undefined && !next.disabled) next.focus();
}

export function CalendarPicker(props: CalendarPickerProps) {
  const { today, visitorToday, trigger, align } = props;
  const language = useLanguage();
  const words = DAY[language].picker;
  const navigator = DAY[language].navigator;
  const monthName = (value: string) => formatMonth(value, language);
  const years = claimableYears(today);
  const markedMonth = props.pick === "month" ? props.shown : monthOf(props.shown);
  const markedDate = props.pick === "date" ? props.shown : null;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("months");
  const [month, setMonth] = useState(markedMonth);
  const [year, setYear] = useState(Number(markedMonth.slice(0, 4)));
  const panelId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function show() {
    setMonth(markedMonth);
    setYear(Number(markedMonth.slice(0, 4)));
    setView(props.pick === "date" ? "days" : "months");
    setOpen(true);
  }

  function close({ refocus }: { refocus: boolean }) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function pickMonth(chosen: string) {
    if (props.pick === "month") {
      props.onPick(chosen);
      close({ refocus: true });
      return;
    }
    setMonth(chosen);
    setView("days");
  }

  // A press outside closes it, and so does Escape, which hands focus back to the trigger.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !anchorRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // The whole panel in view: on a phone the grid card's bar sits low on the screen, and a
  // panel opening below the fold is one that seems not to have opened. The page moves only
  // as far as it must, and not at all when the panel already fits.
  useLayoutEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, view]);

  // Focus goes to the day, month or year on show, and the year list starts with it in view.
  // The list scrolls itself here, not the page, which is the effect above's to move.
  useLayoutEffect(() => {
    if (!open) return;
    const grid = gridRef.current;
    const current =
      grid?.querySelector<HTMLButtonElement>("[aria-current]:not(:disabled)") ??
      grid?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    if (grid === null || grid === undefined || current === null || current === undefined) return;
    if (view === "years") grid.scrollTop = current.offsetTop - (grid.clientHeight - current.offsetHeight) / 2;
    current.focus({ preventScroll: true });
  }, [open, view]);

  const previousMonth = adjacentMonth(month, -1, today);
  const nextMonth = adjacentMonth(month, 1, today);
  const days = datesOfMonth(month);

  return (
    <div
      ref={anchorRef}
      className="calendar-picker"
      data-align={align}
      onBlur={(event) => {
        // Tabbing out of the panel closes it, since a panel left open behind the focus is one
        // nobody can see is still there. Focus going nowhere is a press, which is the
        // pointer's to judge: a press on the panel's own padding must not close it.
        if (open && event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={trigger.className}
        aria-label={trigger.label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close({ refocus: false }) : show())}
      >
        {trigger.children}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="calendar-picker__panel"
          role="dialog"
          aria-label={props.pick === "date" ? words.chooseDate : words.chooseMonth}
          onKeyDown={(event) => {
            // The navigator reads a bare arrow key as a day's step. Not beneath an open panel.
            if (event.key.startsWith("Arrow")) event.preventDefault();
          }}
        >
          <div className="calendar-picker__head">
            {view === "days" && (
              <>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={previousMonth === null ? navigator.previousMonth : fill(navigator.previousMonthNamed, { month: monthName(previousMonth) })}
                  disabled={previousMonth === null}
                  onClick={() => previousMonth !== null && setMonth(previousMonth)}
                >
                  <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="calendar-picker__title"
                  aria-label={fill(words.otherMonth, { month: monthName(month) })}
                  onClick={() => {
                    setYear(Number(month.slice(0, 4)));
                    setView("months");
                  }}
                >
                  <span aria-live="polite">{monthName(month)}</span>
                  <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={nextMonth === null ? navigator.nextMonth : fill(navigator.nextMonthNamed, { month: monthName(nextMonth) })}
                  disabled={nextMonth === null}
                  onClick={() => nextMonth !== null && setMonth(nextMonth)}
                >
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
                </button>
              </>
            )}
            {view === "months" && (
              <>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={fill(words.previousYear, { year: year - 1 })}
                  disabled={year - 1 < years[0]}
                  onClick={() => setYear(year - 1)}
                >
                  <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="calendar-picker__title"
                  aria-label={fill(words.otherYear, { year })}
                  onClick={() => setView("years")}
                >
                  <span className="tabular" aria-live="polite">
                    {year}
                  </span>
                  <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={fill(words.nextYear, { year: year + 1 })}
                  disabled={year + 1 > years[years.length - 1]}
                  onClick={() => setYear(year + 1)}
                >
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
                </button>
              </>
            )}
            {view === "years" && (
              <p className="calendar-picker__caption">{fill(words.yearsCaption, { first: years[0], last: years[years.length - 1] })}</p>
            )}
          </div>

          {view === "days" && (
            <>
              <div className="calendar-picker__weekdays" aria-hidden="true">
                {WEEKDAY_INITIALS[language].map((initial, index) => (
                  <span key={index}>{initial}</span>
                ))}
              </div>
              <div
                ref={gridRef}
                className="calendar-picker__grid calendar-picker__grid--days"
                role="group"
                aria-label={fill(words.daysOf, { month: monthName(month) })}
                data-columns={7}
                onKeyDown={moveInGrid}
              >
                {/* The first falls under its own weekday; what comes before it is blank. */}
                {Array.from({ length: weekdayIndex(days[0]) }, (_, index) => (
                  <span key={`before-${index}`} aria-hidden="true" />
                ))}
                {days.map((date) => (
                  <button
                    key={date}
                    type="button"
                    className="calendar-picker__cell tabular"
                    aria-label={formatLongDate(date, language)}
                    aria-current={date === markedDate ? "date" : undefined}
                    data-today={date === visitorToday ? "" : undefined}
                    disabled={!isClaimableDate(date, today)}
                    onClick={() => {
                      if (props.pick === "date") props.onPick(date);
                      close({ refocus: true });
                    }}
                  >
                    {Number(date.slice(8))}
                  </button>
                ))}
              </div>
            </>
          )}

          {view === "months" && (
            <div
              ref={gridRef}
              className="calendar-picker__grid"
              role="group"
              aria-label={fill(words.monthsOf, { year })}
              data-columns={4}
              onKeyDown={moveInGrid}
            >
              {monthsOfYear(year, today, language).map(({ month: option, short, claimable }) => (
                <button
                  key={option}
                  type="button"
                  className="calendar-picker__cell"
                  aria-label={monthName(option)}
                  aria-current={option === markedMonth ? "date" : undefined}
                  data-today={option === monthOf(visitorToday) ? "" : undefined}
                  disabled={!claimable}
                  onClick={() => pickMonth(option)}
                >
                  {short}
                </button>
              ))}
            </div>
          )}

          {view === "years" && (
            <div
              ref={gridRef}
              className="calendar-picker__grid calendar-picker__grid--years"
              role="group"
              aria-label={words.years}
              data-columns={4}
              onKeyDown={moveInGrid}
            >
              {years.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="calendar-picker__cell tabular"
                  aria-current={option === year ? "date" : undefined}
                  data-today={option === Number(visitorToday.slice(0, 4)) ? "" : undefined}
                  onClick={() => {
                    setYear(option);
                    setView("months");
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
