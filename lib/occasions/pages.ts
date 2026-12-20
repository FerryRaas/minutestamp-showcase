import { isOccasionOffered } from "@/lib/certificate/themes";
import { plural } from "@/lib/i18n/copy";
import { MONTH_NAMES, WEEKDAY_NAMES } from "@/lib/i18n/dates";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { defaultOccasionsConfig, slug } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { occurrencesIn, type IsOffered } from "@/lib/occasions/resolve";
import { dateInYear } from "@/lib/occasions/rules";
import { parseCalendarDate } from "@/lib/pricing/date";
import type { CalendarDate, DateRange } from "@/lib/pricing/types";
import type { DatedOccasion, DateRule, LocalizedName, Occasion, OccasionsConfig } from "@/lib/occasions/types";

// A page for each occasion, for search.
// Every occasion with a design has one at `/occasions/<its id>`, and every
// country one for all its national days at `/national-days/<its name>`. An occasion with no
// design yet is not offered, so it has no page either. Pure. Since M7.22
// when an occasion falls is worded in each of the site's languages; the addresses stay the
// same in all of them.

export const OCCASIONS_PATH = "/occasions";
export const NATIONAL_DAYS_PATH = "/national-days";

/** The year's occasions; those on a calendar the buyer dates; a life's moments. */
export type OccasionGroup = "year" | "calendar" | "life";

export type OccasionPage = {
  readonly kind: "occasion";
  readonly slug: string;
  readonly path: string;
  readonly group: OccasionGroup;
  /** Never a national day: those are on their country's page. */
  readonly occasion: Occasion;
};

export type CountryPage = {
  readonly kind: "country";
  readonly slug: string;
  readonly path: string;
  /** ISO 3166, as the catalogue keys it. */
  readonly country: string;
  readonly name: LocalizedName;
  /** Its national day first, then the other days it marks, as the occasions spec lists them. */
  readonly days: readonly DatedOccasion[];
};

/** A leap year, so every month and day falls in it: the order the year's occasions are listed in. */
const ORDER_YEAR = 2024;

function orderKey(occasion: DatedOccasion, config: OccasionsConfig): string {
  return dateInYear(occasion.rule, ORDER_YEAR, config.seasonDates) ?? `${ORDER_YEAR}-99-99`;
}

export function occasionPages(
  config: OccasionsConfig = defaultOccasionsConfig,
  isOffered: IsOffered = isOccasionOffered,
): readonly OccasionPage[] {
  const page = (occasion: Occasion, group: OccasionGroup): OccasionPage => ({
    kind: "occasion",
    slug: occasion.id,
    path: `${OCCASIONS_PATH}/${occasion.id}`,
    group,
    occasion,
  });
  const year = config.dated
    .filter((occasion) => occasion.country === null && isOffered(occasion.id))
    .sort((a, b) => orderKey(a, config).localeCompare(orderKey(b, config)));
  return [
    ...year.map((occasion) => page(occasion, "year")),
    ...config.buyerDated.filter((occasion) => occasion.country === null && isOffered(occasion.id)).map((occasion) => page(occasion, "calendar")),
    ...config.personal.filter((occasion) => isOffered(occasion.id)).map((occasion) => page(occasion, "life")),
  ];
}

/** One page per country, in the order of the occasions spec's tables. */
export function countryPages(config: OccasionsConfig = defaultOccasionsConfig): readonly CountryPage[] {
  const days = new Map<string, DatedOccasion[]>();
  for (const occasion of config.dated) {
    if (occasion.country === null) continue;
    days.set(occasion.country, [...(days.get(occasion.country) ?? []), occasion]);
  }
  return [...days].map(([country, held]): CountryPage => {
    const name = COUNTRY_NAMES[country];
    if (name === undefined) throw new Error(`the catalogue has a national day for ${country}, and no name for it`);
    const at = slug(name.en);
    return { kind: "country", slug: at, path: `${NATIONAL_DAYS_PATH}/${at}`, country, name, days: held };
  });
}

export function occasionPageBySlug(at: string, config: OccasionsConfig = defaultOccasionsConfig): OccasionPage | null {
  return occasionPages(config).find((page) => page.slug === at) ?? null;
}

export function countryPageBySlug(at: string, config: OccasionsConfig = defaultOccasionsConfig): CountryPage | null {
  return countryPages(config).find((page) => page.slug === at) ?? null;
}

