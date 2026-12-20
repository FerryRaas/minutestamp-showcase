import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { CLAIM_DISCLOSURES, claimReview, holdLine, PREVIEW_CAPTION, previewAlt, TAX_LINE, whatYouReceive } from "@/lib/claims/copy";
import type { ClaimInput } from "@/lib/claims/input";
import { refundLine } from "@/lib/legal/policy";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { price } from "@/lib/pricing/price";

// The words of the Review step. Everything a
// buyer is told before they pay: what is entered, what it costs and why, when that price
// moves next, how long it is held (requirement 3), and the
// disclosures the payments spec requires on the checkout page itself.

const today = "2026-09-19";
const claim: ClaimInput = {
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  message: "For the morning it began.",
  namePublic: true, messagePublic: true,
  anniversary: false,
  occasion: "birth",
  certificateLanguage: "en",
  isGift: false,
  giftFrom: null,
  siteLanguage: "en",
};

const reviewOf = (input: Partial<ClaimInput> = {}) => {
  const merged = { ...claim, ...input };
  return claimReview({ claim: merged, quote: price(merged.date, merged.minuteIndex, today), occasionTitle: "A birth" });
};

describe("the review before paying", () => {
  it("names the minute, the price and its reason, and when the price moves next", () => {
    const review = reviewOf();
    expect(review.notation).toBe("2027-03-14 · 09:41 · #582");
    expect(review.price).toEqual({ amount: "$8", reason: "180 to 31 days away" });
    expect(review.nextStep).toBe("$8 now. Moves to $10 on 12 February 2027.");
  });

  it("says a past date's price is not moving again", () => {
    expect(reviewOf({ date: "1987-06-03" }).nextStep).toBeNull();
  });

  it("shows the name as the entry will, and says a withheld one is still on the certificate", () => {
    const shown = reviewOf();
    expect(shown.name).toEqual({ value: "M. Okafor", note: "Shown on the entry once a person has reviewed it. And in the home page's strip of recent entries." });

    const withheld = reviewOf({ namePublic: false });
    expect(withheld.name.value).toBe("M. Okafor");
    expect(withheld.name.note).toBe("Kept off the entry page. It is still on your certificate. The home page's strip of recent entries shows only the minute.");
  });

  it("carries the message, the occasion and the language as chosen", () => {
    const review = reviewOf();
    expect(review.message).toBe("For the morning it began.");
    expect(review.occasion).toBe("A birth");
    expect(review.language).toBe("English");
    expect(reviewOf({ message: null, certificateLanguage: "ar" })).toMatchObject({ message: null, language: "Arabic" });
  });

  // A gift says who it is from and that a card comes with it.
  it("says a gift is one, who it is from, and that a card comes with it", () => {
    expect(reviewOf().gift).toBeNull();
    expect(reviewOf({ isGift: true, giftFrom: "Mum and Dad" }).gift).toBe("From Mum and Dad. A card comes with it, to print or send.");
    expect(reviewOf({ isGift: true, giftFrom: null }).gift).toBe("A card comes with it, to print or send.");
  });

  it("says how long the price is held, in the minutes the config holds", () => {
    expect(holdLine()).toBe("Once you go to pay, this price is held for 15 minutes, and the minute with it.");
    expect(holdLine({ ...defaultPricingConfig, lock: { hold_minutes: 20 } })).toContain("20 minutes");
  });

  it("says the figure is the whole charge, because Paddle would otherwise add to it", () => {
    // A $7 minute was charged at $8.05 in the sandbox, tax added on top of a price
    // the page had already named. Prices are inclusive now, and the page says so.
    expect(TAX_LINE).toContain("Tax included");
    expect(TAX_LINE).toContain("wherever you are");
  });

  it("lists what the entry gives, without promising anything it does not", () => {
    expect(whatYouReceive()).toEqual([
      "The minute entered in the registry, once, under the name you chose.",
      "A public page at its notation, to share.",
      "A certificate to download, print or frame.",
    ]);
    expect(whatYouReceive({ isGift: true }).at(-1)).toBe("A card for the person it is for, 10 × 15 cm, to print or send.");
  });

  it("carries the disclosures on the page where the buyer decides", () => {
    expect(CLAIM_DISCLOSURES).toHaveLength(3);
    expect(CLAIM_DISCLOSURES[0]).toContain("no legal right");
    expect(CLAIM_DISCLOSURES[1]).toContain("no standing anywhere else");
    // The refund rule is written once, in lib/legal/policy.ts, and said here.
    expect(CLAIM_DISCLOSURES[2]).toContain("read by a person");
    expect(CLAIM_DISCLOSURES[2]).toContain(refundLine());
  });

  it("uses none of the words the product never uses, disclosures included", () => {
    const review = reviewOf();
    const words = [
      review.notation, review.price.reason, review.nextStep ?? "", review.name.note, review.occasion ?? "",
      holdLine(), TAX_LINE, ...whatYouReceive(), ...CLAIM_DISCLOSURES,
    ];
    expect(bannedWordsIn("en", words.join("\n"))).toEqual([]);
  });
});

// The buyer's own certificate at Review, and the two lines that go with it.
describe("the certificate preview", () => {
  it("says what is not on it yet, and why", () => {
    expect(PREVIEW_CAPTION).toBe("A preview. The registry number is set when you pay, and the stamp will show the moment you do.");
  });

  it("describes itself to someone who cannot see it", () => {
    expect(previewAlt("2027-03-14 · 09:41 · #582", "M. Okafor")).toBe(
      "A preview of your certificate for 2027-03-14 · 09:41 · #582, in the name of M. Okafor.",
    );
  });

  it("uses none of the words the product never uses", () => {
    expect(bannedWordsIn("en", `${PREVIEW_CAPTION}
${previewAlt("2027-03-14 · 09:41 · #582", "M. Okafor")}`)).toEqual([]);
  });
});
