"use client";

import { useEffect, useRef, type RefObject } from "react";

// The day strip slides: the mouse
// wheel turns it sideways and hands the page its scroll back at either end, a mouse drags
// it and lets it coast, and a finger swipes it with the browser's own scrolling. Its edges
// fade where more days lie beyond them, and the selected day eases to the centre.
//
// An Arabic page runs the strip right to left. A browser then counts its scroll
// from the right: 0 at the first day, falling below 0 towards the last. Everything here
// works in that physical count, so dragging, coasting and centring are the same code both
// ways round; only the range, and which way a wheel's turn goes, depend on the direction.

/** How much of the remaining distance the strip covers each frame as it eases. */
const EASE_PER_FRAME = 0.16;
/** A press that moves further than this is a drag, not a pick. */
const DRAG_THRESHOLD_PX = 4;
/** How far a release carries on, per pixel-per-millisecond of speed. */
const COAST_MS = 260;

type Strip = {
  glideTo: (x: number, instant?: boolean) => void;
  centre: (instant: boolean) => void;
};

/**
 * `centreKey` names what the strip shows and which day is selected; whenever it changes,
 * the strip moves to put that day in the middle.
 */
export function useSlidingStrip(ref: RefObject<HTMLElement | null>, centreKey: string) {
  const api = useRef<Strip | null>(null);

  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const rtl = () => getComputedStyle(strip).direction === "rtl";

    const maxScroll = () => strip.scrollWidth - strip.clientWidth;
    /** The scroll positions the strip can take, left to right. */
    const range = () => (rtl() ? { low: -maxScroll(), high: 0 } : { low: 0, high: maxScroll() });
    const clamp = (x: number) => {
      const { low, high } = range();
      return Math.max(low, Math.min(high, x));
    };

    // The fades are drawn left to right (globals.css), whichever way the days run.
    function fades() {
      if (!strip) return;
      const { low, high } = range();
      strip.style.setProperty("--fade-start", strip.scrollLeft > low + 2 ? "2rem" : "0px");
      strip.style.setProperty("--fade-end", strip.scrollLeft < high - 2 ? "2rem" : "0px");
    }

    const glide = { target: 0, position: 0, frame: 0 };
    function stopGlide() {
      cancelAnimationFrame(glide.frame);
      glide.frame = 0;
    }
    function glideTo(x: number, instant = false) {
      glide.target = clamp(x);
      if (instant || reduced.matches || !strip) {
        stopGlide();
        if (strip) strip.scrollLeft = glide.target;
        fades();
        return;
      }
      if (glide.frame) return;
      glide.position = strip.scrollLeft;
      const step = () => {
        glide.position += (glide.target - glide.position) * EASE_PER_FRAME;
        if (Math.abs(glide.target - glide.position) < 0.5) glide.position = glide.target;
        strip.scrollLeft = glide.position;
        fades();
        glide.frame = glide.position === glide.target ? 0 : requestAnimationFrame(step);
      };
      glide.frame = requestAnimationFrame(step);
    }

    // The selected day to the centre, or the month's first days if it is not in the month shown.
    function centre(instant: boolean) {
      const day = strip?.querySelector<HTMLElement>('[aria-current="date"]');
      if (!strip || !day) {
        glideTo(0, true);
        return;
      }
      const stripBox = strip.getBoundingClientRect();
      const dayBox = day.getBoundingClientRect();
      glideTo(strip.scrollLeft + dayBox.left + dayBox.width / 2 - (stripBox.left + stripBox.width / 2), instant);
    }

    function onWheel(event: WheelEvent) {
      // A sideways turn moves the strip the way it points; a wheel turned down moves on
      // through the days, which on an Arabic page is to the left.
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const along = sideways || !rtl() ? 1 : -1;
      const delta = (sideways ? event.deltaX : event.deltaY) * along * (event.deltaMode === 1 ? 32 : 1);
      const from = glide.frame ? glide.target : (strip?.scrollLeft ?? 0);
      const to = clamp(from + delta);
      if (to === from) return;
      event.preventDefault();
      glideTo(to);
    }

    const drag = { pointer: null as number | null, startX: 0, startLeft: 0, moved: false, lastX: 0, lastTime: 0, velocity: 0, suppressClick: false };
    function onPointerDown(event: PointerEvent) {
      if (event.pointerType !== "mouse" || event.button !== 0 || !strip) return;
      stopGlide();
      Object.assign(drag, { pointer: event.pointerId, startX: event.clientX, startLeft: strip.scrollLeft, moved: false, lastX: event.clientX, lastTime: performance.now(), velocity: 0 });
    }
    function onPointerMove(event: PointerEvent) {
      if (drag.pointer !== event.pointerId || !strip) return;
      const dx = event.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) > DRAG_THRESHOLD_PX) {
        drag.moved = true;
        strip.setPointerCapture(event.pointerId);
        strip.dataset.dragging = "";
      }
      if (!drag.moved) return;
      strip.scrollLeft = drag.startLeft - dx;
      const now = performance.now();
      drag.velocity = drag.velocity * 0.4 + ((event.clientX - drag.lastX) / Math.max(1, now - drag.lastTime)) * 0.6;
      drag.lastX = event.clientX;
      drag.lastTime = now;
      fades();
    }
    function onPointerEnd(event: PointerEvent) {
      if (drag.pointer !== event.pointerId || !strip) return;
      drag.pointer = null;
      if (!drag.moved) return;
      delete strip.dataset.dragging;
      drag.suppressClick = true;
      window.setTimeout(() => (drag.suppressClick = false), 60);
      // A release still in motion carries on, slowing to rest.
      const coasting = performance.now() - drag.lastTime < 80 ? drag.velocity : 0;
      glideTo(strip.scrollLeft - coasting * COAST_MS);
    }
    // A press that ended a drag must not also pick the day under it.
    function onClickCapture(event: MouseEvent) {
      if (!drag.suppressClick) return;
      drag.suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
    function onScroll() {
      if (!glide.frame) fades();
    }

    strip.addEventListener("wheel", onWheel, { passive: false });
    strip.addEventListener("pointerdown", onPointerDown);
    strip.addEventListener("pointermove", onPointerMove);
    strip.addEventListener("pointerup", onPointerEnd);
    strip.addEventListener("pointercancel", onPointerEnd);
    strip.addEventListener("click", onClickCapture, { capture: true });
    strip.addEventListener("scroll", onScroll, { passive: true });
    // Rotation, a resize, or fonts arriving change the strip's width: re-centre at once.
    const observer = new ResizeObserver(() => centre(true));
    observer.observe(strip);
    api.current = { glideTo, centre };

    return () => {
      stopGlide();
      observer.disconnect();
      strip.removeEventListener("wheel", onWheel);
      strip.removeEventListener("pointerdown", onPointerDown);
      strip.removeEventListener("pointermove", onPointerMove);
      strip.removeEventListener("pointerup", onPointerEnd);
      strip.removeEventListener("pointercancel", onPointerEnd);
      strip.removeEventListener("click", onClickCapture, { capture: true });
      strip.removeEventListener("scroll", onScroll);
      api.current = null;
    };
  }, [ref]);

  // A newly selected day eases to the centre; the first one is simply placed there.
  const placed = useRef(false);
  useEffect(() => {
    api.current?.centre(!placed.current);
    placed.current = true;
  }, [centreKey]);
}