/** Where an occasion is described: its own page, its country's, or nowhere. The chips link to it. */
export function pagePathFor(occasionId: string, config: OccasionsConfig = defaultOccasionsConfig): string | null {
  const own = occasionPages(config).find((page) => page.occasion.id === occasionId);
  if (own !== undefined) return own.path;
  return countryPages(config).find((page) => page.days.some((day) => day.id === occasionId))?.path ?? null;
}

/** How a language words when an occasion falls: the pieces every rule is built from. */
type WhenWords = {
  /** `14 February`, and `19, 20 or 21 March` for a day that is a list of them. */
  readonly dayMonth: (day: number | string, month: string) => string;
  /** `19, 20 or 21`: the days a rule can fall on. */
  readonly either: (items: readonly (string | number)[]) => string;
  readonly easter: (offsetDays: number, calendar: "gregorian" | "julian") => string;
  readonly nthWeekday: (nth: number, weekday: string, month: string) => string;
  /** `3 days before the fourth Thursday of November`. */
  readonly offset: (offsetDays: number, day: string) => string;
  readonly onOrAfter: (weekday: string, dayMonth: string) => string;
  /** `month` for a language that names each equinox and solstice: `春分`, `夏至`. */
  readonly season: (days: string, equinox: boolean, month: number) => string;
  readonly every: (rule: string, leap: boolean, since: number | null, except: readonly number[]) => string;
};

const ORDINALS = ["first", "second", "third", "fourth", "fifth"];

/** Weekdays are masculine in Arabic: الخميس الرابع. */
const ARABIC_ORDINALS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس"];

/** `بيوم واحد`, `بـ47 يومًا`: by how many days, as an Arabic offset says it. */
const byDays = (days: number) =>
  plural("ar", days, { one: "بيوم واحد", two: "بيومين", few: "بـ{count} أيام", many: "بـ{count} يومًا", other: "بـ{count} يوم" });

/** French: the fourth, the first. */
const FRENCH_ORDINALS = ["premier", "deuxième", "troisième", "quatrième", "cinquième"];

/** Spanish, before a noun: `el cuarto jueves`, `el primer sábado`. */
const SPANISH_ORDINALS = ["primer", "segundo", "tercer", "cuarto", "quinto"];

/** `de novembre`, `d'octobre`: French elides before a vowel. */
const deFrench = (word: string) => (/^[aeiouhâéèêîôû]/i.test(word) ? `d'${word}` : `de ${word}`);

/** `el cuarto jueves` after `de` reads `del cuarto jueves`. */
const deSpanish = (text: string) => (text.startsWith("el ") ? `del ${text.slice(3)}` : `de ${text}`);

const lowerFirst = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

/** Chinese counts the week's place in words: `第四个星期四`. */
const CHINESE_ORDINALS = ["一", "二", "三", "四", "五"];

/** The equinox or solstice each month holds, by the name Chinese and Japanese give it. */
const SEASON_NAMES: Readonly<Record<number, string>> = { 3: "春分", 6: "夏至", 9: "秋分", 12: "冬至" };

/**
 * `19日、20日或21日`: the days a rule can fall on, each with its counter but the last, which
 * `dayMonth` gives it.
 */
