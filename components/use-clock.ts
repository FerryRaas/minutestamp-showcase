"use client";

import { useSyncExternalStore } from "react";

import { localMinute, registryToday } from "@/lib/clock";
import { isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// The browser's clock for components that show "now" or "today". Nothing about the
// time is known on the server, so both are null there and while hydrating, and the page
// prerenders without them.

function subscribe(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 1000);
  return () => window.clearInterval(timer);
}

/** Minutes since the epoch: it changes once a minute, which is all the page redraws for. */
const epochMinute = () => Math.floor(Date.now() / 60_000);
const unknownOnServer = () => null;

/** The present minute, turning with the clock; null on the server and while hydrating. */
export function useEpochMinute(): number | null {
  return useSyncExternalStore(subscribe, epochMinute, unknownOnServer);
}

/** Today on the visitor's clock, when it lies in the claimable range; otherwise null. */
export function useLocalToday(): CalendarDate | null {
  const epoch = useEpochMinute();
  if (epoch === null) return null;
  const now = new Date(epoch * 60_000);
  const today = localMinute(now).date;
  return isClaimableDate(today, registryToday(now)) ? today : null;
}
