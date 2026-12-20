import { formatLongDate, formatWeekday } from "@/lib/day/header";
import { parseMinuteQuery } from "@/lib/day/search";
import { FRAME } from "@/lib/i18n/copy/frame";
import { MONTH_NAMES } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { formatNotation } from "@/lib/notation";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { nextOccurrence, occasionTitle } from "@/lib/occasions/resolve";
import type { DatedOccasion, OccasionsConfig } from "@/lib/occasions/types";
import { isDateIn } from "@/lib/pricing/price";
import type { CalendarDate, DateRange } from "@/lib/pricing/types";

// What the command bar understands. Pure: the day
// on show and today are passed in. A query can be a minute of the day on show (a time or an
// ordinal, read exactly as the search box read it), a whole date with or without a minute,
// a day of the month on show, or an occasion by its name or its country. It
// answers in the page's language, and reads a month or an occasion named in either.

export type Command =
  | { readonly kind: "minute"; readonly date: CalendarDate; readonly minuteIndex: number; readonly label: string; readonly detail: string }
  | { readonly kind: "day"; readonly date: CalendarDate; readonly label: string; readonly detail: string }
  | { readonly kind: "occasion"; readonly date: CalendarDate; readonly occasionId: string; readonly label: string; readonly detail: string };

export type CommandContext = {
  /** The date the grid shows, or today off the grid. */
  readonly shownDate: CalendarDate;
  readonly today: CalendarDate;
  /** The dates open today: nothing outside it is offered. */
  readonly range: DateRange;
  /** The page's language, which the results are written in. English if not said. */
  readonly language?: SiteLanguage;
};

/** At most this many occasions are offered for one query. */
const MOST_OCCASIONS = 8;
/** With nothing typed, today is offered and then this many default occasions to come. */
const UPCOMING = 4;

const FIGURES = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
/** `14 March 2027`, `1er mars 2027`, `14 de marzo de 2027`: French writes the first `1er`, Spanish joins with `de`. */
const DAY_MONTH_YEAR = /^(\d{1,2})(?:er)?\s+(?:de\s+)?(\p{L}+)\.?,?\s+(?:de\s+)?(\d{4})$/u;
const MONTH_DAY_YEAR = /^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})$/u;
/** `2027年3月14日`, as Chinese and Japanese write a date; the last 日 may be left off. */
const COUNTED = /^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/u;
const DAY_OF_MONTH = /^\d{1,2}$/;
const ANY_LETTER = /\p{L}/u;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * A word as it is compared. Arabic without diacritics or tatweel, and with the letters people
 * write either way made one, so `اضحى` finds `عيد الأضحى` and `رمضان` finds `رمضان`; since
 * M7.23 Latin letters without their accents, so `noel` finds `Noël` and `fevrier` `février`;
 * full-width figures, letters and spaces as their ASCII ones, as a Chinese or a
 * Japanese keyboard may type them: `２０２７年３月１４日`.
 */
export function comparable(text: string): string {
  return text
    .replace(/[\uff01-\uff5e]/g, (wide) => String.fromCharCode(wide.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, " ")
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\p{Script=Latin}\p{M}*/gu, (letter) => letter.normalize("NFD").replace(/\p{M}/gu, ""));
}

/** Every month's name in every language, as compared. */
const MONTHS = Object.values(MONTH_NAMES).map((names) => names.map(comparable));

/** A month written out in any of the site's languages, whole or by its first three letters or more. */
function monthNumber(word: string): number | null {
  for (const names of MONTHS) {
    const index = names.findIndex((month) => month === word || (word.length >= 3 && month.startsWith(word)));
    if (index >= 0) return index + 1;
  }
  return null;
}

/** A claimable date written `2027-03-14`, `2027/03/14`, `14 March 2027`, `March 14, 2027` or `2027年3月14日`. */
function parseDate(text: string, range: DateRange): CalendarDate | null {
  let parts: [number, number | null, number] | null = null;
  const figures = FIGURES.exec(text);
  const dayFirst = DAY_MONTH_YEAR.exec(text);
  const monthFirst = MONTH_DAY_YEAR.exec(text);
  const counted = COUNTED.exec(text);
  if (figures !== null) parts = [Number(figures[1]), Number(figures[2]), Number(figures[3])];
  else if (counted !== null) parts = [Number(counted[1]), Number(counted[2]), Number(counted[3])];
  else if (dayFirst !== null) parts = [Number(dayFirst[3]), monthNumber(dayFirst[2]), Number(dayFirst[1])];
  else if (monthFirst !== null) parts = [Number(monthFirst[3]), monthNumber(monthFirst[1]), Number(monthFirst[2])];
  if (parts === null || parts[1] === null) return null;
  const date = `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`;
  return isDateIn(date, range) ? date : null;
}

