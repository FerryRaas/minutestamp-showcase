import { ArrowRight, ArrowUpRight, CalendarDays, Flag, Stamp, Tag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { OccasionDatePicker } from "@/components/occasions/occasion-date-picker";
import { registryToday } from "@/lib/clock";
import { dateBandLabel, formatDollars, formatLongDate, formatWeekday } from "@/lib/day/header";
import { fill, ltr } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { nationalDayName } from "@/lib/occasions/national-day-names";
import type { PageCopy } from "@/lib/occasions/page-copy";
import { byDecade, occasionYears, whenItFalls } from "@/lib/occasions/pages";
import { nextOccurrence } from "@/lib/occasions/resolve";
import { claimableRange, price } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import type { DatedOccasion } from "@/lib/occasions/types";

// The pieces of an occasion's page and a country's:
// the names, the next time it falls with what a minute of it costs, every year
// open, and the occasions near it. What depends on today streams in; the rest is built once.
// In each of the site's languages: a part that streams reads the page's own, and
// a list is handed its words and its links already in it.

/** How an occasion is marked in a list or a heading: its coin, or a country's flag colours. */
export type OccasionMark = { readonly coin: string | null } | { readonly colours: readonly string[] };

/** A flag's colours as dots, most of the flag first: a palette, never a flag drawn. */
export function FlagDots({ colours }: { colours: readonly string[] }) {
  return (
    <span className="flag-dots" aria-hidden="true">
      {colours.map((colour, index) => (
        <span key={index} style={{ background: colour }} />
      ))}
    </span>
  );
}

/** A heading's mark loads at once; a list's, as it scrolls into view. */
function Mark({ mark, size, lazy = true }: { mark: OccasionMark; size: number; lazy?: boolean }) {
  if ("colours" in mark) return <FlagDots colours={mark.colours} />;
  if (mark.coin !== null) {
    return <Image src={mark.coin} alt="" width={size} height={size} unoptimized loading={lazy ? "lazy" : "eager"} className="occasion-coin" />;
  }
  return (
    <span className="occasion-coin occasion-coin--plain" style={{ width: size, height: size }} aria-hidden="true">
      <Stamp size={14} strokeWidth={1.75} />
    </span>
  );
}

export function OccasionHead({ copy, mark }: { copy: PageCopy; mark: OccasionMark }) {
  return (
    <header className="occasion-head">
      <p className="eyebrow">
        <Mark mark={mark} size={18} lazy={false} />
        {copy.eyebrow}
      </p>
      <h1 className="doc-page__title">{copy.heading}</h1>
      <p className="doc-page__lede occasion-head__lede">{copy.lede}</p>
    </header>
  );
}

/** Where the day's next date and its price wait for the clock. */
function NextSkeleton() {
  return <div className="occasion-next occasion-next--waiting" aria-hidden="true" />;
}

/** The next time it falls, or today, or the last time when no later one is open; and a minute's price. */
export function NextOccurrence({ occasion }: { occasion: DatedOccasion }) {
  return (
    <Suspense fallback={<NextSkeleton />}>
      <NextOccurrenceCard occasion={occasion} />
    </Suspense>
  );
}

async function NextOccurrenceCard({ occasion }: { occasion: DatedOccasion }) {
  await connection();
  const language = await siteLanguage();
  const words = OCCASIONS[language].next;
  const today = registryToday();
  const date = nextOccurrence(occasion, today, defaultOccasionsConfig, claimableRange(today));
  if (date === null) return null;
  const when = date === today ? words.today : date > today ? words.next : words.last;
  const band = dateBandLabel(date, language);
  const long = formatLongDate(date, language);
  return (
    <section className="occasion-next" aria-label={`${when}: ${long}`}>
      <p className="occasion-next__label">
        {when} · {formatWeekday(date, language)}
      </p>
      <p className="occasion-next__date">{long}</p>
      <p className="occasion-next__price">
        <Tag aria-hidden="true" size={14} strokeWidth={1.75} />
        {words.price}
        <b className="tabular" dir="ltr">
          {formatDollars(price(date, 0, today).cents)}
        </b>
        {band !== null && <span className="chip">{band}</span>}
      </p>
      <Link href={linkPath(language, `/day/${date}`)} className="btn-primary occasion-next__open">
        {fill(words.open, { date: long })}
        <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
      </Link>
    </section>
  );
}

/** For an occasion with no date the registry knows: the date picker, opening on today. */
export function ChooseTheDate({ note, language }: { note: string; language: SiteLanguage }) {
  const words = OCCASIONS[language].next;
  return (
    <section className="occasion-next" aria-label={words.choose}>
      <p className="occasion-next__label">{words.anyDate}</p>
      <p className="occasion-next__note">{note}</p>
      <Suspense fallback={<span className="btn-primary occasion-next__open" aria-hidden="true" />}>
        <PickerOnToday />
      </Suspense>
    </section>
  );
}

async function PickerOnToday() {
  await connection();
  return <OccasionDatePicker today={registryToday()} />;
}

/** `2020s`; in Arabic, which has no such word, `2020–2029`; `années 2020`, `años 2020`. */
const DECADE_LABEL: Readonly<Record<SiteLanguage, (decade: number) => string>> = {
  en: (decade) => `${decade}s`,
  ar: (decade) => ltr(`${decade}–${decade + 9}`),
  fr: (decade) => `années ${decade}`,
  es: (decade) => `años ${decade}`,
  zh: (decade) => `${decade}年代`,
  ja: (decade) => `${decade}年代`,
};

/**
 * Every year open that it falls in, by decade, the newest first: the owner's "another year".
 * Titled `Another year`, or on a country's page with more days than one, after its name.
 */
export function OccasionYears({ occasion, name, language }: { occasion: DatedOccasion; name?: string; language: SiteLanguage }) {
  const words = OCCASIONS[language].years;
  return (
    <section className="occasion-section" aria-labelledby="years-title">
      <h2 id="years-title" className="doc-section__title">
        <CalendarDays aria-hidden="true" size={18} strokeWidth={1.75} />
        {name === undefined ? words.title : fill(words.titleOf, { name })}
      </h2>
      <p className="doc-section__text">{words.text}</p>
      <Suspense fallback={<div className="decades decades--waiting" aria-hidden="true" />}>
        <Decades occasion={occasion} />
      </Suspense>
    </section>
  );
}

async function Decades({ occasion }: { occasion: DatedOccasion }) {
  await connection();
  const language = await siteLanguage();
  const decades = byDecade(occasionYears(occasion, claimableRange(registryToday())));
  return (
    <dl className="decades">
      {decades.map(({ decade, dates }) => (
        <div key={decade} className="decade">
          <dt className="decade__label tabular">{DECADE_LABEL[language](decade)}</dt>
          <dd>
            <ul className="decade__years">
              {dates.map((date) => (
                <li key={date}>
                  <Link href={linkPath(language, `/day/${date}`)} className="year-link tabular" aria-label={formatLongDate(date, language)}>
                    {date.slice(0, 4)}
                  </Link>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A country's other days: each with when it falls and its next date. */
export function AlsoMarked({ days, language }: { days: readonly DatedOccasion[]; language: SiteLanguage }) {
  return (
    <section className="occasion-section" aria-labelledby="also-title">
      <h2 id="also-title" className="doc-section__title">
        <Flag aria-hidden="true" size={18} strokeWidth={1.75} />
        {OCCASIONS[language].also.title}
      </h2>
      <ul className="occasion-also">
        {days.map((day) => (
          <li key={day.id} className="occasion-also__day">
            <span className="occasion-also__name">{nationalDayName(day, language)}</span>
            <span className="occasion-also__when">{whenItFalls(day, language)}</span>
            <Suspense fallback={<span className="occasion-also__next" aria-hidden="true" />}>
              <AlsoNext day={day} />
            </Suspense>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function AlsoNext({ day }: { day: DatedOccasion }) {
  await connection();
  const language = await siteLanguage();
  const words = OCCASIONS[language].also;
  const today = registryToday();
  const date: CalendarDate | null = nextOccurrence(day, today, defaultOccasionsConfig, claimableRange(today));
  if (date === null) return null;
  return (
    <Link href={linkPath(language, `/day/${date}`)} className="link-arrow occasion-also__next">
      {fill(date >= today ? words.next : words.last, { date: formatLongDate(date, language) })}
      <ArrowRight aria-hidden="true" size={14} strokeWidth={1.75} />
    </Link>
  );
}

export type OccasionLink = {
  /** Already in the page's language. */
  readonly path: string;
  readonly name: string;
  readonly detail: string;
  readonly mark: OccasionMark;
};

/** A list of occasions or countries, each a row that opens its page. */
export function OccasionList({ links, label }: { links: readonly OccasionLink[]; label: string }) {
  return (
    <ul className="occasion-list" aria-label={label}>
      {links.map((link) => (
        <li key={link.path}>
          <Link href={link.path} className="occasion-row">
            <span className="occasion-row__mark">
              <Mark mark={link.mark} size={28} />
            </span>
            <span className="occasion-row__text">
              <span className="occasion-row__name">{link.name}</span>
              <span className="occasion-row__detail">{link.detail}</span>
            </span>
            <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.75} className="occasion-row__arrow" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OccasionSection({ id, title, icon, text, children }: { id: string; title: string; icon: ReactNode; text?: string; children: ReactNode }) {
  return (
    <section className="occasion-section" aria-labelledby={id}>
      <h2 id={id} className="doc-section__title">
        {icon}
        {title}
      </h2>
      {text !== undefined && <p className="doc-section__text">{text}</p>}
      {children}
    </section>
  );
}
