import { formatDollars, formatLongDate } from "@/lib/day/header";
import { fill, ltr, plural } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import { dayAndMonth } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { multiplier, stepName } from "@/lib/minute/copy";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import type { ProximityBand } from "@/lib/pricing/types";

// The home page's Prices, published. Every
// figure and window comes from the pricing config, never from the page.

export type GlideStepCopy = {
  readonly band: ProximityBand;
  readonly name: string;
  /** A standard minute of a standard date on this step. */
  readonly amount: string;
  readonly when: string;
};

function standardOn(floorCents: number, config: PricingConfig): string {
  const cents = Math.max(config.minutes.standard_cents, floorCents) * config.dates.standard_multiplier_bp / 10_000;
  return formatDollars(Math.round(cents / 100) * 100);
}

/** `$6`: the least any minute costs, a standard minute of a standard date far ahead. */
export function lowestPrice(config: PricingConfig = defaultPricingConfig): string {
  return standardOn(config.glide.catalogue_floor_cents, config);
}

/** The steps, furthest first, each with the days it covers. */
export function glideSteps(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): GlideStepCopy[] {
  const words = HOME[language].prices;
  const days = (count: number) => plural(language, count, words.days);
  const { steps, catalogue_floor_cents } = config.glide;
  const first = steps[0]?.applies_when_days_until_at_most;
  const catalogue: GlideStepCopy = {
    band: "catalogue",
    name: stepName("catalogue", language),
    amount: standardOn(catalogue_floor_cents, config),
    when: first === undefined ? words.always : fill(words.moreThan, { days: days(first) }),
  };
  return [
    catalogue,
    ...steps.map((step, index): GlideStepCopy => {
      const upper = step.applies_when_days_until_at_most;
      const lower = (steps[index + 1]?.applies_when_days_until_at_most ?? -1) + 1;
      const when =
        upper < 0 ? words.passed : lower === 0 ? fill(words.final, { days: days(upper) }) : fill(words.range, { upper, lower: days(lower) });
      return { band: step.band, name: stepName(step.band, language), amount: standardOn(step.floor_cents, config), when };
    }),
  ];
}

/** `×1.6`: kept beside the price reason that uses it too, and named here as before. */
export { multiplier } from "@/lib/minute/copy";

/** `13th`, `1st`, `22nd`. */
export function ordinal(day: number): string {
  if (day % 100 >= 11 && day % 100 <= 13) return `${day}th`;
  return `${day}${["th", "st", "nd", "rd"][day % 10] ?? "th"}`;
}

/**
 * The line beneath the steps: what costs more than a standard minute, and by how much.
 *
 * It names a minute band only while that band is priced apart. None is,
 * so the sentence is about dates alone — and if a band is ever
 * priced apart again in config, it says so again without anyone editing this. Arabic
 * builds its own sentence, since its lists and its order are its own, and so do French
 * and Spanish, and Chinese and Japanese.
 */
export function pricesFinePrint(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): string {
  if (language === "ar") return arabicFinePrint(config);
  if (language === "fr" || language === "es") return romanceFinePrint(config, language);
  if (language === "zh" || language === "ja") return hanFinePrint(config, language);
  const { minutes, dates } = config;
  // A notable day of the month when the list has one (the 13th, until M7.13), else an
  // equinox, since the season dates are notable whatever else is.
  const dayOfMonth = dates.notable_days_of_month[0];
  const notable = dayOfMonth !== undefined ? `the ${ordinal(dayOfMonth)}` : dates.notable_dates.length > 0 ? "an equinox" : null;
  const marquee = dates.marquee_month_days.includes("02-14") ? "02-14" : dates.marquee_month_days[0];
  const examples = [
    notable,
    marquee === undefined ? null : formatLongDate(`2000-${marquee}`).replace(/ 2000$/, ""),
  ].filter((example): example is string => example !== null);

  const pattern = minutes.pattern_minutes.includes("11:11") ? "11:11" : minutes.pattern_minutes[0];
  const dearer = [
    minutes.hour_mark_cents === minutes.standard_cents ? null : `Hour marks (${formatDollars(minutes.hour_mark_cents)})`,
    minutes.pattern_cents === minutes.standard_cents || pattern === undefined
      ? null
      : `pattern minutes such as ${pattern} (${formatDollars(minutes.pattern_cents)})`,
    minutes.signature_cents === minutes.standard_cents || minutes.signature_minutes.length === 0
      ? null
      : `${minutes.signature_minutes.join(" and ")} (${formatDollars(minutes.signature_cents)})`,
    `notable and marquee dates (${multiplier(dates.notable_multiplier_bp)} and ${multiplier(dates.marquee_multiplier_bp)}, such as ${examples.join(" or ")})`,
  ].filter((part): part is string => part !== null);

  const list = dearer.length === 1 ? dearer[0] : `${dearer.slice(0, -1).join(", ")}, and ${dearer.at(-1)}`;
  const sentence = `${list.charAt(0).toUpperCase()}${list.slice(1)} cost more.`;
  return `For a standard minute of a standard date. ${sentence} All of them climb the same steps, and none ever falls.`;
}

