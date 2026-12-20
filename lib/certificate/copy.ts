import type { CertificateLanguage } from "@/lib/certificate/languages";
import type { CertificateModel, MinuteCardModel } from "@/lib/certificate/model";
import { formatLongDate } from "@/lib/day/header";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { occasionById } from "@/lib/occasions/resolve";
import type { Occasion } from "@/lib/occasions/types";
import { MINUTES_PER_DAY, minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

// The certificate's words in each of its languages.
// Pure. Dates and times hold together with no-break spaces, so a
// line never parts "14 March 2027".

const NBSP = " ";
const BRAND = "MINUTESTAMP";

/** One run of the sentence; the registrant's name is set apart so it can be emphasised. */
export type BodySpan = { readonly text: string; readonly name: boolean };

export type CertificateText = {
  readonly direction: "ltr" | "rtl";
  /** `MINUTESTAMP · VALENTINE’S DAY`, or the brand alone on a classic certificate. */
  readonly label: string;
  readonly date: string;
  readonly time: string;
  readonly ordinal: string;
  readonly body: readonly BodySpan[];
  readonly stamp: string;
  readonly registryLabel: string;
  readonly registryNumber: string;
  /** Null unless the entry is the date's first. */
  readonly firstEntry: string | null;
  readonly disclosure: string;
};

type Wording = {
  readonly direction: "ltr" | "rtl";
  readonly date: (date: CalendarDate) => string;
  readonly dateLabel: (date: CalendarDate) => string;
  readonly ordinal: (minuteIndex: number) => string;
  readonly body: (model: CertificateModel) => BodySpan[];
  readonly stamp: (createdAt: string) => string;
  readonly registryLabel: string;
  readonly firstEntry: string;
  readonly disclosure: string;
  /** Whether a national day's own name already names its country. */
  readonly namesCountry: (name: string, country: string) => boolean;
  readonly labelCase: (text: string) => string;
};

export function ordinalWord(value: number): string {
  const lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${value}th`;
  const suffixes: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
  return `${value}${suffixes[value % 10] ?? "th"}`;
}

const holdTogether = (text: string) => text.replaceAll(" ", NBSP);
const clockOf = (createdAt: string) => createdAt.slice(11, 16);

/** Adjectives that name a country as surely as its name does. */
const ENGLISH_DEMONYMS: Readonly<Record<string, string>> = { SA: "Saudi", CH: "Swiss", DE: "German", SK: "Slovak" };

const ENGLISH: Wording = {
  direction: "ltr",
  date: (date) => holdTogether(formatLongDate(date)),
  dateLabel: (date) => holdTogether(formatLongDate(date)).toUpperCase(),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}of${NBSP}${MINUTES_PER_DAY}`,
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `minute${NBSP}${minuteIndexToClock(minuteIndex)} of ${ENGLISH.date(date)}`;
    // A typographic apostrophe: the sentence is set in the certificate serif.
    const position = `the ${ordinalWord(minuteIndex + 1)} of that day’s ${MINUTES_PER_DAY}${NBSP}minutes.`;
    // Without an approved name the sentence is recast rather than left with a gap.
    if (displayName === null) return [{ text: `This entry records that ${minute} was claimed, ${position}`, name: false }];
    return [
      { text: "This entry records that ", name: false },
      { text: displayName, name: true },
      { text: ` claimed ${minute}, ${position}`, name: false },
    ];
  },
  stamp: (createdAt) => `Stamped ${ENGLISH.date(createdAt.slice(0, 10))}, ${clockOf(createdAt)}${NBSP}UTC.`,
  registryLabel: "REGISTRY NUMBER",
  firstEntry: "FIRST ENTRY",
  disclosure: "A novelty entry. Confers no legal right.",
  namesCountry: (name, country) => {
    const demonym = ENGLISH_DEMONYMS[country];
    const countryName = COUNTRY_NAMES[country]?.en ?? country;
    return name.includes(countryName) || (demonym !== undefined && name.includes(demonym));
  },
  labelCase: (text) => text.replaceAll("'", "’").toUpperCase(),
};