const hanEither = (items: readonly (string | number)[], or: string) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join("日、")}日${or}${items.at(-1)}`;

// Chinese and Japanese put how often before the rule, `每年2月14日`, `毎年11月の第4木曜日`;
// Chinese spaces a figure from its words, not from a date's counters.
const WHEN_WORDS: Readonly<Record<SiteLanguage, WhenWords>> = {
  en: {
    dayMonth: (day, month) => `${day} ${month}`,
    either: (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} or ${items.at(-1)}`),
    easter: (offsetDays, calendar) => {
      const easter = calendar === "gregorian" ? "Easter" : "Orthodox Easter";
      if (offsetDays === 0) return `${easter} Sunday`;
      const days = Math.abs(offsetDays);
      return `${days} ${days === 1 ? "day" : "days"} ${offsetDays < 0 ? "before" : "after"} ${easter}`;
    },
    nthWeekday: (nth, weekday, month) => `The ${ORDINALS[nth - 1]} ${weekday} of ${month}`,
    offset: (offsetDays, day) => `${Math.abs(offsetDays)} days ${offsetDays < 0 ? "before" : "after"} ${day.charAt(0).toLowerCase()}${day.slice(1)}`,
    onOrAfter: (weekday, dayMonth) => `The first ${weekday} on or after ${dayMonth}`,
    season: (days, equinox) => `${days}, the day of the ${equinox ? "equinox" : "solstice"} in UTC`,
    every: (rule, leap, since, except) =>
      `${rule}, every ${leap ? "leap year" : "year"}${since === null ? "" : ` since ${since}`}${except.length === 0 ? "" : `, except ${except.join(" and ")}`}`,
  },
  ar: {
    dayMonth: (day, month) => `${day} ${month}`,
    either: (items) => items.join(" أو "),
    easter: (offsetDays, calendar) => {
      const orthodox = calendar === "gregorian" ? "" : " الأرثوذكسي";
      if (offsetDays === 0) return `أحد الفصح${orthodox}`;
      return `${offsetDays < 0 ? "قبل" : "بعد"} عيد الفصح${orthodox} ${byDays(Math.abs(offsetDays))}`;
    },
    nthWeekday: (nth, weekday, month) => `${weekday} ${ARABIC_ORDINALS[nth - 1]} من ${month}`,
    offset: (offsetDays, day) => `${offsetDays < 0 ? "قبل" : "بعد"} ${day} ${byDays(Math.abs(offsetDays))}`,
    // `أول سبت`: the weekday without its article.
    onOrAfter: (weekday, dayMonth) => `أول ${weekday.replace(/^ال/, "")} يوافق ${dayMonth} أو يليه`,
    season: (days, equinox) => `${days}، يوم ${equinox ? "الاعتدال" : "الانقلاب الشمسي"} بتوقيت UTC`,
    every: (rule, leap, since, except) =>
      `${rule}، كل ${leap ? "سنة كبيسة" : "عام"}${since === null ? "" : ` منذ ${since}`}${except.length === 0 ? "" : `، عدا ${except.join(" و")}`}`,
  },
  // French and Spanish.
  fr: {
    dayMonth: (day, month) => `${day === 1 ? "1er" : day} ${month}`,
    either: (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ou ${items.at(-1)}`),
    easter: (offsetDays, calendar) => {
      const easter = calendar === "gregorian" ? "Pâques" : "Pâques orthodoxe";
      if (offsetDays === 0) return `Le dimanche de ${easter}`;
      const days = Math.abs(offsetDays);
      return `${days} ${days === 1 ? "jour" : "jours"} ${offsetDays < 0 ? "avant" : "après"} ${easter}`;
    },
    nthWeekday: (nth, weekday, month) => `Le ${FRENCH_ORDINALS[nth - 1]} ${weekday} ${deFrench(month)}`,
    offset: (offsetDays, day) => `${Math.abs(offsetDays)} jours ${offsetDays < 0 ? "avant" : "après"} ${lowerFirst(day)}`,
    onOrAfter: (weekday, dayMonth) => `Le premier ${weekday} à partir du ${dayMonth}`,
    season: (days, equinox) => `${days}, jour ${equinox ? "de l'équinoxe" : "du solstice"} en UTC`,
    every: (rule, leap, since, except) =>
      `${rule}, chaque ${leap ? "année bissextile" : "année"}${since === null ? "" : ` depuis ${since}`}${except.length === 0 ? "" : `, sauf ${except.join(" et ")}`}`,
  },
  es: {
    dayMonth: (day, month) => `${day} de ${month}`,
    either: (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} o ${items.at(-1)}`),
    easter: (offsetDays, calendar) => {
      const easter = calendar === "gregorian" ? "Pascua" : "Pascua ortodoxa";
      if (offsetDays === 0) return `El Domingo de ${easter}`;
      const days = Math.abs(offsetDays);
      return `${days} ${days === 1 ? "día" : "días"} ${offsetDays < 0 ? "antes" : "después"} de ${easter}`;
    },
    nthWeekday: (nth, weekday, month) => `El ${SPANISH_ORDINALS[nth - 1]} ${weekday} de ${month}`,
    offset: (offsetDays, day) => `${Math.abs(offsetDays)} días ${offsetDays < 0 ? "antes" : "después"} ${deSpanish(lowerFirst(day))}`,
    onOrAfter: (weekday, dayMonth) => `El primer ${weekday} a partir del ${dayMonth}`,
    season: (days, equinox) => `${days}, día del ${equinox ? "equinoccio" : "solsticio"} en UTC`,
    every: (rule, leap, since, except) =>
      `${rule}, cada ${leap ? "año bisiesto" : "año"}${since === null ? "" : ` desde ${since}`}${except.length === 0 ? "" : `, salvo ${except.join(" y ")}`}`,
  },
  zh: {
    dayMonth: (day, month) => `${month}${day}日`,
    either: (items) => hanEither(items, "或"),
    easter: (offsetDays, calendar) => {
      const easter = calendar === "gregorian" ? "复活节" : "东正教复活节";
      if (offsetDays === 0) return easter;
      return `${easter}${offsetDays < 0 ? "前" : "后"} ${Math.abs(offsetDays)} 天`;
    },
    nthWeekday: (nth, weekday, month) => `${month}的第${CHINESE_ORDINALS[nth - 1]}个${weekday}`,
    offset: (offsetDays, day) => `${day}${offsetDays < 0 ? "前" : "后"} ${Math.abs(offsetDays)} 天`,
    onOrAfter: (weekday, dayMonth) => `${dayMonth}当天或之后的第一个${weekday}`,
    season: (days, _equinox, month) => `${days}，即按 UTC 计算的${SEASON_NAMES[month]}`,
    every: (rule, leap, since, except) =>
      `${since === null ? "" : `自${since}年起，`}${leap ? "每逢闰年的" : "每年"}${rule}${except.length === 0 ? "" : `（${except.map((year) => `${year}年`).join("、")}除外）`}`,
  },
  ja: {
    dayMonth: (day, month) => `${month}${day}日`,
    either: (items) => hanEither(items, "または"),
    easter: (offsetDays, calendar) => {
      const easter = calendar === "gregorian" ? "イースター" : "正教会の復活祭";
      if (offsetDays === 0) return `${easter}当日`;
      return `${easter}の${Math.abs(offsetDays)}日${offsetDays < 0 ? "前" : "後"}`;
    },
    nthWeekday: (nth, weekday, month) => `${month}の第${nth}${weekday}`,
    offset: (offsetDays, day) => `${day}の${Math.abs(offsetDays)}日${offsetDays < 0 ? "前" : "後"}`,
    onOrAfter: (weekday, dayMonth) => `${dayMonth}以降、最初の${weekday}`,
    season: (days, _equinox, month) => `${days}、UTCで${SEASON_NAMES[month]}にあたる日`,
    every: (rule, leap, since, except) =>
      `${since === null ? "" : `${since}年以降、`}${leap ? "うるう年の" : "毎年"}${rule}${except.length === 0 ? "" : `（${except.map((year) => `${year}年`).join("・")}を除く）`}`,
  },
};

