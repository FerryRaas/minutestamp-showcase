import { ArrowRight, ChevronLeft, Clock, Download, Hash, Languages, Sparkles, TrendingUp } from "lucide-react";
import Image from "next/image";

import { MiniGrid } from "@/components/day/mini-grid";
import { LocalLink } from "@/components/language";
import { CopyLink } from "@/components/minute/copy-link";
import { NearestOpen } from "@/components/minute/nearest-open";
import { ShareButton } from "@/components/minute/share-button";
import { RichText } from "@/components/rich-text";
import { DEFAULT_CERTIFICATE_LANGUAGE, languageName } from "@/lib/certificate/languages";
import { CERTIFICATE_SIZES, certificateFromEntryView, certificatePath, certificateVersion } from "@/lib/certificate/model";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { ENTRY } from "@/lib/i18n/copy/entry";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { nextStepLine, priceReasonParts, stampLine, statusLabel } from "@/lib/minute/copy";
import { momentWords, type Moment } from "@/lib/moments/moments";
import { claimPath, entryPath, formatNotation } from "@/lib/notation";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate, PriceQuote } from "@/lib/pricing/types";
import type { CellStatus, MinuteEntry, MinuteView } from "@/lib/registry/types";

// The entry page body, in the site's look
// from M2c.5: the notation as its title with its status, band, occasion and first-entry
// chips; beside it the certificate of a claimed minute, or the day's grid with the minute
// ringed. The tier badge arrives with Spotlight. In the page's language.

/** The occasion as its chip shows it, and the page that describes it, if it has one. */
export type EntryOccasion = { readonly name: string; readonly coin: string | null; readonly path: string | null };

