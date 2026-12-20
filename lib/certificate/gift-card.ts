import { createHash } from "node:crypto";

import { chineseAfter, headlineText, type Headline } from "@/lib/certificate/copy";
import type { CertificateLanguage } from "@/lib/certificate/languages";
import { themeFor } from "@/lib/certificate/themes";
import { entryPath } from "@/lib/notation";
import type { CalendarDate } from "@/lib/pricing/types";

// The gift card: a card
// for the person a gifted minute is for, to print or to send as it is. It says who the
// minute is for, the minute itself in the certificate's own words, the line the buyer wrote,
// who it is from, and carries a QR code that opens the entry's page. It is private: only
// the buyer's pages show it, so what it prints was never read by moderation, and needs not
// be. Pure, but for the hash.

/** 10 x 15 cm at 300 dots an inch (4 x 6 in), the size every photo counter prints. */
export const GIFT_CARD_SIZE = { width: 1200, height: 1800 } as const;

/** Raised whenever the card's drawing changes, so a cached card is drawn again. */
export const GIFT_CARD_LAYOUT_VERSION = 6;

export type GiftCardModel = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly registryNumber: string;
  /** The name on the entry: the person the minute is for. */
  readonly recipient: string;
  readonly message: string | null;
  readonly from: string | null;
  readonly occasion: string | null;
  readonly language: CertificateLanguage;
  /** The entry's page, which the QR code and the printed address open. */
  readonly entryUrl: string;
};

/** What a gift's claim holds that its card needs. */
export type GiftClaim = {
  readonly registryNumber: string;
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly message: string | null;
  readonly occasion: string | null;
  readonly certificateLanguage: CertificateLanguage;
  readonly giftFrom: string | null;
};

export function giftCardFor(claim: GiftClaim, site: URL): GiftCardModel {
  return {
    date: claim.date,
    minuteIndex: claim.minuteIndex,
    registryNumber: claim.registryNumber,
    recipient: claim.displayName,
    message: claim.message,
    from: claim.giftFrom,
    occasion: claim.occasion,
    language: claim.certificateLanguage,
    entryUrl: new URL(entryPath(claim.date, claim.minuteIndex), site).href,
  };
}

export type GiftCardText = Headline & {
  readonly heading: string;
  readonly recipient: string;
  readonly message: string | null;
  readonly from: string | null;
  /** The entry's address as the card prints it, without its scheme. */
  readonly address: string;
  readonly registry: string;
};

const WORDS: Readonly<Record<CertificateLanguage, { heading: string; from: (name: string) => string; quote: (line: string) => string; registry: string }>> = {
  en: { heading: "A minute, for you", from: (name) => `From ${name}`, quote: (line) => `“${line}”`, registry: "Entry" },
  ar: { heading: "هذه الدقيقة لك", from: (name) => `من ${name}`, quote: (line) => `«${line}»`, registry: "رقم القيد" },
  fr: { heading: "Une minute, pour toi", from: (name) => `De la part de ${name}`, quote: (line) => `«\u202f${line}\u202f»`, registry: "Inscription" },
  es: { heading: "Un minuto, para ti", from: (name) => `De ${name}`, quote: (line) => `«${line}»`, registry: "Inscripción" },
  zh: { heading: "送给你的一分钟", from: (name) => `来自${chineseAfter(name)}`, quote: (line) => `“${line}”`, registry: "记录" },
  ja: { heading: "あなたへ、この1分を", from: (name) => `${name}より`, quote: (line) => `「${line}」`, registry: "記録" },
};

/** A line of message set in the quotation marks of the certificate's language (the card's, and the certificate's). */
export function quoteMessage(language: CertificateLanguage, line: string): string {
  return WORDS[language].quote(line);
}

export function giftCardText(model: GiftCardModel): GiftCardText {
  const words = WORDS[model.language];
  const url = new URL(model.entryUrl);
  return {
    ...headlineText(model),
    heading: words.heading,
    recipient: model.recipient,
    message: model.message === null ? null : words.quote(model.message),
    from: model.from === null ? null : words.from(model.from),
    // The colon in the time stays as it is: it reads better printed than `%3A`.
    address: `${url.host}${decodeURIComponent(url.pathname)}`,
    registry: `${words.registry} ${model.registryNumber}`,
  };
}

/** A short hash of everything drawn, so a card's address can be cached for good. */
export function giftCardVersion(model: GiftCardModel): string {
  const drawn = [
    GIFT_CARD_LAYOUT_VERSION,
    model.date,
    model.minuteIndex,
    model.registryNumber,
    model.recipient,
    model.message,
    model.from,
    model.occasion,
    themeFor(model.occasion),
    model.language,
    model.entryUrl,
  ];
  return createHash("sha256").update(JSON.stringify(drawn)).digest("hex").slice(0, 10);
}

/**
 * `/api/gift-card/<claim id>.<version>.png`. The claim's id is the key the
 * buyer's pages already hold; it is never shown in public, unlike the registry number.
 */
export function giftCardPath(claimId: string, version: string): string {
  return `/api/gift-card/${claimId}.${version}.png`;
}

const GIFT_CARD_FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{10})\.png$/;

export function parseGiftCardFile(file: string): { claimId: string; version: string } | null {
  const match = GIFT_CARD_FILE.exec(file);
  return match === null ? null : { claimId: match[1], version: match[2] };
}