// Month names as in مارس, not آذار.
const ARABIC_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const ARABIC: Wording = {
  direction: "rtl",
  date: (date) => {
    const [year, month, day] = date.split("-").map(Number);
    return `${day}${NBSP}${ARABIC_MONTHS[month - 1]}${NBSP}${year}`;
  },
  dateLabel: (date) => ARABIC.date(date),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}من${NBSP}${MINUTES_PER_DAY}`,
  // The sentence names no gender, so it never has to guess the name's.
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `يُثبت هذا القيد تسجيل الدقيقة${NBSP}${minuteIndexToClock(minuteIndex)} من يوم ${ARABIC.date(date)}`;
    const position = `وهي الدقيقة ${minuteIndex + 1} من دقائق ذلك اليوم البالغة${NBSP}${MINUTES_PER_DAY}.`;
    if (displayName === null) return [{ text: `${minute}، ${position}`, name: false }];
    return [
      { text: `${minute} باسم `, name: false },
      { text: displayName, name: true },
      { text: `، ${position}`, name: false },
    ];
  },
  stamp: (createdAt) => `خُتم في ${ARABIC.date(createdAt.slice(0, 10))}، الساعة${NBSP}${clockOf(createdAt)}${NBSP}UTC.`,
  registryLabel: "رقم القيد",
  firstEntry: "أول قيد",
  disclosure: "قيد تذكاري، لا يترتب عليه أي حق قانوني.",
  // Every national day is اليوم الوطني, which never names the country.
  namesCountry: () => false,
  labelCase: (text) => text,
};

/** The typographic apostrophe the certificate serif sets, in the running words and the label. */
const typographic = (text: string) => text.replaceAll("'", "’");

// French: the minute is feminine, so its place in the day is `la 582e`, the first
// `la 1re`, and the first of a month `1er`, which the label keeps small.
const FRENCH: Wording = {
  direction: "ltr",
  date: (date) => holdTogether(formatLongDate(date, "fr")),
  dateLabel: (date) => holdTogether(formatLongDate(date, "fr")).toUpperCase().replace(/^1ER(?=\u00a0)/, "1er"),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}sur${NBSP}${MINUTES_PER_DAY}`,
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `la minute${NBSP}${minuteIndexToClock(minuteIndex)} du ${FRENCH.date(date)}`;
    const place = minuteIndex === 0 ? "1re" : `${minuteIndex + 1}e`;
    const position = `la ${place} des ${MINUTES_PER_DAY}${NBSP}minutes de ce jour-là.`;
    if (displayName === null) return [{ text: typographic(`Cette inscription atteste que ${minute} a été enregistrée, ${position}`), name: false }];
    return [
      { text: "Cette inscription atteste que ", name: false },
      { text: displayName, name: true },
      { text: typographic(` a enregistré ${minute}, ${position}`), name: false },
    ];
  },
  stamp: (createdAt) => `Cachet apposé le ${FRENCH.date(createdAt.slice(0, 10))} à ${clockOf(createdAt)}${NBSP}UTC.`,
  registryLabel: "NUMÉRO DE REGISTRE",
  firstEntry: "PREMIÈRE INSCRIPTION",
  disclosure: "Une inscription symbolique. Ne confère aucun droit légal.",
  // A national day is Fête nationale, which never names the country.
  namesCountry: () => false,
  labelCase: (text) => typographic(text).toUpperCase(),
};

