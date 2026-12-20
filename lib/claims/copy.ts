import { languageName } from "@/lib/certificate/languages";
import type { ClaimInput } from "@/lib/claims/input";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { refundLine } from "@/lib/legal/policy";
import { nextStepLine, priceReasonParts } from "@/lib/minute/copy";
import { formatNotation } from "@/lib/notation";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import type { CalendarDate, PriceQuote } from "@/lib/pricing/types";

// The words of the Review step:
// what is about to be entered, what it costs and why, when that price moves next,
// how long it is held (requirement 3), and the disclosures
// the payments spec requires on the page where the buyer decides, not only in the Terms.
// In the language of the page (lib/i18n/copy/claim.ts); a function not told one
// speaks English.
//
// Those disclosures deny legal effect without the nouns invariant 7 bans, which the draft
// wording in the payments spec uses. The invariant wins; the wording there is a draft
// awaiting the lawyer either way (open question 7).

/** The disclosures, the last with the refund policy said beside the review a name gets. */
export function claimDisclosures(language: SiteLanguage = "en"): string[] {
  const [legal, standing, reviewed] = CLAIM[language].review.disclosures;
  return [legal, standing, `${reviewed} ${refundLine(language)}`];
}

export const CLAIM_DISCLOSURES: readonly string[] = claimDisclosures();

/** What the entry gives, in the order it gives it; a gift gives its card too. */
export function whatYouReceive({ isGift = false, language = "en" }: { isGift?: boolean; language?: SiteLanguage } = {}): string[] {
  const words = CLAIM[language].review;
  return [...words.receives, ...(isGift ? [words.receivesGift] : [])];
}

/** Under the gift choice at Personalize: what the card is, before anyone asks. */
export const GIFT_NOTE = CLAIM.en.form.giftNote;

/** Requirement 3: the price is locked when the claim is taken, for this long. */
export function holdLine(config: PricingConfig = defaultPricingConfig, language: SiteLanguage = "en"): string {
  return fill(CLAIM[language].review.hold, { minutes: config.lock.hold_minutes });
}

/**
 * Said beside the figure, because the figure is the whole of the offer. Prices are
 * inclusive of tax wherever the buyer is, so
 * nothing is added at the card, and a buyer who has been caught out elsewhere can see that
 * before they decide rather than after.
 */
export const TAX_LINE = CLAIM.en.review.tax;

/**
 * Under the buyer's own certificate at Review. The two things a preview cannot show
 * yet, said, since a number of dots and a stamp of this moment would otherwise pass for them.
 */
export const PREVIEW_CAPTION = CLAIM.en.review.previewCaption;

/** The preview, for someone who cannot see it. */
export function previewAlt(notation: string, name: string, language: SiteLanguage = "en"): string {
  return fill(CLAIM[language].review.previewAlt, { notation, name });
}

export type ClaimReview = {
  readonly notation: string;
  readonly price: { readonly amount: string; readonly reason: string };
  /** Null on a past date, which is already on the last step. */
  readonly nextStep: string | null;
  readonly name: { readonly value: string; readonly note: string };
  readonly message: string | null;
  /** Where the line is shown: beside the name once reviewed, or on the certificate alone. Null with no line. */
  readonly messageNote: string | null;
  readonly occasion: string | null;
  readonly language: string;
  /** Null unless the minute is a gift. */
  readonly gift: string | null;
};

export function claimReview({
  claim,
  quote,
  occasionTitle,
  language = "en",
  today,
}: {
  claim: ClaimInput;
  quote: PriceQuote;
  /** The chosen occasion as the site names it, or null for the classic certificate. */
  occasionTitle: string | null;
  /** The page's language, which the review is written in. */
  language?: SiteLanguage;
  /** The registry's today, so a step that comes tomorrow says so. */
  today?: CalendarDate;
}): ClaimReview {
  const words = CLAIM[language].review;
  const from = claim.giftFrom === null ? "" : fill(words.giftFrom, { from: claim.giftFrom });
  return {
    notation: formatNotation(claim.date, claim.minuteIndex),
    price: priceReasonParts(quote, language),
    nextStep: nextStepLine(quote, language, today),
    name: { value: claim.displayName, note: claim.namePublic ? words.publicNote : words.privateNote },
    message: claim.message,
    messageNote: claim.message === null ? null : claim.messagePublic ? words.lineShown : words.lineKept,
    occasion: occasionTitle,
    language: languageName(claim.certificateLanguage, language),
    gift: claim.isGift ? `${from}${words.giftCard}` : null,
  };
}
