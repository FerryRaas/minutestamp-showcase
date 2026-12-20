import { ChevronLeft, ChevronRight, Grid3x3, Hash, Sparkles, Tag, TrendingUp, type LucideIcon } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DayGrid } from "@/components/day/day-grid";
import { GridInteractions } from "@/components/day/grid-interactions";
import { RollingCount } from "@/components/day/rolling-count";
import { LocalLink } from "@/components/language";
import { occasionMark, type OccasionMark } from "@/lib/certificate/emblem";
import { dayHeader, type DayHeaderCopy, type DayStat } from "@/lib/day/header";
import { adjacentDay } from "@/lib/day/navigation";
import { fill } from "@/lib/i18n/copy";
import { DAY } from "@/lib/i18n/copy/day";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { siteLanguage } from "@/lib/i18n/server";
import { pagePathFor } from "@/lib/occasions/pages";
import { defaultOccasionOn } from "@/lib/occasions/resolve";
import { isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import { getDay } from "@/lib/registry/cached";

function DayStep({ date, label, icon: Icon }: { date: CalendarDate | null; label: string; icon: LucideIcon }) {
  const glyph = <Icon aria-hidden="true" size={16} strokeWidth={1.75} />;
  if (date === null) {
    return (
      <span className="icon-button" aria-hidden="true" data-disabled="">
        {glyph}
      </span>
    );
  }
  return (
    <LocalLink href={`/day/${date}`} scroll={false} aria-label={label} className="icon-button">
      {glyph}
    </LocalLink>
  );
}

function Stat({ icon: Icon, stat, value }: { icon: LucideIcon; stat: DayStat; value?: ReactNode }) {
  return (
    <div className="day-stat">
      <dt className="day-stat__label">
        <Icon aria-hidden="true" size={14} strokeWidth={1.75} />
        {stat.label}
      </dt>
      <dd className="day-stat__value tabular">
        {value ?? stat.value}
        {stat.detail !== null && <small>{stat.detail}</small>}
      </dd>
    </div>
  );
}

/**
 * The day header: the date, its band, occasion and
 * a past date's entry #1 hook as chips, and its facts as stats. A past date has no count.
 */
function OccasionChip({ occasion }: { occasion: OccasionMark }) {
  const path = pagePathFor(occasion.id);
  const content = (
    <>
      {occasion.emblem !== null && (
        // eslint-disable-next-line @next/next/no-img-element -- a data: URI of our own drawing, already the right size
        <img src={occasion.emblem} alt="" width={16} height={16} />
      )}
      {occasion.name}
    </>
  );
  return path === null ? (
    <span className="chip">{content}</span>
  ) : (
    <LocalLink href={path} className="chip chip--link">
      {content}
    </LocalLink>
  );
}

function DayHeading({
  date,
  today,
  header,
  occasion,
  language,
}: {
  date: CalendarDate;
  today: CalendarDate;
  header: DayHeaderCopy;
  occasion: OccasionMark | null;
  language: SiteLanguage;
}) {
  const words = DAY[language].head;
  const chips = header.dateBandLabel !== null || occasion !== null || header.hook !== null;
  return (
    <section className="day-head" aria-labelledby="day-title">
      <div className="day-head__main">
        <h1 id="day-title" className="day-head__title">
          {header.title}
        </h1>
        {chips && (
          <ul className="day-chips">
            {header.dateBandLabel !== null && (
              <li className="chip chip--accent">
                <Sparkles aria-hidden="true" size={13} strokeWidth={1.75} />
                {header.dateBandLabel}
              </li>
            )}
            {occasion !== null && (
              // The occasion's chip opens its page; every default occasion has one.
              <li>
                <OccasionChip occasion={occasion} />
              </li>
            )}
            {header.hook !== null && (
              <li className="chip">
                <Hash aria-hidden="true" size={13} strokeWidth={1.75} />
                {header.hook}
              </li>
            )}
          </ul>
        )}
      </div>

      <dl className="day-stats">
        {header.claimed !== null && <Stat icon={Grid3x3} stat={header.claimed} value={<RollingCount value={Number(header.claimed.value)} />} />}
        <Stat icon={Tag} stat={header.price} />
        {header.nextStep !== null && <Stat icon={TrendingUp} stat={header.nextStep} />}
      </dl>

      {/* The visible counterpart of the arrow keys, for touch screens (settled). */}
      <div className="day-head__steps">
        <DayStep date={adjacentDay(date, -1, today)} label={words.previousDay} icon={ChevronLeft} />
        <DayStep date={adjacentDay(date, 1, today)} label={words.nextDay} icon={ChevronRight} />
      </div>
    </section>
  );
}

/** What the shell shows while the day streams in: the same footprint, every cell dim. */
export async function DaySkeleton() {
  const words = DAY[await siteLanguage()].grid;
  return (
    <>
      <div className="day-head" aria-hidden="true" />
      <section className="grid-card" aria-hidden="true">
        <div className="grid-card__bar" />
        <div className="grid-card__body">
          {/* In the same scroller as the day's grid, so a narrow phone never scrolls the page sideways while it loads. */}
          <div className="grid-scroll">
            <DayGrid cells={null} label={words.loading} />
          </div>
        </div>
      </section>
    </>
  );
}

/** Header, search and grid for one date. `today` decides the wording, never the cache. */
export async function DayBody({ date, today }: { date: CalendarDate; today: CalendarDate }) {
  if (!isClaimableDate(date, today)) notFound();

  const language = await siteLanguage();
  const day = await getDay(date);
  const header = dayHeader({ date, today, claimedCount: day.claimed_count, language });
  const occasion = await occasionMark(defaultOccasionOn(date)?.id ?? null, language);

  return (
    <>
      <DayHeading date={date} today={today} header={header} occasion={occasion} language={language} />
      <GridInteractions date={date} today={today} occasion={occasion}>
        <DayGrid cells={day.cells} label={fill(DAY[language].grid.of, { date: header.title })} />
      </GridInteractions>
    </>
  );
}
