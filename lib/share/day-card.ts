import { hanFormsOfLanguage } from "@/lib/certificate/text/han";
import { createHash } from "node:crypto";

import { toPng, type Composition } from "@/lib/certificate/render";
import type { Span } from "@/lib/certificate/text/layout";
import { dateBandLabel, dayHeader, formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { DAY } from "@/lib/i18n/copy/day";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGE_DIRECTION, SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";
import { defaultOccasionOn, occasionTitle } from "@/lib/occasions/resolve";
import type { CalendarDate } from "@/lib/pricing/types";
import { parseDateParam } from "@/lib/registry/params";
import type { DayView } from "@/lib/registry/types";
import { SHARE_CARD_SIZE, composeGridCard } from "@/lib/share/card";
import { loadSharePalette, type SharePalette } from "@/lib/share/palette";

// A day's link preview: what a chat shows for `/day/2027-03-14`.
// The day's own grid, lit where it is claimed and ringed where a claim is pending, under its
// date, its occasion and the day header's count, which today and later dates carry and past
// dates do not (invariant 6 keeps it to the day). In each of the site's
// languages: `2027-03-14.png` in English, `2027-03-14.ar.png` in Arabic, its grid mirrored.

export const DAY_CARD_SIZE = SHARE_CARD_SIZE;

/** Bump when the drawing or its colours change, so every preview moves to a new address. */
const DAY_CARD_VERSION = 1;

export type DayCardModel = {
  readonly date: CalendarDate;
  readonly language: SiteLanguage;
  /** `14 March 2027` */
  readonly title: string;
  /** The date's occasion, or its step when none falls on it (`Marquee date`), or nothing. */
  readonly label: string | null;
  readonly labelIsOccasion: boolean;
  /** The day header's count, or a past date's entry #1 hook while it holds, or nothing. */
  readonly tally: string | null;
  readonly claimed: readonly number[];
  readonly pending: readonly number[];
  readonly alt: string;
};

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function dayCardModel(date: CalendarDate, day: DayView, today: CalendarDate, language: SiteLanguage = DEFAULT_SITE_LANGUAGE): DayCardModel {
  const occasion = defaultOccasionOn(date);
  const { tally } = dayHeader({ date, today, claimedCount: day.claimed_count, language });
  const title = formatLongDate(date, language);
  return {
    date,
    language,
    title,
    label: occasion === null ? dateBandLabel(date, language) : occasionTitle(occasion, language),
    labelIsOccasion: occasion !== null,
    tally: tally === null ? null : capitalized(tally),
    claimed: day.cells.filter((cell) => cell.status === "claimed").map((cell) => cell.minute_index),
    pending: day.cells.filter((cell) => cell.status === "pending").map((cell) => cell.minute_index),
    alt: fill(DAY[language].card.alt, { date: title }),
  };
}

export function dayCardVersion(model: DayCardModel): string {
  const drawn = [DAY_CARD_VERSION, model.title, model.label, model.tally, model.claimed, model.pending];
  return createHash("sha256").update(JSON.stringify(drawn)).digest("hex").slice(0, 10);
}

export function dayCardPath(model: DayCardModel): string {
  const suffix = model.language === DEFAULT_SITE_LANGUAGE ? "" : `.${model.language}`;
  return `/api/day-card/${model.date}${suffix}.png?v=${dayCardVersion(model)}`;
}

const DAY_CARD_FILE = /^(\d{4}-\d{2}-\d{2})(?:\.([a-z]{2}))?\.png$/;

/** The date and language a file of this address draws, or null for no such file. */
export function parseDayCardFile(file: string, today: CalendarDate): { date: CalendarDate; language: SiteLanguage } | null {
  const match = DAY_CARD_FILE.exec(file);
  if (match === null) return null;
  const language = match[2] === undefined ? DEFAULT_SITE_LANGUAGE : SITE_LANGUAGES.find((known) => known !== DEFAULT_SITE_LANGUAGE && known === match[2]);
  const date = parseDateParam(match[1], today);
  return date.ok && language !== undefined ? { date: date.value, language } : null;
}

/** The occasion or step, then the count, on the line under the date. */
function detailOf(model: DayCardModel, palette: SharePalette): Span[] | null {
  const parts: Span[] = [];
  if (model.label !== null) parts.push({ text: model.label, weight: "bold", color: model.labelIsOccasion ? palette.accent : palette.dim });
  if (model.label !== null && model.tally !== null) parts.push({ text: " · " });
  if (model.tally !== null) parts.push({ text: model.tally });
  return parts.length === 0 ? null : parts;
}

export async function composeDayCard(model: DayCardModel, palette: SharePalette): Promise<Composition> {
  const direction = SITE_LANGUAGE_DIRECTION[model.language];
  return composeGridCard(
    {
      title: model.title,
      detail: detailOf(model, palette),
      detailDirection: direction,
      direction,
      claimed: model.claimed,
      pending: model.pending,
      han: hanFormsOfLanguage(model.language),
    },
    palette,
  );
}

export async function renderDayCard(model: DayCardModel): Promise<ArrayBuffer> {
  return toPng(await composeDayCard(model, await loadSharePalette()));
}
