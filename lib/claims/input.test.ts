import { describe, expect, it } from "vitest";

import { DISPLAY_NAME_LIMIT, GIFT_FROM_LIMIT, MESSAGE_LIMIT, parseClaimInput } from "@/lib/claims/input";

// What a claim may carry, checked before anything is taken or charged. The scripts a
// name may use were settled by the owner: Latin and
// Arabic, the two the certificates have fonts for, so a paid certificate never draws a
// name as empty boxes.

/** The registry's today, which decides the range a claim may fall in. */
const TODAY = "2026-09-23";

const valid = {
  date: "2027-03-14",
  minute_index: 581,
  display_name: "M. Okafor",
  message: "For the morning it began.",
  name_public: true,
  occasion: "birth",
  certificate_language: "en",
};

function fails(input: unknown): { field: string; message: string } {
  const result = parseClaimInput(input, TODAY);
  if (result.ok) throw new Error("expected this claim to be refused");
  return { field: result.field, message: result.message };
}

describe("what a claim may carry", () => {
  it("takes a minute of a claimable date, with a name, a message and a choice about showing them", () => {
    const result = parseClaimInput(valid, TODAY);
    expect(result).toEqual({
      ok: true,
      claim: {
        date: "2027-03-14",
        minuteIndex: 581,
        displayName: "M. Okafor",
        message: "For the morning it began.",
        namePublic: true,
        messagePublic: false,
        anniversary: false,
        occasion: "birth",
        certificateLanguage: "en",
        isGift: false,
        giftFrom: null,
        siteLanguage: "en",
      },
    });
  });

  // Nothing is shown unless the registrant chose to show it.
  it("keeps a name to itself unless showing it was chosen", () => {
    const result = parseClaimInput({ ...valid, name_public: undefined }, TODAY);
    expect(result.ok && result.claim.namePublic).toBe(false);
    // The yearly note too is off unless asked for.
    expect(result.ok && result.claim.anniversary).toBe(false);
  });

  // The line beside the name is its own choice, and only a shown name can have it.
  it("shows the message only when the name is shown and the message was chosen too", () => {
    const parse = (extra: Record<string, unknown>) => {
      const result = parseClaimInput({ ...valid, ...extra }, TODAY);
      return result.ok && result.claim.messagePublic;
    };
    expect(parse({ name_public: true })).toBe(false);
    expect(parse({ name_public: true, message_public: true })).toBe(true);
    expect(parse({ name_public: false, message_public: true })).toBe(false);
    expect(parse({ name_public: undefined, message_public: "on" })).toBe(false);
  });

  it("takes a claim with no message and no occasion", () => {
    const result = parseClaimInput({ date: "1987-06-03", minute_index: 0, display_name: "عائلة الحداد", certificate_language: "ar" }, TODAY);
    expect(result.ok && result.claim).toMatchObject({ message: null, occasion: null, displayName: "عائلة الحداد", certificateLanguage: "ar" });
  });

  it("tidies the name and the message rather than refusing them", () => {
    const result = parseClaimInput({ ...valid, display_name: "  M.   Okafor \n", message: "  For the morning.  " }, TODAY);
    expect(result.ok && result.claim).toMatchObject({ displayName: "M. Okafor", message: "For the morning." });
  });

  it("refuses a date outside the range, and an impossible minute", () => {
    expect(fails({ ...valid, date: "1492-01-01" }).field).toBe("date");
    expect(fails({ ...valid, date: "2027-02-30" }).field).toBe("date");
    expect(fails({ ...valid, minute_index: 1440 }).field).toBe("minute_index");
    expect(fails({ ...valid, minute_index: 1.5 }).field).toBe("minute_index");
  });

  it("asks for a name, and holds both fields to their limits", () => {
    expect(fails({ ...valid, display_name: "   " }).field).toBe("display_name");
    expect(fails({ ...valid, display_name: "a".repeat(DISPLAY_NAME_LIMIT + 1) }).message).toContain(String(DISPLAY_NAME_LIMIT));
    expect(fails({ ...valid, message: "a".repeat(MESSAGE_LIMIT + 1) }).message).toContain(String(MESSAGE_LIMIT));
    expect(parseClaimInput({ ...valid, display_name: "a".repeat(DISPLAY_NAME_LIMIT) }, TODAY).ok).toBe(true);
  });

  it("takes Latin and Arabic, with the marks and digits that go with them", () => {
    for (const name of ["M. Okafor", "Zoë Müller-Lévesque", "عائلة الحداد", "أمٌّ وابنتها", "Ana & João, 1998", "O'Neill (Jr.)"]) {
      expect(parseClaimInput({ ...valid, display_name: name }, TODAY).ok, name).toBe(true);
    }
  });

  it("refuses a script the certificates have no font for, and says which", () => {
    for (const name of ["김민지", "Привет", "Ελένη", "अनु", "สมชาย"]) {
      const refusal = fails({ ...valid, display_name: name });
      expect(refusal.field, name).toBe("display_name");
      expect(refusal.message, name).toContain("Latin, Arabic, Chinese or Japanese");
    }
    expect(fails({ ...valid, message: "기록" }).field).toBe("message");
  });

  // Chinese and Japanese, in Han and kana with their own marks, and full-width figures.
  it("takes a name and a line in Chinese or Japanese", () => {
    for (const name of ["李娜", "欧阳明月", "山田はなこ", "𠮷田 花子", "スミス・ジョン", "佐々木", "ゆう〜"]) {
      expect(parseClaimInput({ ...valid, display_name: name }, TODAY).ok, name).toBe(true);
    }
    expect(parseClaimInput({ ...valid, message: "送给我的母亲，2027年３月１４日。" }, TODAY).ok).toBe(true);
    expect(parseClaimInput({ ...valid, message: "「ありがとう」と言いたくて！" }, TODAY).ok).toBe(true);
    expect(parseClaimInput({ ...valid, is_gift: true, gift_from: "爸爸妈妈" }, TODAY).ok).toBe(true);
  });

  it("refuses an emoji, which no certificate font draws either", () => {
    expect(fails({ ...valid, display_name: "M. Okafor 🎉" }).field).toBe("display_name");
  });

  it("refuses an occasion that is not in the catalogue, or not offered on that date", () => {
    expect(fails({ ...valid, occasion: "no-such-occasion" }).field).toBe("occasion");
    expect(fails({ ...valid, occasion: "national-sa" }).field).toBe("occasion");
  });

  it("refuses a language no certificate is drawn in", () => {
    expect(fails({ ...valid, certificate_language: "de" }).field).toBe("certificate_language");
  });

  it("refuses anything that is not a claim at all", () => {
    expect(fails(null).field).toBe("date");
    expect(fails("2027-03-14").field).toBe("date");
  });
});