// Spanish: the minute is masculine, `el 582.º`.
const SPANISH: Wording = {
  direction: "ltr",
  date: (date) => holdTogether(formatLongDate(date, "es")),
  dateLabel: (date) => holdTogether(formatLongDate(date, "es")).toUpperCase(),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}de${NBSP}${MINUTES_PER_DAY}`,
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `el minuto${NBSP}${minuteIndexToClock(minuteIndex)} del ${SPANISH.date(date)}`;
    const position = `el ${minuteIndex + 1}.º de los ${MINUTES_PER_DAY}${NBSP}minutos de aquel día.`;
    if (displayName === null) return [{ text: `Esta inscripción hace constar que ${minute} fue registrado, ${position}`, name: false }];
    return [
      { text: "Esta inscripción hace constar que ", name: false },
      { text: displayName, name: true },
      { text: ` registró ${minute}, ${position}`, name: false },
    ];
  },
  stamp: (createdAt) => `Sellado el ${SPANISH.date(createdAt.slice(0, 10))} a las ${clockOf(createdAt)}${NBSP}UTC.`,
  registryLabel: "NÚMERO DE REGISTRO",
  firstEntry: "PRIMERA INSCRIPCIÓN",
  disclosure: "Una inscripción simbólica. No confiere ningún derecho legal.",
  // A national day is Día nacional, which never names the country.
  namesCountry: () => false,
  labelCase: (text) => typographic(text).toUpperCase(),
};

/**
 * A name set beside Chinese, spaced from it when it ends or begins in a Latin letter or a
 * figure, as Chinese spaces a Latin word: `Layla 登记了`, `李娜登记了`.
 */
const LATIN_EDGE = /[A-Za-z0-9\u00c0-\u024f.]/u;
const afterChinese = (name: string) => (LATIN_EDGE.test(name.charAt(0)) ? ` ${name}` : name);

// Simplified Chinese: the minute's place in the day is `第 582 分钟`, and the date is
// counted, `2027年3月14日`, which no line breaks inside. Figures and Latin letters are spaced
// from the characters around them, a date's from its counters not at all.
const CHINESE: Wording = {
  direction: "ltr",
  date: (date) => formatLongDate(date, "zh"),
  dateLabel: (date) => formatLongDate(date, "zh"),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}/${NBSP}${MINUTES_PER_DAY}`,
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `${CHINESE.date(date)}${NBSP}${minuteIndexToClock(minuteIndex)} 这一分钟`;
    const position = `即当天 ${MINUTES_PER_DAY} 分钟中的第 ${minuteIndex + 1} 分钟。`;
    if (displayName === null) return [{ text: `本记录证明，${minute}已被登记，${position}`, name: false }];
    return [
      { text: "本记录证明，", name: false },
      { text: displayName, name: true },
      { text: `${LATIN_EDGE.test(displayName.slice(-1)) ? " " : ""}登记了${minute}，${position}`, name: false },
    ];
  },
  stamp: (createdAt) => `盖戳时间：${CHINESE.date(createdAt.slice(0, 10))}${NBSP}${clockOf(createdAt)}${NBSP}UTC。`,
  registryLabel: "登记编号",
  firstEntry: "当日首条记录",
  disclosure: "纪念性记录，不赋予任何法律权利。",
  // A national day is 国庆日, which never names the country.
  namesCountry: () => false,
  labelCase: (text) => text,
};

// Japanese: polite, and in two sentences, the second saying the minute's place in the
// day, `その日の1440分のうち582番目の1分です。` Figures and Latin letters sit against the
// characters around them, as Japanese writes them.
const JAPANESE: Wording = {
  direction: "ltr",
  date: (date) => formatLongDate(date, "ja"),
  dateLabel: (date) => formatLongDate(date, "ja"),
  ordinal: (minuteIndex) => `#${minuteIndex + 1}${NBSP}/${NBSP}${MINUTES_PER_DAY}`,
  body: ({ date, minuteIndex, displayName }) => {
    const minute = `${JAPANESE.date(date)}の${minuteIndexToClock(minuteIndex)}`;
    const position = `その日の${MINUTES_PER_DAY}分のうち${minuteIndex + 1}番目の1分です。`;
    if (displayName === null) return [{ text: `この記録は、${minute}が登録されたことを証します。${position}`, name: false }];
    return [
      { text: "この記録は、", name: false },
      { text: displayName, name: true },
      { text: `が${minute}を登録したことを証します。${position}`, name: false },
    ];
  },
  stamp: (createdAt) => `刻印日時：${JAPANESE.date(createdAt.slice(0, 10))}${NBSP}${clockOf(createdAt)}${NBSP}UTC`,
  registryLabel: "登録番号",
  firstEntry: "この日最初の記録",
  disclosure: "記念の記録です。法的な権利は一切生じません。",
  // A national day is ナショナルデー, which never names the country.
  namesCountry: () => false,
  labelCase: (text) => text,
};

