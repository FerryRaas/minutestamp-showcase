import type { SiteLanguage } from "@/lib/i18n/languages";
import type { CalendarDate } from "@/lib/pricing/types";

// Dates in the site's words. Pure, no clock and no Intl, so a date reads the same on
// the server and in every browser. Arabic follows the Arabic certificate: Western
// digits, the day first, and the months as in مارس, not آذار. French and Spanish
// write their months small, as their languages do: `1er mars 2027`, `14 de marzo de 2027`.
// Chinese and Japanese count the year, the month and the day: `2027年3月14日`, with
// no space between the figures and their counters, as both write a date.

export const MONTH_NAMES: Readonly<Record<SiteLanguage, readonly string[]>> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  zh: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  ja: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
};

/** Sunday first, as `Date.getUTCDay` counts. */
export const WEEKDAY_NAMES: Readonly<Record<SiteLanguage, readonly string[]>> = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
  zh: ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"],
  ja: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
};

/** Chinese and Japanese, which count a date rather than name its month. */
const counts = (language: SiteLanguage) => language === "zh" || language === "ja";

function parts(date: CalendarDate): [number, number, number] {
  const [year, month, day] = date.split("-").map(Number);
  return [year, month, day];
}

/** `14 March 2027`, `14 مارس 2027`, `1er mars 2027`, `14 de marzo de 2027`, `2027年3月14日`. */
export function longDate(date: CalendarDate, language: SiteLanguage): string {
  const [year, month, day] = parts(date);
  if (counts(language)) return `${year}年${month}月${day}日`;
  const name = MONTH_NAMES[language][month - 1];
  if (language === "fr") return `${day === 1 ? "1er" : day} ${name} ${year}`;
  if (language === "es") return `${day} de ${name} de ${year}`;
  return `${day} ${name} ${year}`;
}

/** `02-14` -> `14 February`, `14 فبراير`, `14 février`, `14 de febrero`, `2月14日`: a day of every year. */
export function dayAndMonth(monthDay: string, language: SiteLanguage): string {
  const [month, day] = monthDay.split("-").map(Number);
  if (counts(language)) return `${month}月${day}日`;
  const name = MONTH_NAMES[language][month - 1];
  if (language === "fr") return `${day === 1 ? "1er" : day} ${name}`;
  if (language === "es") return `${day} de ${name}`;
  return `${day} ${name}`;
}

/** `Sunday`, `الأحد`: a date's weekday. */
export function weekdayName(date: CalendarDate, language: SiteLanguage): string {
  const [year, month, day] = parts(date);
  return WEEKDAY_NAMES[language][new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/** `2027-02` -> `February 2027`, `فبراير 2027`, `février 2027`, `febrero de 2027`, `2027年2月`. */
export function monthYear(month: string, language: SiteLanguage): string {
  const [year, number] = month.split("-").map(Number);
  if (counts(language)) return `${year}年${number}月`;
  return `${MONTH_NAMES[language][number - 1]}${language === "es" ? " de" : ""} ${year}`;
}