/** Every day of the month an equinox or solstice falls on, in the dates pricing uses. */
function seasonDays(month: number, config: OccasionsConfig): number[] {
  const days = new Set(
    config.seasonDates.map((date) => parseCalendarDate(date)).filter((parts) => parts.month === month).map((parts) => parts.day),
  );
  return [...days].sort((a, b) => a - b);
}

/** The rule alone, without how often: `14 February`, `The fourth Thursday of November`. */
function ruleWords(rule: DateRule, config: OccasionsConfig, language: SiteLanguage): string {
  const words = WHEN_WORDS[language];
  const month = (number: number) => MONTH_NAMES[language][number - 1];
  const weekday = (number: number) => WEEKDAY_NAMES[language][number];
  switch (rule.kind) {
    case "fixed":
      return words.dayMonth(rule.day, month(rule.month));
    case "season":
      return words.dayMonth(words.either(seasonDays(rule.month, config)), month(rule.month));
    case "easter":
      return words.easter(rule.offsetDays, rule.calendar);
    case "nth-weekday": {
      const day = words.nthWeekday(rule.nth, weekday(rule.weekday), month(rule.month));
      return rule.offsetDays === 0 ? day : words.offset(rule.offsetDays, day);
    }
    case "weekday-on-or-after":
      return words.onOrAfter(weekday(rule.weekday), words.dayMonth(rule.day, month(rule.month)));
  }
}

/** `14 February`, `19, 20 or 21 March`: what a list of occasions shows beside each. */
export function shortWhen(occasion: DatedOccasion, language: SiteLanguage = "en", config: OccasionsConfig = defaultOccasionsConfig): string {
  return ruleWords(occasion.rule, config, language);
}

/**
 * When an occasion falls, as its page says it: `14 February, every year`, `29 February,
 * every leap year`, `22 April, every year since 1970`, and an equinox or solstice by the days
 * it can fall on, since the certificate takes its date in UTC.
 */
