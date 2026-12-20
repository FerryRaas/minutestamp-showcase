import { CERTIFICATE_LANGUAGES, DEFAULT_CERTIFICATE_LANGUAGE, type CertificateLanguage } from "@/lib/certificate/languages";
import { isOccasionOffered } from "@/lib/certificate/themes/offered";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { DEFAULT_SITE_LANGUAGE, isSiteLanguage, type SiteLanguage } from "@/lib/i18n/languages";
import { blockedReason, type BlockedReason } from "@/lib/moderation/blocklist";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { chooserOccasions } from "@/lib/occasions/resolve";
import { isValidMinuteIndex } from "@/lib/pricing/minute";
import { isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// What a claim may carry, checked before a minute is taken or
// anything is charged. Pure, so every rule is tested without a database.
//
// The scripts a name may use were settled by the owner (open question 9): Latin and
// Arabic, the two the certificates carried fonts for, and Chinese and Japanese:
// Han, Hiragana and Katakana with their own marks. A name in another script is refused here,
// where it can be explained, rather than drawn as empty boxes on a paid document.
// A claim also carries the language of the site it was taken on, and is refused
// in it.

export const DISPLAY_NAME_LIMIT = 60;
/** Personalize: a one-line message. */
export const MESSAGE_LIMIT = 140;
/** Who a gift is from, as its card says it: `Mum and Dad`, not a letter. */
export const GIFT_FROM_LIMIT = 40;

/**
 * Letters of the scripts the certificate draws, the marks that go with them, their digits,
 * and the punctuation a name or a line of message uses, Spanish's opening `¿` and `¡` among it
 *, and the marks Chinese and Japanese write with (`、。「」・ー々`) and
 * the full-width forms of the ASCII ones, so a line can be written in its writer's language.
 * Everything else, emoji and Korean included, is out.
 */
const ALLOWED =
  /^[\p{Script=Latin}\p{Script=Arabic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{M}0-9٠-٩۰-۹０-９ .,;:!?¿¡'’"“”«»\-–—&()[\]/،؛؟ـ‌‍、。，．：；！？「」『』（）〈〉《》【】・ー〜～々〆〇]+$/u;

export type ClaimInput = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly message: string | null;
  /** The registrant chose to show the name and message in public. False unless chosen. */
  readonly namePublic: boolean;
  /** The message is shown with the name. Only ever true beside `namePublic`. */
  readonly messagePublic: boolean;
  /** The buyer asked for a short note each year on the date. False unless ticked. */
  readonly anniversary: boolean;
  readonly occasion: string | null;
  readonly certificateLanguage: CertificateLanguage;
  /** The minute is a gift, and a card comes with it. */
  readonly isGift: boolean;
  /** Who the gift is from, for its card alone; null when it says nobody, and always when it is not a gift. */
  readonly giftFrom: string | null;
  /** The site's language when it was taken, which its checkout and receipt speak. */
  readonly siteLanguage: SiteLanguage;
};

export type ClaimField = "date" | "minute_index" | "display_name" | "message" | "occasion" | "certificate_language" | "gift_from";

export type ClaimInputResult =
  | { readonly ok: true; readonly claim: ClaimInput }
  | { readonly ok: false; readonly field: ClaimField; readonly message: string };

const refuse = (field: ClaimField, message: string): ClaimInputResult => ({ ok: false, field, message });

/**
 * What the blocklist caught. Said plainly, without naming the word, and with a way
 * out for a real name that happens to be caught: a person answers the privacy page.
 */
const BLOCKED_WORDS: Record<BlockedReason, "blocked" | "spam" | "reserved"> = {
  refused: "blocked",
  spam: "spam",
  reserved: "reserved",
};

/** Trimmed, with runs of space, tabs and newlines closed up: a display name is one line. */
const oneLine = (value: string) => value.replace(/\s+/gu, " ").trim();

const isTicked = (value: unknown) => value === true || value === "true" || value === "on" || value === 1;

export function parseClaimInput(raw: unknown, today: CalendarDate): ClaimInputResult {
  const body = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : null;
  // The page it came from speaks for it; anything else is English's, as the page was before M7.22.
  const siteLanguage = isSiteLanguage(body?.site_language) ? body.site_language : DEFAULT_SITE_LANGUAGE;
  const words = CLAIM[siteLanguage].refused;
  if (body === null) return refuse("date", words.noClaim);

  const date = body.date;
  if (typeof date !== "string" || !isClaimableDate(date, today)) {
    return refuse("date", words.date);
  }

  const minuteIndex = body.minute_index;
  if (typeof minuteIndex !== "number" || !isValidMinuteIndex(minuteIndex)) {
    return refuse("minute_index", words.minute);
  }

  const displayName = typeof body.display_name === "string" ? oneLine(body.display_name) : "";
  if (displayName.length === 0) return refuse("display_name", words.noName);
  if (displayName.length > DISPLAY_NAME_LIMIT) {
    return refuse("display_name", fill(words.nameLong, { limit: DISPLAY_NAME_LIMIT }));
  }
  if (!ALLOWED.test(displayName)) {
    return refuse("display_name", words.nameScript);
  }
  const blockedName = blockedReason(displayName);
  if (blockedName !== null) return refuse("display_name", words[BLOCKED_WORDS[blockedName]]);

  const rawMessage = typeof body.message === "string" ? oneLine(body.message) : "";
  const message = rawMessage.length === 0 ? null : rawMessage;
  if (message !== null && message.length > MESSAGE_LIMIT) {
    return refuse("message", fill(words.messageLong, { limit: MESSAGE_LIMIT }));
  }
  if (message !== null && !ALLOWED.test(message)) {
    return refuse("message", words.messageScript);
  }
  const blockedMessage = message === null ? null : blockedReason(message);
  if (blockedMessage !== null) return refuse("message", words[BLOCKED_WORDS[blockedMessage]]);

  const occasion = typeof body.occasion === "string" && body.occasion.length > 0 ? body.occasion : null;
  // Only an occasion with a design is offered; one without would come out classic under its name.
  if (occasion !== null && !chooserOccasions(date, defaultOccasionsConfig, isOccasionOffered).some((candidate) => candidate.id === occasion)) {
    return refuse("occasion", words.occasion);
  }

  const language = body.certificate_language ?? DEFAULT_CERTIFICATE_LANGUAGE;
  const certificateLanguage = CERTIFICATE_LANGUAGES.find((candidate) => candidate === language);
  if (certificateLanguage === undefined) {
    return refuse("certificate_language", words.language);
  }

  // Who a gift is from goes on its card alone, never on a public page, and still keeps the
  // rules a name keeps: the card is printed and handed on.
  const isGift = isTicked(body.is_gift);
  const rawFrom = isGift && typeof body.gift_from === "string" ? oneLine(body.gift_from) : "";
  const giftFrom = rawFrom.length === 0 ? null : rawFrom;
  if (giftFrom !== null && giftFrom.length > GIFT_FROM_LIMIT) {
    return refuse("gift_from", fill(words.fromLong, { limit: GIFT_FROM_LIMIT }));
  }
  if (giftFrom !== null && !ALLOWED.test(giftFrom)) {
    return refuse("gift_from", words.fromScript);
  }
  const blockedFrom = giftFrom === null ? null : blockedReason(giftFrom);
  if (blockedFrom !== null) return refuse("gift_from", words[BLOCKED_WORDS[blockedFrom]]);

  return {
    ok: true,
    claim: {
      date,
      minuteIndex,
      displayName,
      message,
      namePublic: isTicked(body.name_public),
      messagePublic: isTicked(body.name_public) && isTicked(body.message_public),
      anniversary: isTicked(body.anniversary),
      occasion,
      certificateLanguage,
      isGift,
      giftFrom,
      siteLanguage,
    },
  };
}
