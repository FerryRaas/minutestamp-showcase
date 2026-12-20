"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

import { useEpochMinute } from "@/components/use-clock";
import { localMinute, registryToday, zoneLabel } from "@/lib/clock";
import type { CalendarDate } from "@/lib/pricing/types";

// The home page's finder state: the minute on
// show, which is the present one until the visitor chooses another. The form, the grid
// card, the pill of the present minute and the price steps all read it. Nothing about the
// time is known on the server, so none of it is prerendered. The present
// minute is the visitor's own, on their clock; prices are reckoned from the registry's today.

export type Choice = { readonly date: CalendarDate; readonly minuteIndex: number };

type FinderState = {
  /** The present minute on the visitor's clock; null until the page runs in the browser. */
  readonly now: Choice | null;
  /** The visitor's zone, briefly: `EDT`, `GMT+3`. */
  readonly zone: string | null;
  /** The registry's today, Anywhere on Earth, which every price is reckoned from. */
  readonly today: CalendarDate | null;
  /** The minute on show. */
  readonly selection: Choice | null;
  /** Still following the present minute, since nothing was chosen. */
  readonly following: boolean;
  readonly choose: (choice: Choice) => void;
};

const FinderContext = createContext<FinderState | null>(null);

export function FinderProvider({ children }: { children: ReactNode }) {
  const epoch = useEpochMinute();
  const [chosen, setChosen] = useState<Choice | null>(null);
  const value = useMemo<FinderState>(() => {
    const moment = epoch === null ? null : new Date(epoch * 60_000);
    const now = moment === null ? null : localMinute(moment);
    return {
      now,
      zone: moment === null ? null : zoneLabel(moment),
      today: moment === null ? null : registryToday(moment),
      selection: chosen ?? now,
      following: chosen === null,
      choose: setChosen,
    };
  }, [epoch, chosen]);
  return <FinderContext value={value}>{children}</FinderContext>;
}

export function useFinder(): FinderState {
  const state = use(FinderContext);
  if (state === null) throw new Error("useFinder needs a FinderProvider above it");
  return state;
}
