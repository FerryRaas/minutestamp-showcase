"use client";

import { ArrowRight, ImageUp, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

import { useFinder } from "@/components/home/finder-context";
import { useLanguage, useLocalPath } from "@/components/language";
import { TodayLink } from "@/components/today-link";
import { useEpochMinute } from "@/components/use-clock";
import { registryToday } from "@/lib/clock";
import { parseFinderChoice, parseFinderTime } from "@/lib/home/finder";
import { PHOTO_HEAD_BYTES, photoMinute } from "@/lib/home/photo-time";
import { HOME } from "@/lib/i18n/copy/home";
import { entryPath } from "@/lib/notation";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { claimableRange } from "@/lib/pricing/price";

// "Find your minute": a date, a typed 24-hour
// time, and "I do not know the exact minute". Every readable change shows on the grid card
// at once; See this minute opens the minute's entry page. Without scripts the form still
// works: `/archive` reads the same fields and redirects.

type Draft = { readonly date: string; readonly time: string; readonly hourOnly: boolean };
type FieldError = { readonly field: "date" | "time"; readonly message: string };

const { start } = defaultPricingConfig.claimable_range;

export function FinderForm() {
  const router = useRouter();
  const language = useLanguage();
  const localPath = useLocalPath();
  const words = HOME[language].finder;
  const id = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const { selection, following, choose } = useFinder();
  // The range ends where the registry's today puts it. The page prerenders without
  // a clock, so the field has no upper bound until the browser says what day it is.
  const epoch = useEpochMinute();
  const end = epoch === null ? undefined : claimableRange(registryToday(new Date(epoch * 60_000))).end;
  // Untouched, the fields show the minute on show; once edited, what was typed.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<FieldError | null>(null);

  const shown: Draft =
    draft ??
    (selection === null
      ? { date: "", time: "", hourOnly: false }
      : { date: selection.date, time: minuteIndexToClock(selection.minuteIndex), hourOnly: false });

  function update(next: Draft) {
    setDraft(next);
    setError(null);
    const choice = parseFinderChoice(next, registryToday(), language);
    if (choice.ok) choose({ date: choice.date, minuteIndex: choice.minuteIndex });
  }

  function toggleHourOnly(hourOnly: boolean) {
    const minute = parseFinderTime(shown.time, shown.hourOnly);
    const hour = minute === null ? null : String(Math.floor(minute / 60)).padStart(2, "0");
    update({ ...shown, hourOnly, time: hour === null ? "" : hourOnly ? hour : `${hour}:00` });
  }

  // The minute a photo was taken, read here and nowhere else: the file is not sent anywhere.
  async function readPhoto(file: File | undefined) {
    if (file === undefined) return;
    const taken = photoMinute(await file.slice(0, PHOTO_HEAD_BYTES).arrayBuffer());
    if (taken === null) {
      setError({ field: "date", message: words.photoNone });
      return;
    }
    update({ date: taken.date, time: taken.time, hourOnly: false });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choice = parseFinderChoice(shown, registryToday(), language);
    if (!choice.ok) {
      setError({ field: choice.field, message: choice.message });
      (choice.field === "date" ? dateRef : timeRef).current?.focus();
      return;
    }
    router.push(localPath(entryPath(choice.date, choice.minuteIndex)));
  }

  const errorId = `${id}-error`;
  const zoneId = `${id}-zone`;
  return (
    <form id="find" className="finder" action={localPath("/archive")} method="get" noValidate onSubmit={onSubmit}>
      <div className="finder__head">
        <h2 className="finder__title">
          <Search aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.title}
        </h2>
        {following && selection !== null && (
          <p className="finder__now">
            <span className="live-dot" aria-hidden="true" />
            {words.following}
          </p>
        )}
      </div>

      <div className="finder__fields">
        <div className="field">
          <label htmlFor={`${id}-date`} className="field__label">
            {words.date}
          </label>
          <input
            ref={dateRef}
            id={`${id}-date`}
            name="date"
            type="date"
            min={start}
            max={end}
            className="field__input"
            value={shown.date}
            aria-invalid={error?.field === "date" || undefined}
            aria-describedby={error?.field === "date" ? errorId : undefined}
            onChange={(event) => update({ ...shown, date: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-time`} className="field__label">
            {shown.hourOnly ? words.hour : words.time}
          </label>
          <input
            ref={timeRef}
            id={`${id}-time`}
            name="time"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder={shown.hourOnly ? words.hourPlaceholder : words.timePlaceholder}
            className="field__input"
            // Times are written left to right in every language.
            dir="ltr"
            value={shown.time}
            aria-invalid={error?.field === "time" || undefined}
            aria-describedby={[error?.field === "time" ? errorId : null, zoneId].filter((id) => id !== null).join(" ")}
            onChange={(event) => update({ ...shown, time: event.target.value })}
          />
          {/* The question everyone asks of a time; /about answers it in full. */}
          <p id={zoneId} className="field__hint">
            {words.zone}
          </p>
        </div>
        <button type="submit" className="btn-primary finder__go">
          {words.go}
          <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </button>
      </div>

      <label className="finder__unknown">
        <input type="checkbox" name="unknown" checked={shown.hourOnly} onChange={(event) => toggleHourOnly(event.target.checked)} />
        {words.unknown}
      </label>

      <div className="finder__photo">
        <label className="link-arrow">
          <ImageUp aria-hidden="true" size={15} strokeWidth={1.75} />
          {words.photo}
          <input
            type="file"
            accept="image/jpeg,image/heic,image/heif"
            className="sr-only"
            onChange={(event) => {
              void readPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <span className="field__hint">{words.photoNote}</span>
      </div>

      {error !== null && (
        <p id={errorId} className="finder__error" role="alert">
          {error.message}
        </p>
      )}

      <TodayLink className="link-arrow finder__browse">
        {words.browse}
        <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
      </TodayLink>
    </form>
  );
}