function minuteCommand(date: CalendarDate, minuteIndex: number, language: SiteLanguage): Command {
  return { kind: "minute", date, minuteIndex, label: formatNotation(date, minuteIndex), detail: formatLongDate(date, language) };
}

function dayCommand(date: CalendarDate, detail: string, language: SiteLanguage): Command {
  return { kind: "day", date, label: formatLongDate(date, language), detail };
}

/** Every name the occasion answers to: its own and its country's, in each of the site's languages. */
function occasionNames(occasion: DatedOccasion): string[] {
  const country = occasion.country === null ? null : (COUNTRY_NAMES[occasion.country] ?? null);
  return [...Object.values(occasion.names), ...(country === null ? [] : Object.values(country))].map(comparable);
}

/** How closely a name answers the query: exact, then its start, a word's start, anywhere. */
function closeness(text: string, query: string): number | null {
  if (text === query) return 0;
  if (text.startsWith(query)) return 1;
  if (text.split(/[\s(（]+/).some((word) => word.startsWith(query))) return 2;
  if (text.includes(query)) return 3;
  return null;
}

function occasionCommands(query: string, { today, range, language = "en" }: CommandContext, config: OccasionsConfig): Command[] {
  const matches: { occasion: DatedOccasion; rank: number; date: CalendarDate }[] = [];
  for (const occasion of config.dated) {
    const ranks = occasionNames(occasion)
      .map((name) => closeness(name, query))
      .filter((rank): rank is number => rank !== null);
    if (ranks.length === 0) continue;
    const date = nextOccurrence(occasion, today, config, range);
    if (date !== null) matches.push({ occasion, rank: Math.min(...ranks), date });
  }
  return matches
    .sort((a, b) => a.rank - b.rank || a.date.localeCompare(b.date) || a.occasion.names.en.localeCompare(b.occasion.names.en))
    .slice(0, MOST_OCCASIONS)
    .map(({ occasion, date }) => ({
      kind: "occasion",
      date,
      occasionId: occasion.id,
      label: occasionTitle(occasion, language),
      detail: formatLongDate(date, language),
    }));
}

/** Today, then the default occasions still to come, nearest first. */
function suggestions({ today, range, language = "en" }: CommandContext, config: OccasionsConfig): Command[] {
  const upcoming = config.dated
    .filter((occasion) => occasion.isDefault)
    .map((occasion) => ({ occasion, date: nextOccurrence(occasion, today, config, range) }))
    .filter((entry): entry is { occasion: DatedOccasion; date: CalendarDate } => entry.date !== null && entry.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, UPCOMING)
    .map(({ occasion, date }): Command => ({
      kind: "occasion",
      date,
      occasionId: occasion.id,
      label: occasion.names[language],
      detail: formatLongDate(date, language),
    }));
  return [...(isDateIn(today, range) ? [dayCommand(today, FRAME[language].command.today, language)] : []), ...upcoming];
}

export function commandsFor(query: string, context: CommandContext, config: OccasionsConfig = defaultOccasionsConfig): Command[] {
  const language = context.language ?? "en";
  const text = comparable(query.trim().replace(/\s+/g, " "));
  if (text === "") return suggestions(context, config);

  const date = parseDate(text, context.range);
  if (date !== null) return [dayCommand(date, formatWeekday(date, language), language)];

  // A date followed by a minute: `1987-06-03 14:20`, `14 March 2027 #582`.
  const lastSpace = text.lastIndexOf(" ");
  if (lastSpace > 0) {
    const onDate = parseDate(text.slice(0, lastSpace), context.range);
    const minute = parseMinuteQuery(text.slice(lastSpace + 1));
    if (onDate !== null && minute !== null) return [minuteCommand(onDate, minute, language)];
    if (onDate !== null) return [];
  }

  const commands: Command[] = [];
  const minute = parseMinuteQuery(text);
  if (minute !== null) commands.push(minuteCommand(context.shownDate, minute, language));
  if (DAY_OF_MONTH.test(text)) {
    const day = `${context.shownDate.slice(0, 8)}${pad(Number(text))}`;
    if (isDateIn(day, context.range)) commands.push(dayCommand(day, formatWeekday(day, language), language));
  }
  if (commands.length > 0 || !ANY_LETTER.test(text) || text.length < 2) return commands;

  return occasionCommands(text, context, config);
}
