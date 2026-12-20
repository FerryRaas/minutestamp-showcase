import { formatDollars, formatLongDate } from "@/lib/day/header";
import { fill, listComma, ltr, plural } from "@/lib/i18n/copy";
import { ABOUT } from "@/lib/i18n/copy/about";
import { ENTRY } from "@/lib/i18n/copy/entry";
import { HOME } from "@/lib/i18n/copy/home";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { localePath } from "@/lib/i18n/paths";
import { momentAt, momentWords } from "@/lib/moments/moments";
import { entryPath, formatNotation } from "@/lib/notation";
import { addDays, daysBetween } from "@/lib/pricing/date";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate, DateBand, MinuteBand, PriceQuote, ProximityBand } from "@/lib/pricing/types";
import { publicName, type ClaimRecord } from "@/lib/registry/source";
import type { CellStatus } from "@/lib/registry/types";

// The words of the entry page. Pure, so every wording is tested. Since
// M7.22 in each of the site's languages; a function not told one speaks English.

const MINUTE_BAND_NAMES: Readonly<Record<SiteLanguage, Record<MinuteBand, string>>> = {
  en: { standard: "Standard minute", hour_mark: "Hour mark", pattern: "Pattern minute", signature: "Signature minute" },
  ar: { standard: "دقيقة عادية", hour_mark: "رأس ساعة", pattern: "دقيقة مميزة الأرقام", signature: "دقيقة فارقة" },
  fr: { standard: "Minute ordinaire", hour_mark: "Heure pile", pattern: "Minute à motif", signature: "Minute emblématique" },
  es: { standard: "Minuto corriente", hour_mark: "Hora en punto", pattern: "Minuto con patrón", signature: "Minuto emblemático" },
  zh: { standard: "普通分钟", hour_mark: "整点", pattern: "数字规律分钟", signature: "标志性分钟" },
  ja: { standard: "通常の分", hour_mark: "正時", pattern: "並び数字の分", signature: "象徴的な分" },
};

/** `Pattern minute`: a minute band as the site names it. */
export function minuteBandName(band: MinuteBand, language: SiteLanguage = "en"): string {
  return MINUTE_BAND_NAMES[language][band];
}

/** Display copy of the glide: Catalogue reads "Open". */
const STEP_NAMES: Readonly<Record<SiteLanguage, Record<ProximityBand, string>>> = {
  en: { catalogue: "Open", approaching: "Approaching", imminent: "Imminent", archive: "Archive" },
  ar: { catalogue: "مفتوح", approaching: "يقترب", imminent: "وشيك", archive: "الأرشيف" },
  fr: { catalogue: "Ouvert", approaching: "Proche", imminent: "Imminent", archive: "Archives" },
  es: { catalogue: "Abierto", approaching: "Próximo", imminent: "Inminente", archive: "Archivo" },
  zh: { catalogue: "开放", approaching: "临近", imminent: "迫近", archive: "档案" },
  ja: { catalogue: "受付中", approaching: "間近", imminent: "直前", archive: "アーカイブ" },
};

/** `Open`, `Approaching`, `Imminent`, `Archive`: a step of the glide as the site names it. */
export function stepName(band: ProximityBand, language: SiteLanguage = "en"): string {
  return STEP_NAMES[language][band];
}

const STATUS_LABELS: Readonly<Record<SiteLanguage, Record<CellStatus, string>>> = {
  en: { available: "Available", pending: "Being claimed", claimed: "Claimed" },
  ar: { available: "متاحة", pending: "يجري تسجيلها", claimed: "مسجّلة" },
  fr: { available: "Disponible", pending: "En cours d'enregistrement", claimed: "Enregistrée" },
  es: { available: "Disponible", pending: "En proceso de registro", claimed: "Registrado" },
  zh: { available: "可登记", pending: "登记中", claimed: "已登记" },
  ja: { available: "登録可能", pending: "登録手続き中", claimed: "登録済み" },
};

export function statusLabel(status: CellStatus, language: SiteLanguage = "en"): string {
  return STATUS_LABELS[language][status];
}

/**
 * `Pattern minute on a marquee date, $120.` The proximity step is named only when its
 * floor set the price, so a minute whose own base sets it is not made to look as if it
 * will rise. A past date is already on the top step and cannot rise, so its step is never
 * named (settled, from the Archive of M1.7).
 */
export function priceReason(quote: PriceQuote): string {
  const { reason, amount } = priceReasonParts(quote);
  return `${reason}, ${amount}.`;
}

/** `×1.6`, from a multiplier in basis points; `×1,6` where the decimal mark is a comma. */
export function multiplier(bp: number, language: SiteLanguage = "en"): string {
  const figure = String(bp / 10_000);
  return `×${language === "fr" || language === "es" ? figure.replace(".", ",") : figure}`;
}

/**
 * The window a step covers, in the words of the published table: `The final
 * 30 days`, `180 to 31 days away`, `Once the date has passed`. From the config, never a constant.
 */
function stepWindow(band: ProximityBand, config: PricingConfig, language: SiteLanguage): string {
  const words = HOME[language].prices;
  const days = (count: number) => plural(language, count, words.days);
  const { steps } = config.glide;
  if (band === "catalogue") {
    const first = steps[0]?.applies_when_days_until_at_most;
    return first === undefined ? words.always : fill(words.moreThan, { days: days(first) });
  }
  const index = steps.findIndex((step) => step.band === band);
  const upper = steps[index]?.applies_when_days_until_at_most ?? -1;
  const lower = (steps[index + 1]?.applies_when_days_until_at_most ?? -1) + 1;
  if (upper < 0) return words.passed;
  return lower === 0 ? fill(words.final, { days: days(upper) }) : fill(words.range, { upper, lower: days(lower) });
}

