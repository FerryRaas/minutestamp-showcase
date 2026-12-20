import { formatDollars, formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { SITE_LANGUAGE_DIRECTION, type SiteLanguage } from "@/lib/i18n/languages";
import { localePath } from "@/lib/i18n/paths";
import { refundLine } from "@/lib/legal/policy";
import type { Mailer } from "@/lib/mail/mailer";
import { entryPath, formatNotation } from "@/lib/notation";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";

// The receipt an entry gets the moment its payment lands (an
// immediate receipt naming the exact charge, which is also what keeps a buyer from
// disputing a charge they cannot place). It carries the private link M2d promises: the one
// way, until accounts arrive, for a registrant to hide their name again.
//
// Plain text, as the owner's privacy notices are: it must read the same everywhere. Since
// M7.22 in the language of the site the claim was taken on; an Arabic one goes with a copy
// that a mail client sets right to left (lib/mail/mailer.ts).

export type ReceiptEntry = {
  readonly registryNumber: string;
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly namePublic: boolean;
  readonly priceCents: number;
  readonly currency: string;
  readonly manageToken: string;
  /** When the entry was recorded: the moment the payment landed. */
  readonly stampedAt: string;
  /** A gift, whose card waits on the private page. */
  readonly isGift: boolean;
  /** The site's language the claim was taken in; English if not said. */
  readonly siteLanguage?: SiteLanguage;
};

/** The registrant's private page, which only the receipt names; in its language. */
export function managePath(manageToken: string, language: SiteLanguage = "en"): string {
  return localePath(language, `/manage/${manageToken}`);
}

export function receipt(entry: ReceiptEntry, site: URL): { subject: string; text: string; direction: "ltr" | "rtl" } {
  const language = entry.siteLanguage ?? "en";
  const words = CLAIM[language].receipt;
  const notation = formatNotation(entry.date, entry.minuteIndex);
  const stamp = entry.stampedAt;
  const lines = [
    fill(words.entered, { time: minuteIndexToClock(entry.minuteIndex), date: formatLongDate(entry.date, language) }),
    "",
    fill(words.entry, { number: entry.registryNumber }),
    fill(words.notation, { notation }),
    fill(words.name, { name: entry.displayName }),
    entry.namePublic ? words.publicNote : words.privateNote,
    "",
    fill(words.paid, { amount: formatDollars(entry.priceCents), currency: entry.currency }),
    fill(words.stamped, { date: formatLongDate(stamp.slice(0, 10), language), time: stamp.slice(11, 16) }),
    "",
    // The public page's certificate carries no withheld name; the private page's does.
    fill(entry.namePublic ? words.page : words.pageWithheld, {
      url: new URL(localePath(language, entryPath(entry.date, entry.minuteIndex)), site).href,
    }),
    "",
    ...(entry.isGift ? [words.gift, ""] : []),
    words.keep,
    new URL(managePath(entry.manageToken, language), site).href,
    "",
    `${refundLine(language)} ${words.ask}`,
    "",
    words.footer,
  ];
  return {
    subject: fill(words.subject, { number: entry.registryNumber, notation }),
    text: lines.join("\n"),
    direction: SITE_LANGUAGE_DIRECTION[language],
  };
}

/** Sends it, or does nothing where there is no mailer or no address to send to. */
export async function sendReceipt(
  entry: ReceiptEntry,
  { mailer, to, site }: { mailer: Mailer | null; to: string | null; site: URL },
): Promise<"sent" | "skipped"> {
  if (mailer === null || !to) return "skipped";
  const { subject, text, direction } = receipt(entry, site);
  await mailer.send({ to, subject, text, ...(direction === "rtl" ? { direction } : {}) });
  return "sent";
}