// Found: the chooser offered every occasion in the catalogue, and a claim took one
// with no design yet, whose certificate then came out classic under its name. An occasion
// is offered only once its design exists.
describe("an occasion with no design yet", () => {
  it("is refused, even on its own date", () => {
    expect(fails({ ...valid, occasion: "pi-day" })).toMatchObject({ field: "occasion" });
    expect(fails({ ...valid, occasion: "adoption" })).toMatchObject({ field: "occasion" });
  });

  it("leaves the designed ones, a country's national day among them", () => {
    for (const occasion of ["birth", "wedding", "eid-al-fitr"]) expect(parseClaimInput({ ...valid, occasion }, TODAY).ok, occasion).toBe(true);
    expect(parseClaimInput({ ...valid, date: "2027-09-23", occasion: "national-sa-saudi-national-day" }, TODAY).ok).toBe(true);
  });
});

// A minute given as a gift, and who it is from, for the card that comes with it.
describe("a gift", () => {
  it("is not a gift unless it is marked as one", () => {
    const result = parseClaimInput(valid, TODAY);
    expect(result.ok && result.claim.isGift).toBe(false);
    expect(result.ok && result.claim.giftFrom).toBeNull();
  });

  it("takes who it is from, tidied, or nobody", () => {
    const from = parseClaimInput({ ...valid, is_gift: true, gift_from: "  Mum   and Dad " }, TODAY);
    expect(from.ok && from.claim).toMatchObject({ isGift: true, giftFrom: "Mum and Dad" });
    const nobody = parseClaimInput({ ...valid, is_gift: "on", gift_from: "   " }, TODAY);
    expect(nobody.ok && nobody.claim).toMatchObject({ isGift: true, giftFrom: null });
    const arabic = parseClaimInput({ ...valid, is_gift: true, gift_from: "ماما وبابا" }, TODAY);
    expect(arabic.ok && arabic.claim.giftFrom).toBe("ماما وبابا");
  });

  it("keeps nothing of who it is from when it is not a gift", () => {
    const result = parseClaimInput({ ...valid, is_gift: false, gift_from: "Mum and Dad" }, TODAY);
    expect(result.ok && result.claim).toMatchObject({ isGift: false, giftFrom: null });
  });

  it("holds who it is from to the rules a name keeps", () => {
    expect(fails({ ...valid, is_gift: true, gift_from: "x".repeat(GIFT_FROM_LIMIT + 1) }).field).toBe("gift_from");
    expect(fails({ ...valid, is_gift: true, gift_from: "Мама" }).field).toBe("gift_from");
    expect(fails({ ...valid, is_gift: true, gift_from: "www.example.com" })).toMatchObject({ field: "gift_from" });
    expect(parseClaimInput({ ...valid, is_gift: true, gift_from: "x".repeat(GIFT_FROM_LIMIT) }, TODAY).ok).toBe(true);
  });
});

// The blocklist stands in front of the reader, and in front of the charge.
describe("what the blocklist turns away", () => {
  it("refuses a name or a message it catches, and says so without naming the word", () => {
    const name = fails({ ...valid, display_name: "www.example.com" });
    expect(name.field).toBe("display_name");
    expect(name.message).toContain("not an address");

    const message = fails({ ...valid, message: "Visit example.com for more" });
    expect(message.field).toBe("message");
    expect(fails({ ...valid, display_name: "MinuteStamp" }).message).toContain("belongs to the registry");
  });

  it("leaves ordinary names alone", () => {
    for (const name of ["M. Okafor", "Scunthorpe", "عائلة الحداد", "Assunta Grassi"]) {
      expect(parseClaimInput({ ...valid, display_name: name }, TODAY).ok, name).toBe(true);
    }
  });
});
