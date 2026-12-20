import type { DayCell } from "@/lib/registry/types";

// The brand spec, "The day grid is the brand": one date as 1440 cells, rows are hours.
// 60 columns on wide screens; on narrow ones 12 columns, so each hour takes five rows
// and its label stays in view while they scroll. Plain elements
// and CSS only, so the grid costs nothing per cell at runtime. A pending cell is not drawn
// as a claimed one: a checkout holds it and it cannot be taken, but it is not paid
// for, so it wears a ring where a claimed cell is filled.

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const QUARTER_TICKS = ["00", "15", "30", "45"];

export function DayGrid({ cells, label }: { cells: readonly DayCell[] | null; label: string }) {
  return (
    <div className="day-grid" role="img" aria-label={label}>
      <div className="day-grid__ticks tabular" aria-hidden="true">
        {QUARTER_TICKS.map((tick) => (
          <span key={tick} className="day-grid__tick">
            {tick}
          </span>
        ))}
      </div>

      {HOURS.map((hour) => (
        <div key={hour} className="day-grid__hour" aria-hidden="true">
          <span className="day-grid__label tabular">{String(hour).padStart(2, "0")}</span>
          <div className="day-grid__cells">
            {Array.from({ length: 60 }, (_, minute) => {
              const minuteIndex = hour * 60 + minute;
              const status = cells?.[minuteIndex]?.status;
              return (
                <span
                  key={minuteIndex}
                  className="cell"
                  data-status={status === undefined || status === "available" ? undefined : status}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