function arabicFinePrint({ minutes, dates }: PricingConfig): string {
  const dayOfMonth = dates.notable_days_of_month[0];
  const notable = dayOfMonth !== undefined ? `اليوم ${dayOfMonth} من الشهر` : dates.notable_dates.length > 0 ? "أحد الاعتدالين" : null;
  const marquee = dates.marquee_month_days.includes("02-14") ? "02-14" : dates.marquee_month_days[0];
  const examples = [
    notable,
    marquee === undefined ? null : formatLongDate(`2000-${marquee}`, "ar").replace(/ 2000$/, ""),
  ].filter((example): example is string => example !== null);
  const pattern = minutes.pattern_minutes.includes("11:11") ? "11:11" : minutes.pattern_minutes[0];
  const dearer = [
    minutes.hour_mark_cents === minutes.standard_cents ? null : `رؤوس الساعات (${ltr(formatDollars(minutes.hour_mark_cents))})`,
    minutes.pattern_cents === minutes.standard_cents || pattern === undefined
      ? null
      : `الدقائق المميزة الأرقام مثل ${pattern} (${ltr(formatDollars(minutes.pattern_cents))})`,
    minutes.signature_cents === minutes.standard_cents || minutes.signature_minutes.length === 0
      ? null
      : `${minutes.signature_minutes.join(" و")} (${ltr(formatDollars(minutes.signature_cents))})`,
    `الأيام المميزة والاستثنائية (${ltr(multiplier(dates.notable_multiplier_bp))} و${ltr(multiplier(dates.marquee_multiplier_bp))}، مثل ${examples.join(" أو ")})`,
  ].filter((part): part is string => part !== null);
  const list = dearer.length === 1 ? dearer[0] : `${dearer.slice(0, -1).join("، ")}، و${dearer.at(-1)}`;
  return `الأسعار أعلاه لدقيقة عادية في يوم عادي. ${list} أغلى ثمنًا. وكلها تصعد الدرجات نفسها، ولا ينخفض سعر أي منها.`;
}

/** The fine print's words in French and Spanish, which build it alike. */
const ROMANCE_WORDS = {
  fr: {
    notableDay: (day: number) => `le ${day}`,
    date: (dayMonth: string) => `le ${dayMonth}`,
    equinox: "un équinoxe",
    hourMarks: "les heures pile",
    patterns: (pattern: string) => `les minutes à motif comme ${pattern}`,
    dates: "les dates remarquables et d'exception",
    such: "comme",
    and: " et ",
    or: " ou ",
    dearer: "coûtent plus cher.",
    lead: "Pour une minute ordinaire d'une date ordinaire.",
    close: "Toutes gravissent les mêmes paliers, et aucune ne baisse jamais.",
  },
  es: {
    notableDay: (day: number) => `el día ${day}`,
    date: (dayMonth: string) => `el ${dayMonth}`,
    equinox: "un equinoccio",
    hourMarks: "las horas en punto",
    patterns: (pattern: string) => `los minutos con patrón como ${pattern}`,
    dates: "las fechas destacadas y excepcionales",
    such: "como",
    and: " y ",
    or: " o ",
    dearer: "cuestan más.",
    lead: "Para un minuto corriente de una fecha corriente.",
    close: "Todos suben los mismos escalones, y ninguno baja nunca.",
  },
} as const;

