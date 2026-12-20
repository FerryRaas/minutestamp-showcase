import { and, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, payments } from "@/db/schema";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { ANNIVERSARY } from "@/lib/i18n/copy/anniversary";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { isSiteLanguage, SITE_LANGUAGE_DIRECTION, type SiteLanguage } from "@/lib/i18n/languages";
import { localePath } from "@/lib/i18n/paths";
import type { Mailer } from "@/lib/mail/mailer";
import { entryPath, formatNotation } from "@/lib/notation";
import { isLeapYear } from "@/lib/pricing/date";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

// The yearly note: a short email on the date of an entry's minute,
// each year after the one it was entered, to the address its payment came with, and only if
// the buyer ticked the box on the Review step. The daily job below sends it; the private
// page turns it off. Nothing here reads the clock: `today` is given.

/**
 * The month-and-day values (`MM-DD`) whose anniversary falls on `today`. A date of 29 February
 * has its anniversary on 28 February in a year that has no 29th, so it is never skipped.
 */
export function anniversaryDays(today: CalendarDate): readonly string[] {
  const monthDay = today.slice(5);
  return monthDay === "02-28" && !isLeapYear(Number(today.slice(0, 4))) ? ["02-28", "02-29"] : [monthDay];
}

export type AnniversaryEntry = {
  readonly registryNumber: string;
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly manageToken: string;
  readonly siteLanguage: SiteLanguage;
};

/** The note, in the language the claim was taken in; an Arabic one goes set right to left. */
export function anniversaryMail(entry: AnniversaryEntry, site: URL): { subject: string; text: string; direction: "ltr" | "rtl" } {
  const language = entry.siteLanguage;
  const words = ANNIVERSARY[language].mail;
  const notation = formatNotation(entry.date, entry.minuteIndex);
  const lines = [
    fill(words.intro, { time: minuteIndexToClock(entry.minuteIndex), date: formatLongDate(entry.date, language), name: entry.displayName }),
    words.holds,
    "",
    fill(words.page, { url: new URL(localePath(language, entryPath(entry.date, entry.minuteIndex)), site).href }),
    fill(words.manage, { url: new URL(localePath(language, `/manage/${entry.manageToken}`), site).href }),
    "",
    words.stop,
    "",
    CLAIM[language].receipt.footer,
  ];
  return { subject: fill(words.subject, { notation }), text: lines.join("\n"), direction: SITE_LANGUAGE_DIRECTION[language] };
}

export type AnniversaryOutcome = { readonly sent: number; readonly failed: number };

/**
 * One day's notes. Each entry is claimed for the year before it is sent (its last year set),
 * so a second run, or two at once, cannot send twice; a send that fails gives the year back,
 * so the next run of the same day tries again.
 */
export async function sendAnniversaries<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  { mailer, site, today }: { mailer: Mailer | null; site: URL; today: CalendarDate },
): Promise<AnniversaryOutcome> {
  if (mailer === null) return { sent: 0, failed: 0 };
  const year = Number(today.slice(0, 4));
  const due = await db
    .select({
      id: claims.id,
      registryNumber: claims.registryNumber,
      date: claims.claimDate,
      minuteIndex: claims.minuteIndex,
      displayName: claims.displayName,
      manageToken: claims.manageToken,
      siteLanguage: claims.siteLanguage,
      lastYear: claims.anniversaryLastYear,
      to: payments.buyerEmail,
    })
    .from(claims)
    .innerJoin(payments, eq(payments.id, claims.paymentId))
    .where(
      and(
        eq(claims.status, "active"),
        eq(claims.anniversaryOptIn, true),
        isNotNull(payments.buyerEmail),
        inArray(sql`to_char(${claims.claimDate}, 'MM-DD')`, [...anniversaryDays(today)]),
        sql`extract(year from ${claims.claimDate}) < ${year}`,
        or(isNull(claims.anniversaryLastYear), lt(claims.anniversaryLastYear, year)),
      ),
    );

  let sent = 0;
  let failed = 0;
  for (const row of due) {
    const [claimed] = await db
      .update(claims)
      .set({ anniversaryLastYear: year })
      .where(and(eq(claims.id, row.id), eq(claims.anniversaryOptIn, true), or(isNull(claims.anniversaryLastYear), lt(claims.anniversaryLastYear, year))))
      .returning({ id: claims.id });
    if (claimed === undefined || row.to === null) continue;
    try {
      const { subject, text, direction } = anniversaryMail(
        { ...row, siteLanguage: isSiteLanguage(row.siteLanguage) ? row.siteLanguage : "en" },
        site,
      );
      await mailer.send({ to: row.to, subject, text, ...(direction === "rtl" ? { direction } : {}) });
      sent += 1;
    } catch {
      await db.update(claims).set({ anniversaryLastYear: row.lastYear }).where(eq(claims.id, row.id));
      failed += 1;
    }
  }
  return { sent, failed };
}
