import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { DAY } from "@/lib/i18n/copy/day";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { localePath } from "@/lib/i18n/paths";
import { defaultOccasionOn, occasionTitle } from "@/lib/occasions/resolve";
import { daysBetween } from "@/lib/pricing/date";
import { MINUTES_PER_DAY } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

// A day page's title and description: what a tab and a link
// preview say about `/day/2027-03-14`. The same facts as the day header: the day's count for
// today and later dates only, day-scoped, never a year's (invariant 6). Pure: `today` is
// passed in.

export type DayMetadataCopy = {
  /** `14 March 2027` */
  readonly title: string;
  readonly description: string;
  readonly path: string;
};

export function dayMetadata({
  date,
  today,
  claimedCount,
  language = "en",
}: {
  date: CalendarDate;
  today: CalendarDate;
  claimedCount: number;
  language?: SiteLanguage;
}): DayMetadataCopy {
  const words = DAY[language].meta;
  const total = MINUTES_PER_DAY;
  const occasion = defaultOccasionOn(date);
  const lead = occasion === null ? "" : `${occasionTitle(occasion, language)}. `;
  const past = daysBetween(today, date) < 0;
  const full = claimedCount >= MINUTES_PER_DAY;

  let facts: string;
  if (claimedCount === 0) {
    facts = fill(past ? words.allOpenPast : words.allOpen, { total });
  } else if (past) {
    facts = full ? words.full : fill(words.eachOnce, { total });
  } else {
    const count = fill(words.count, { count: claimedCount, total });
    facts = full ? count : `${count} ${words.pick}`;
  }

  return { title: formatLongDate(date, language), description: lead + facts, path: localePath(language, `/day/${date}`) };
}