const WORDING: Readonly<Record<CertificateLanguage, Wording>> = { en: ENGLISH, ar: ARABIC, fr: FRENCH, es: SPANISH, zh: CHINESE, ja: JAPANESE };

/** `来自 Mum`, `来自李娜`: a name after Chinese, spaced from it as its first letter asks. */
export function chineseAfter(name: string): string {
  return afterChinese(name);
}


/**
 * The qualifier a chooser needs and a certificate does not: "Mother's Day (Arab world)", and
 * in the full-width brackets Chinese and Japanese write it in, "感恩节（美国）".
 */
const QUALIFIER = /\s*(?:\([^)]*\)|（[^）]*）)$/;

function occasionLabel(occasion: Occasion, wording: Wording, language: CertificateLanguage): string {
  const name = occasion.names[language].replace(QUALIFIER, "");
  const country = occasion.kind === "personal" ? null : occasion.country;
  const withCountry =
    country === null || wording.namesCountry(name, country) ? name : `${name} · ${COUNTRY_NAMES[country]?.[language] ?? country}`;
  return wording.labelCase(withCountry);
}

/** `MINUTESTAMP · VALENTINE’S DAY`; the brand alone for no occasion or an unknown one. */
function labelFor(occasionId: string | null, language: CertificateLanguage): string {
  const occasion = occasionId === null ? null : occasionById(occasionId);
  return occasion === null ? BRAND : `${BRAND} · ${occasionLabel(occasion, WORDING[language], language)}`;
}

/** The words a certificate and a gift card share: the label, the date, the time and its place in the day. */
export type Headline = Pick<CertificateText, "direction" | "label" | "date" | "time" | "ordinal">;

export function headlineText({
  date,
  minuteIndex,
  occasion,
  language,
}: {
  date: CalendarDate;
  minuteIndex: number;
  occasion: string | null;
  language: CertificateLanguage;
}): Headline {
  const wording = WORDING[language];
  return {
    direction: wording.direction,
    label: labelFor(occasion, language),
    date: wording.dateLabel(date),
    time: minuteIndexToClock(minuteIndex),
    ordinal: wording.ordinal(minuteIndex),
  };
}

export function certificateText(model: CertificateModel): CertificateText {
  const wording = WORDING[model.language];
  return {
    ...headlineText(model),
    body: wording.body(model),
    stamp: wording.stamp(model.stampedAt),
    registryLabel: wording.registryLabel,
    registryNumber: model.registryNumber,
    firstEntry: model.isFirstOnDate ? wording.firstEntry : null,
    disclosure: wording.disclosure,
  };
}

const NO_ENTRY: Readonly<Record<CertificateLanguage, string>> = {
  en: "No entry yet",
  ar: "لا قيد بعد",
  fr: "Pas encore d’inscription",
  es: "Sin inscripción todavía",
  zh: "尚无记录",
  ja: "まだ記録なし",
};

/**
 * The words of the preview card of a minute with no entry. Not a certificate: English, and
 * Arabic for a minute's page in Arabic, in the Arabic certificate's words; since
 * M7.23 French and Spanish, and Chinese and Japanese, the same way.
 */
export function minuteCardText({ date, minuteIndex, language = "en" }: MinuteCardModel, occasion: string | null): {
  readonly direction: "ltr" | "rtl";
  readonly label: string;
  readonly date: string;
  readonly time: string;
  readonly ordinal: string;
  readonly noEntry: string;
  readonly disclosure: string;
} {
  const wording = WORDING[language];
  return {
    direction: wording.direction,
    label: labelFor(occasion, language),
    date: wording.dateLabel(date),
    time: minuteIndexToClock(minuteIndex),
    ordinal: wording.ordinal(minuteIndex),
    noEntry: NO_ENTRY[language],
    disclosure: wording.disclosure,
  };
}
