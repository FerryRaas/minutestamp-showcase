"use client";

import { useFinder } from "@/components/home/finder-context";
import { useLanguage } from "@/components/language";
import { HOME } from "@/lib/i18n/copy/home";
import { formatNotation } from "@/lib/notation";

/**
 * `Your time now 2026-09-19 · 09:17 · #558 EDT`, turning with the clock: the present minute
 * where the visitor is, since a minute of the registry is a clock time, not UTC.
 */
export function NowPill() {
  const { now, zone } = useFinder();
  return (
    <p className="now-pill">
      <span className="live-dot" aria-hidden="true" />
      <span>{HOME[useLanguage()].now.label}</span>
      {/* The notation reads left to right in an Arabic line too. */}
      <b className="now-pill__notation tabular" dir="ltr">{now === null ? "" : `${formatNotation(now.date, now.minuteIndex)} ${zone ?? ""}`.trim()}</b>
    </p>
  );
}