function ClaimedEntry({ entry, language }: { entry: MinuteEntry; language: SiteLanguage }) {
  const words = ENTRY[language].entry;
  return (
    <section className="entry-card" aria-label={words.label}>
      {/* A name or message may be written right to left; each takes its own direction. */}
      {entry.display_name !== null && (
        <p className="entry-card__name" dir="auto">
          {entry.display_name}
        </p>
      )}
      {entry.message !== null && (
        <blockquote className="entry-card__message" dir="auto">
          “{entry.message}”
        </blockquote>
      )}
      {/* The registrant chose not to show a name. */}
      {entry.name_withheld && <p className="entry-card__withheld">{words.withheld}</p>}
      {/* A name in public can be asked about by anyone who finds it. */}
      {entry.display_name !== null && (
        <LocalLink href={`/privacy?entry=${entry.registry_number}#request`} className="link-arrow entry-card__request">
          {words.request}
        </LocalLink>
      )}
      <p className="entry-card__stamp">{stampLine(entry.stamped_at, language)}</p>
      <dl className="entry-facts">
        <div>
          <dt>
            <Hash aria-hidden="true" size={14} strokeWidth={1.75} />
            {words.registry}
          </dt>
          <dd className="tabular">{entry.registry_number}</dd>
        </div>
        <div>
          <dt>
            <Languages aria-hidden="true" size={14} strokeWidth={1.75} />
            {words.certificate}
          </dt>
          <dd>{languageName(entry.certificate_language, language)}</dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * An available minute's price, one number and its reason; for a date still to come, when
 * it moves next; for a past date nothing is to come, and while none of that date is
 * claimed, the entry #1 hook (settled, from the Archive).
 */
function AvailableMinute({ price, hook, language, today }: { price: PriceQuote; hook: string | null; language: SiteLanguage; today: CalendarDate }) {
  const { amount, reason } = priceReasonParts(price, language);
  const nextStep = nextStepLine(price, language, today);
  return (
    <section className="entry-card" aria-label={ENTRY[language].price.label}>
      <p className="entry-price">
        <span className="entry-price__amount tabular">{amount}</span>
        <span className="entry-price__reason">{reason}</span>
      </p>
      <LocalLink href="/about#prices" className="link-arrow entry-card__why">
        {ENTRY[language].price.why}
        <ArrowRight aria-hidden="true" size={14} strokeWidth={1.75} />
      </LocalLink>
      {nextStep !== null && (
        <p className="entry-card__line">
          <TrendingUp aria-hidden="true" size={15} strokeWidth={1.75} />
          {nextStep}
        </p>
      )}
      {hook !== null && (
        <p className="entry-card__line entry-card__line--hook">
          <Sparkles aria-hidden="true" size={15} strokeWidth={1.75} />
          {hook}
        </p>
      )}
    </section>
  );
}

/**
 * The certificate with its downloads, in the entry's
 * language; one in another language also offers the default language's portrait,
 * named from the configured list.
 */
function Certificate({ view, language }: { view: Extract<MinuteView, { status: "claimed" }>; language: SiteLanguage }) {
  const words = ENTRY[language].certificate;
  const model = certificateFromEntryView(view);
  const version = certificateVersion(model);
  const portrait = certificatePath(model.registryNumber, "portrait", version);
  const instagram = certificatePath(model.registryNumber, "instagram", version);
  const fallback = DEFAULT_CERTIFICATE_LANGUAGE;
  const alsoIn =
    model.language === fallback
      ? null
      : certificatePath(model.registryNumber, "portrait", certificateVersion(certificateFromEntryView(view, fallback)), fallback);

  return (
    <section className="paper-stage" aria-label={words.label}>
      <div className="paper paper--flat">
        {/* eslint-disable-next-line @next/next/no-img-element -- versioned by query string, which next/image would need configured for */}
        <img
          src={portrait}
          alt={fill(words.alt, { number: model.registryNumber })}
          width={CERTIFICATE_SIZES.portrait.width}
          height={CERTIFICATE_SIZES.portrait.height}
          className="paper__image"
        />
      </div>
      <div className="entry-downloads">
        <a href={portrait} download={`${model.registryNumber}.png`} className="btn-secondary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.download}
        </a>
        <a href={instagram} download={`${model.registryNumber}-instagram.png`} className="btn-secondary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.instagram}
        </a>
      </div>
      {alsoIn !== null && (
        <a href={alsoIn} download={`${model.registryNumber}-${fallback}.png`} className="link-arrow entry-downloads__also">
          {fill(words.alsoIn, { language: languageName(fallback, language) })}
          <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
        </a>
      )}
    </section>
  );
}

/** The minute on its day, for a minute with no entry to show yet. */
function OnItsDay({
  view,
  statuses,
  dayHref,
  language,
}: {
  view: MinuteView;
  statuses: readonly CellStatus[];
  dayHref: string;
  language: SiteLanguage;
}) {
  const words = ENTRY[language].day;
  const date = formatLongDate(view.date, language);
  return (
    <section className="grid-card grid-card--raised" aria-label={fill(words.label, { date })}>
      <div className="grid-card__bar">
        <p className="grid-card__title">
          <Clock aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.title}
          <span className="grid-card__date">{fill(words.of, { date })}</span>
        </p>
        <LocalLink href={dayHref} className="link-arrow grid-card__link">
          {words.view}
          <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
        </LocalLink>
      </div>
      <div className="grid-card__body mini-grid">
        <MiniGrid statuses={statuses} activeIndex={view.minute_index} />
      </div>
    </section>
  );
}

export function EntrySkeleton() {
  return <div className="entry-skeleton" aria-hidden="true" />;
}

/**
 * `hook` is the Archive's `You would hold entry #1 of 1440 for 3 June 1987.`, shown while
 * it is true; the finder leads here since the Archive page went into the home page.
 */
export function EntryView({
  view,
  hook,
  statuses,
  occasion,
  bandLabel,
  moment,
  language,
  today,
}: {
  view: MinuteView;
  hook: string | null;
  /** The day's minutes, for the grid beside a minute with no entry. */
  statuses: readonly CellStatus[];
  /** The entry's occasion, or for a minute with no entry its date's default. */
  occasion: EntryOccasion | null;
  bandLabel: string | null;
  /** What the minute is known for, when it is one of the moments. */
  moment: Moment | null;
  language: SiteLanguage;
  /** The registry's today, so a step that comes tomorrow says so. */
  today: CalendarDate;
}) {
  const words = ENTRY[language];
  // The day opens with this minute's popover (settled).
  const dayHref = `/day/${view.date}#${minuteIndexToClock(view.minute_index)}`;
  const firstEntry = view.status === "claimed" && view.entry.is_first_on_date;
  const known = moment === null ? null : momentWords(moment, language);

  return (
    <article className="entry">
      <LocalLink href={dayHref} className="link-arrow entry__back">
        <ChevronLeft aria-hidden="true" size={15} strokeWidth={1.75} />
        {formatLongDate(view.date, language)}
      </LocalLink>

      <header className="entry__head">
        <h1 className="entry__title tabular">{formatNotation(view.date, view.minute_index)}</h1>
        <ul className="day-chips" aria-label={words.about}>
          <li className="chip">
            <span className="status-dot" data-status={view.status} aria-hidden="true" />
            {statusLabel(view.status, language)}
          </li>
          {firstEntry && (
            <li className="chip chip--accent">
              <Sparkles aria-hidden="true" size={13} strokeWidth={1.75} />
              {words.firstEntry}
            </li>
          )}
          {bandLabel !== null && (
            <li className="chip chip--accent">
              <Sparkles aria-hidden="true" size={13} strokeWidth={1.75} />
              {bandLabel}
            </li>
          )}
          {occasion !== null &&
            (occasion.path === null ? (
              <li className="chip">
                {occasion.coin !== null && <Image src={occasion.coin} alt="" width={16} height={16} unoptimized />}
                {occasion.name}
              </li>
            ) : (
              <li>
                <LocalLink href={occasion.path} className="chip chip--link">
                  {occasion.coin !== null && <Image src={occasion.coin} alt="" width={16} height={16} unoptimized />}
                  {occasion.name}
                </LocalLink>
              </li>
            ))}
        </ul>
        {known !== null && (
          <p className="entry__moment">
            <Sparkles aria-hidden="true" size={15} strokeWidth={1.75} />
            <span>
              <RichText text={fill(words.knownFor, { title: known.title, line: known.line })} parts={{ b: (text) => <b>{text}</b> }} />
              {known.clockNote !== null && ` ${known.clockNote}.`}{" "}
              <LocalLink href="/moments">{words.moreMoments}</LocalLink>
            </span>
          </p>
        )}
      </header>

      <div className="entry__layout">
        <div className="entry__main">
          {view.status === "claimed" && <ClaimedEntry entry={view.entry} language={language} />}
          {view.status === "available" && <AvailableMinute price={view.price} hook={hook} language={language} today={today} />}
          {/* Still no price and no claim button (settled); only what the status means. */}
          {view.status === "pending" && (
            <section className="entry-card" aria-label={words.price.status}>
              <p className="entry-card__stamp">{words.pending}</p>
            </section>
          )}

          {/* A minute that cannot be claimed offers the open ones nearest to it. */}
          {view.status !== "available" && <NearestOpen date={view.date} statuses={statuses} minuteIndex={view.minute_index} />}

          <div className="entry__actions">
            {view.status === "available" && (
              <LocalLink href={claimPath(view.date, view.minute_index)} className="btn-primary">
                {words.claim}
                <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
              </LocalLink>
            )}
            <LocalLink href={`/day/${view.date}`} className="btn-secondary">
              {words.other}
            </LocalLink>
            <CopyLink path={entryPath(view.date, view.minute_index)} />
            {/* Where the browser has a share sheet, mostly phones. */}
            <ShareButton path={entryPath(view.date, view.minute_index)} title={formatNotation(view.date, view.minute_index)} />
          </div>
        </div>

        <div className="entry__side">
          {view.status === "claimed" ? (
            <Certificate view={view} language={language} />
          ) : (
            <OnItsDay view={view} statuses={statuses} dayHref={dayHref} language={language} />
          )}
        </div>
      </div>
    </article>
  );
}
