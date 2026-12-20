"use client";

import { useLayoutEffect, useRef } from "react";

// The day's claimed count rolls from the day shown before to this one when the day changes.
// The number is rendered as it is, so it reads correctly before
// scripts run and for anyone who prefers reduced motion; only its text node is animated.

const DURATION_MS = 420;

/** The count last shown, carried from one day's page to the next. */
let lastShown: number | undefined;

export function RollingCount({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const text = ref.current?.firstChild;
    const from = lastShown;
    lastShown = value;
    if (!text || from === undefined || from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - (1 - progress) ** 3;
      text.nodeValue = String(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    text.nodeValue = String(from);
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      text.nodeValue = String(value);
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}