function romanceFinePrint({ minutes, dates }: PricingConfig, language: "fr" | "es"): string {
  const words = ROMANCE_WORDS[language];
  const dayOfMonth = dates.notable_days_of_month[0];
  const notable = dayOfMonth !== undefined ? words.notableDay(dayOfMonth) : dates.notable_dates.length > 0 ? words.equinox : null;
  const marquee = dates.marquee_month_days.includes("02-14") ? "02-14" : dates.marquee_month_days[0];
  const examples = [notable, marquee === undefined ? null : words.date(dayAndMonth(marquee, language))].filter(
    (example): example is string => example !== null,
  );
  const pattern = minutes.pattern_minutes.includes("11:11") ? "11:11" : minutes.pattern_minutes[0];
  const price = (cents: number) => formatDollars(cents);
  const times = (bp: number) => multiplier(bp, language);
  const dearer = [
    minutes.hour_mark_cents === minutes.standard_cents ? null : `${words.hourMarks} (${price(minutes.hour_mark_cents)})`,
    minutes.pattern_cents === minutes.standard_cents || pattern === undefined ? null : `${words.patterns(pattern)} (${price(minutes.pattern_cents)})`,
    minutes.signature_cents === minutes.standard_cents || minutes.signature_minutes.length === 0
      ? null
      : `${minutes.signature_minutes.join(words.and)} (${price(minutes.signature_cents)})`,
    `${words.dates} (${times(dates.notable_multiplier_bp)}${words.and}${times(dates.marquee_multiplier_bp)}, ${words.such} ${examples.join(words.or)})`,
  ].filter((part): part is string => part !== null);
  const list = dearer.length === 1 ? dearer[0] : `${dearer.slice(0, -1).join(", ")}${words.and}${dearer.at(-1)}`;
  return `${words.lead} ${list.charAt(0).toUpperCase()}${list.slice(1)} ${words.dearer} ${words.close}`;
}

/**
 * The fine print's words in Chinese and Japanese, which list with the enumeration
 * comma and put the subject first. Chinese spaces a price or a time from its words; Japanese
 * does not.
 */
const HAN_WORDS = {
  zh: {
    notableDay: (day: number) => `每月${day}日`,
    equinox: "分点",
    hourMarks: (price: string) => `整点（${price}）`,
    patterns: (pattern: string, price: string) => `像 ${pattern} 这样的数字规律分钟（${price}）`,
    dates: (notable: string, marquee: string, examples: string) => `特别日期与重大日期（${notable} 和 ${marquee}，例如${examples}）`,
    and: " 和 ",
    or: "或",
    list: "、",
    dearer: (list: string) => `${list}的价格更高。`,
    lead: "以上为普通日期中普通分钟的价格。",
    close: "它们都沿着同样的阶梯上升，永不下降。",
  },
  ja: {
    notableDay: (day: number) => `毎月${day}日`,
    equinox: "分点",
    hourMarks: (price: string) => `正時（${price}）`,
    patterns: (pattern: string, price: string) => `${pattern}のような並び数字の分（${price}）`,
    dates: (notable: string, marquee: string, examples: string) => `特別な日付と格別な日付（${notable}と${marquee}、たとえば${examples}）`,
    and: "と",
    or: "や",
    list: "、",
    dearer: (list: string) => `${list}は料金が高くなります。`,
    lead: "通常の日付の通常の1分の料金です。",
    close: "どれも同じ段階を上り、下がることはありません。",
  },
} as const;

function hanFinePrint({ minutes, dates }: PricingConfig, language: "zh" | "ja"): string {
  const words = HAN_WORDS[language];
  const dayOfMonth = dates.notable_days_of_month[0];
  const notable = dayOfMonth !== undefined ? words.notableDay(dayOfMonth) : dates.notable_dates.length > 0 ? words.equinox : null;
  const marquee = dates.marquee_month_days.includes("02-14") ? "02-14" : dates.marquee_month_days[0];
  const examples = [notable, marquee === undefined ? null : dayAndMonth(marquee, language)].filter((example): example is string => example !== null);
  const pattern = minutes.pattern_minutes.includes("11:11") ? "11:11" : minutes.pattern_minutes[0];
  const price = (cents: number) => formatDollars(cents);
  const dearer = [
    minutes.hour_mark_cents === minutes.standard_cents ? null : words.hourMarks(price(minutes.hour_mark_cents)),
    minutes.pattern_cents === minutes.standard_cents || pattern === undefined ? null : words.patterns(pattern, price(minutes.pattern_cents)),
    minutes.signature_cents === minutes.standard_cents || minutes.signature_minutes.length === 0
      ? null
      : `${minutes.signature_minutes.join(words.and)}（${price(minutes.signature_cents)}）`,
    words.dates(multiplier(dates.notable_multiplier_bp, language), multiplier(dates.marquee_multiplier_bp, language), examples.join(words.or)),
  ].filter((part): part is string => part !== null);
  return `${words.lead}${words.dearer(dearer.join(words.list))}${words.close}`;
}