/**
 * The same reason and amount apart, for every page that shows a price: `$10` and `The final 30
 * days`, or `$15` and `Marquee date ×1.5, The final 30 days`. Since 2026-10-02, at the owner's
 * word, in plain words: the window the date's step covers, as the published table names it,
 * after what else sets the price, the date's place in the calendar when it is not a standard
 * one, and the minute's band only while bands are priced apart.
 */
export function priceReasonParts(
  quote: PriceQuote,
  language: SiteLanguage = "en",
  config: PricingConfig = defaultPricingConfig,
): { reason: string; amount: string } {
  const { minutes, dates } = config;
  const bases: Record<MinuteBand, number> = {
    standard: minutes.standard_cents,
    hour_mark: minutes.hour_mark_cents,
    pattern: minutes.pattern_cents,
    signature: minutes.signature_cents,
  };
  const multipliers: Record<DateBand, number> = {
    standard: dates.standard_multiplier_bp,
    notable: dates.notable_multiplier_bp,
    marquee: dates.marquee_multiplier_bp,
  };
  const { minute_band: minuteBand, date_band: dateBand } = quote.reason;
  const figure = (text: string) => (language === "ar" ? ltr(text) : text);
  const before = [
    bases[minuteBand] === bases.standard ? null : MINUTE_BAND_NAMES[language][minuteBand],
    dateBand === "standard" ? null : `${ABOUT[language].schedule.dates[dateBand]} ${figure(multiplier(multipliers[dateBand], language))}`,
  ].filter((part): part is string => part !== null);
  // The window starts a sentence in the table; after a comma its capital goes.
  const window = stepWindow(quote.band, config, language);
  const parts = [...before, before.length === 0 ? window : `${window.charAt(0).toLowerCase()}${window.slice(1)}`];
  return { reason: parts.join(listComma(language)), amount: formatDollars(quote.cents) };
}

/**
 * `$8 now. Moves to $10 on 14 February 2027.`, or null; `Moves
 * to $12 tomorrow.` when the step comes the day after `today`, rather than naming today's date.
 */
export function nextStepLine(quote: PriceQuote, language: SiteLanguage = "en", today?: CalendarDate): string | null {
  const step = quote.next_step;
  if (step === null) return null;
  const words = ENTRY[language].price;
  // A price inside an Arabic sentence is kept whole and left to right.
  const inLine = (cents: number) => (language === "ar" ? ltr(formatDollars(cents)) : formatDollars(cents));
  const when = today !== undefined && step.effective_from === addDays(today, 1)
    ? words.tomorrow
    : step.band === "archive"
    ? fill(words.after, { date: formatLongDate(addDays(step.effective_from, -1), language) })
    : fill(words.on, { date: formatLongDate(step.effective_from, language) });
  return fill(words.moves, { now: inLine(quote.cents), next: inLine(step.cents), when });
}

/**
 * `You would hold entry #1 of 1440 for 3 June 1987.`, for a past date that
 * has no entry yet; null otherwise. The count only decides whether it is true: a past date
 * never shows its count.
 */
export function firstEntryHook({
  date,
  claimedCount,
  today,
  language = "en",
}: {
  date: CalendarDate;
  claimedCount: number;
  today: CalendarDate;
  language?: SiteLanguage;
}): string | null {
  if (claimedCount > 0 || daysBetween(today, date) >= 0) return null;
  return fill(ENTRY[language].hook, { total: MINUTES_PER_DAY, date: formatLongDate(date, language) });
}

/** `Entered into the registry on 1 September 2026 at 10:15 UTC.` */
export function stampLine(createdAt: string, language: SiteLanguage = "en"): string {
  const date = createdAt.slice(0, 10);
  const time = createdAt.slice(11, 16);
  return fill(ENTRY[language].entry.stamp, { date: formatLongDate(date, language), time });
}

export type MinuteMetadataCopy = {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  /**
   * Only a claimed entry is worth a search result, and a moment's minute, which says what it
   * is known for (the owner's, after M7.18); the rest carry noindex.
   */
  readonly indexable: boolean;
};

/**
 * Title and description for the page and its link previews. Never a price: previews are
 * cached for days by the platforms, and the price moves on a schedule.
 */
export function minuteMetadata(
  date: CalendarDate,
  minuteIndex: number,
  claim: ClaimRecord | null,
  language: SiteLanguage = "en",
): MinuteMetadataCopy {
  const words = ENTRY[language].meta;
  const minute = { time: minuteIndexToClock(minuteIndex), date: formatLongDate(date, language) };
  const base = { title: formatNotation(date, minuteIndex), path: localePath(language, entryPath(date, minuteIndex)) };
  const moment = momentAt(date, minuteIndex);
  const knownFor = moment === null ? "" : `${momentWords(moment, language).title}. `;

  if (claim === null || claim.status === "pending") {
    return { ...base, description: `${knownFor}${fill(words.noEntry, minute)}`, indexable: moment !== null };
  }

  const approvedName = publicName(claim).name;
  const number = claim.registryNumber;
  const description = approvedName === null
    ? fill(words.entry, { ...minute, number })
    : fill(words.named, { ...minute, number, name: approvedName });
  return { ...base, description: `${knownFor}${description}`, indexable: true };
}