export function whenItFalls(occasion: DatedOccasion, language: SiteLanguage = "en", config: OccasionsConfig = defaultOccasionsConfig): string {
  const { rule } = occasion;
  const words = WHEN_WORDS[language];
  if (rule.kind === "season") return words.season(ruleWords(rule, config, language), rule.month === 3 || rule.month === 9, rule.month);
  const leap = rule.kind === "fixed" && rule.month === 2 && rule.day === 29;
  return words.every(ruleWords(rule, config, language), leap, occasion.fromYear, occasion.skipYears);
}

/** Every date an occasion falls on in the range open today, oldest first: the page's years. */
export function occasionYears(occasion: DatedOccasion, range: DateRange, config: OccasionsConfig = defaultOccasionsConfig): CalendarDate[] {
  return occurrencesIn(occasion, range, config);
}

export type Decade = { readonly decade: number; readonly dates: readonly CalendarDate[] };

/** Dates by decade, the newest decade first, each decade in order: `2020s 2020 2021 … 2027`. */
export function byDecade(dates: readonly CalendarDate[]): Decade[] {
  const decades = new Map<number, CalendarDate[]>();
  for (const date of dates) {
    const decade = Math.floor(parseCalendarDate(date).year / 10) * 10;
    decades.set(decade, [...(decades.get(decade) ?? []), date]);
  }
  return [...decades]
    .sort(([a], [b]) => b - a)
    .map(([decade, held]) => ({ decade, dates: [...held].sort() }));
}

/** How many occasions either side of a year's occasion its page links to. */
const NEARBY_EACH_SIDE = 2;

/**
 * The occasions a page links on to: for one of the year's, the two before and the two
 * after it, round the turn of the year; for the others, the rest of its group.
 */
export function nearbyOccasionPages(page: OccasionPage, config: OccasionsConfig = defaultOccasionsConfig): readonly OccasionPage[] {
  const group = occasionPages(config).filter((candidate) => candidate.group === page.group);
  const others = group.filter((candidate) => candidate.slug !== page.slug);
  if (page.group !== "year" || others.length <= NEARBY_EACH_SIDE * 2) return others;
  const at = group.findIndex((candidate) => candidate.slug === page.slug);
  const offsets = [-NEARBY_EACH_SIDE, -1, 1, NEARBY_EACH_SIDE].map((offset) => (at + offset + group.length) % group.length);
  return offsets.map((index) => group[index]);
}

function fixedMonthDay(occasion: DatedOccasion, config: OccasionsConfig): { month: number; day: number } {
  const { month, day } = parseCalendarDate(orderKey(occasion, config));
  return { month, day };
}

/** The month an occasion falls in, 1 to 12, as the year's list orders it. */
export function monthOfOccasion(occasion: DatedOccasion, config: OccasionsConfig = defaultOccasionsConfig): number {
  return fixedMonthDay(occasion, config).month;
}

/** The other countries whose national day falls in the same month, by day: a country page's neighbours. */
export function sameMonthCountries(page: CountryPage, config: OccasionsConfig = defaultOccasionsConfig): readonly CountryPage[] {
  const { month } = fixedMonthDay(page.days[0], config);
  return countryPages(config)
    .filter((candidate) => candidate.slug !== page.slug && fixedMonthDay(candidate.days[0], config).month === month)
    .sort((a, b) => fixedMonthDay(a.days[0], config).day - fixedMonthDay(b.days[0], config).day);
}

export type NationalDayRow = { readonly day: number; readonly occasion: DatedOccasion; readonly page: CountryPage };
export type NationalDaysMonth = {
  readonly month: number;
  readonly name: string;
  /** `january`: the month's anchor on the page, the same in every language. */
  readonly anchor: string;
  readonly rows: readonly NationalDayRow[];
};

/** Every national day of every country, by month and then by day: the `/national-days` page. */
export function nationalDaysByMonth(language: SiteLanguage = "en", config: OccasionsConfig = defaultOccasionsConfig): NationalDaysMonth[] {
  const rows = countryPages(config).flatMap((page) =>
    page.days.map((occasion) => ({ ...fixedMonthDay(occasion, config), occasion, page })),
  );
  return MONTH_NAMES[language].map((name, index) => ({
    month: index + 1,
    // Standing alone, as a heading or a chip, a French or Spanish month takes its capital.
    name: `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
    anchor: MONTH_NAMES.en[index].toLowerCase(),
    rows: rows
      .filter((row) => row.month === index + 1)
      .sort((a, b) => a.day - b.day)
      .map(({ day, occasion, page }) => ({ day, occasion, page })),
  }));
}
