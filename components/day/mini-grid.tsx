import type { Ref } from "react";

import { MINUTES_PER_DAY } from "@/lib/pricing/minute";
import type { CellStatus } from "@/lib/registry/types";

// A day's 1440 minutes as a small picture, 60 to a row, shrinking with their card: the
// home page's grid card and the entry page's. Shown, not operated, so the
// cells take no pointer and are hidden from screen readers; the card around it says what
// it shows. It keeps no state, so it renders on the server and in the browser alike.

export function MiniGrid({
  statuses,
  activeIndex,
  nowIndex = null,
  cellsRef,
}: {
  /** Each minute's status, or null while the day is still being read. */
  statuses: readonly CellStatus[] | null;
  /** The minute ringed. */
  activeIndex: number | null;
  /** The present minute, marked in --live on today's grid. */
  nowIndex?: number | null;
  cellsRef?: Ref<HTMLDivElement>;
}) {
  return (
    <>
      <div className="mini-grid__ticks tabular" aria-hidden="true">
        <span>:00</span>
        <span>:15</span>
        <span>:30</span>
        <span>:45</span>
      </div>
      <div ref={cellsRef} className="mini-grid__cells" aria-hidden="true">
        {Array.from({ length: MINUTES_PER_DAY }, (_, index) => (
          <span
            key={index}
            className="mini-cell"
            data-status={statuses?.[index] ?? "available"}
            data-active={index === activeIndex ? "" : undefined}
            data-now={index === nowIndex ? "" : undefined}
          />
        ))}
      </div>
      <div className="mini-grid__edge tabular" aria-hidden="true">
        <span>00:00</span>
        <span>12:00</span>
        <span>23:59</span>
      </div>
    </>
  );
}
