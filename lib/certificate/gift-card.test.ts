import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import {
  GIFT_CARD_SIZE,
  giftCardFor,
  giftCardPath,
  giftCardText,
  giftCardVersion,
  parseGiftCardFile,
  type GiftCardModel,
} from "@/lib/certificate/gift-card";

// The owner's choices: a card for the person a gifted minute is for, 10 x 15 cm to
// print or send, with their name, the line, who it is from, and a QR code to its page.

const site = new URL("https://minutestamp.com");

const claim = {
  claimId: "0b6f9e0a-3c1d-4f7e-9a51-2d8c4b7e6f10",
  registryNumber: "MS-000342",
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "Layla",
  message: "Welcome, little one",
  occasion: "birth",
  certificateLanguage: "en" as const,
  isGift: true,
  giftFrom: "Mum and Dad",
};

const model: GiftCardModel = giftCardFor(claim, site);

describe("the gift card", () => {
  it("is 10 x 15 cm at 300 dots an inch, a photo print's size", () => {
    expect(GIFT_CARD_SIZE).toEqual({ width: 1200, height: 1800 });
  });

  it("is made from the claim, and opens the entry's page", () => {
    expect(model).toEqual({
      date: "2027-03-14",
      minuteIndex: 581,
      registryNumber: "MS-000342",
      recipient: "Layla",
      message: "Welcome, little one",
      from: "Mum and Dad",
      occasion: "birth",
      language: "en",
      entryUrl: "https://minutestamp.com/minute/2027-03-14/09:41",
    });
  });

  it("says who it is for, the minute, the line and who it is from, in English", () => {
    expect(giftCardText(model)).toEqual({
      direction: "ltr",
      label: "MINUTESTAMP · A BIRTH",
      heading: "A minute, for you",
      recipient: "Layla",
      // The certificate's own words, with its no-break spaces.
      date: "14\u00a0MARCH\u00a02027",
      time: "09:41",
      ordinal: "#582\u00a0of\u00a01440",
      message: "“Welcome, little one”",
      from: "From Mum and Dad",
      address: "minutestamp.com/minute/2027-03-14/09:41",
      registry: "Entry MS-000342",
    });
  });

  it("says it in Arabic, with the Arabic quotation marks", () => {
    const arabic = giftCardText({ ...model, language: "ar", recipient: "ليلى", message: "أهلاً بكِ", from: "ماما وبابا" });
    expect(arabic).toMatchObject({
      direction: "rtl",
      heading: "هذه الدقيقة لك",
      recipient: "ليلى",
      message: "«أهلاً بكِ»",
      from: "من ماما وبابا",
      registry: "رقم القيد MS-000342",
    });
  });

  it("leaves out the line and who it is from when there are none", () => {
    expect(giftCardText({ ...model, message: null, from: null })).toMatchObject({ message: null, from: null });
  });

  it("never uses a banned word", () => {
    for (const language of ["en", "ar"] as const) {
      const text = giftCardText({ ...model, language });
      for (const words of [text.heading, text.from ?? "", text.registry]) expect(bannedWordsIn(language, words), words).toEqual([]);
    }
  });

  it("carries the version of what is drawn in its address, and reads back", () => {
    const version = giftCardVersion(model);
    expect(version).toMatch(/^[0-9a-f]{10}$/);
    expect(giftCardVersion({ ...model, from: "Grandma" })).not.toBe(version);
    const path = giftCardPath(claim.claimId, version);
    expect(path).toBe(`/api/gift-card/${claim.claimId}.${version}.png`);
    expect(parseGiftCardFile(path.split("/").pop() ?? "")).toEqual({ claimId: claim.claimId, version });
  });

  it("reads nothing else as a card's address", () => {
    for (const file of ["MS-000342.png", `${claim.claimId}.png`, `${claim.claimId}.0123456789.jpg`, "not-a-uuid.0123456789.png"]) {
      expect(parseGiftCardFile(file), file).toBeNull();
    }
  });
});
