import { describe, expect, it } from "vitest";

import { certificateText, ordinalWord } from "@/lib/certificate/copy";
import type { CertificateModel } from "@/lib/certificate/model";

// The certificate's words in each language.
// Dates and times hold together with no-break spaces.

const NBSP = " ";
const nb = (text: string) => text.replaceAll("_", NBSP);

const model: CertificateModel = {
  kind: "entry",
  date: "2027-03-14",
  minuteIndex: 581,
  registryNumber: "MS-000342",
  displayName: "M. Okafor",
  stampedAt: "2026-09-01T10:15:42.000Z",
  isFirstOnDate: true,
  occasion: null,
  language: "en",
};

const label = (occasion: string | null, language: CertificateModel["language"]) =>
  certificateText({ ...model, occasion, language }).label;

describe("ordinal words", () => {
  it.each([
    [1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [11, "11th"], [12, "12th"], [13, "13th"],
    [21, "21st"], [22, "22nd"], [101, "101st"], [111, "111th"], [582, "582nd"], [1413, "1413th"],
    [1422, "1422nd"], [1440, "1440th"],
  ])("writes %i as %s", (value, word) => {
    expect(ordinalWord(value)).toBe(word);
  });
});

describe("the English certificate", () => {
  const text = certificateText(model);

  it("reads left to right", () => {
    expect(text.direction).toBe("ltr");
  });

  it("names the registrant once moderation has approved the name", () => {
    expect(text.body).toEqual([
      { text: "This entry records that ", name: false },
      { text: "M. Okafor", name: true },
      { text: nb(" claimed minute_09:41 of 14_March_2027, the 582nd of that day’s 1440_minutes."), name: false },
    ]);
  });

  it("reads as a whole sentence without a name (settled in M2)", () => {
    expect(certificateText({ ...model, displayName: null }).body).toEqual([
      { text: nb("This entry records that minute_09:41 of 14_March_2027 was claimed, the 582nd of that day’s 1440_minutes."), name: false },
    ]);
  });

  it("sets the date, time, ordinal, stamp and small print", () => {
    expect(text.date).toBe(nb("14_MARCH_2027"));
    expect(text.time).toBe("09:41");
    expect(text.ordinal).toBe(nb("#582_of_1440"));
    expect(text.stamp).toBe(nb("Stamped 1_September_2026, 10:15_UTC."));
    expect(text.registryLabel).toBe("REGISTRY NUMBER");
    expect(text.registryNumber).toBe("MS-000342");
    expect(text.firstEntry).toBe("FIRST ENTRY");
    expect(text.disclosure).toBe("A novelty entry. Confers no legal right.");
    expect(certificateText({ ...model, isFirstOnDate: false }).firstEntry).toBeNull();
  });
});

describe("the Arabic certificate", () => {
  const arabic: CertificateModel = { ...model, displayName: "عائلة الحداد", language: "ar", occasion: "eid-al-fitr" };
  const text = certificateText(arabic);

  it("reads right to left", () => {
    expect(text.direction).toBe("rtl");
  });

  it("names the registrant without naming a gender", () => {
    expect(text.body).toEqual([
      { text: nb("يُثبت هذا القيد تسجيل الدقيقة_09:41 من يوم 14_مارس_2027 باسم "), name: false },
      { text: "عائلة الحداد", name: true },
      { text: nb("، وهي الدقيقة 582 من دقائق ذلك اليوم البالغة_1440."), name: false },
    ]);
  });

  it("is recast without a name until moderation approves one", () => {
    expect(certificateText({ ...arabic, displayName: null }).body).toEqual([
      { text: nb("يُثبت هذا القيد تسجيل الدقيقة_09:41 من يوم 14_مارس_2027، وهي الدقيقة 582 من دقائق ذلك اليوم البالغة_1440."), name: false },
    ]);
  });

  it("sets the date, time, ordinal, stamp and small print, with Western digits", () => {
    expect(text.date).toBe(nb("14_مارس_2027"));
    expect(text.time).toBe("09:41");
    expect(text.ordinal).toBe(nb("#582_من_1440"));
    expect(text.stamp).toBe(nb("خُتم في 1_سبتمبر_2026، الساعة_10:15_UTC."));
    expect(text.registryLabel).toBe("رقم القيد");
    expect(text.registryNumber).toBe("MS-000342");
    expect(text.firstEntry).toBe("أول قيد");
    expect(text.disclosure).toBe("قيد تذكاري، لا يترتب عليه أي حق قانوني.");
  });

  it("names the months as مارس does, not آذار", () => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    months.forEach((month, index) => {
      const date = `2027-${String(index + 1).padStart(2, "0")}-01`;
      expect(certificateText({ ...arabic, date }).date).toBe(`1${NBSP}${month}${NBSP}2027`);
    });
  });
});

describe("the label above the date", () => {
  it("is the brand alone on a classic certificate", () => {
    expect(label(null, "en")).toBe("MINUTESTAMP");
    expect(label(null, "ar")).toBe("MINUTESTAMP");
    expect(label("no-such-occasion", "en")).toBe("MINUTESTAMP");
  });

  it("names the occasion, with a typographic apostrophe in English", () => {
    expect(label("valentines-day", "en")).toBe("MINUTESTAMP · VALENTINE’S DAY");
    expect(label("valentines-day", "ar")).toBe("MINUTESTAMP · عيد الحب");
    expect(label("birth", "en")).toBe("MINUTESTAMP · A BIRTH");
    expect(label("birth", "ar")).toBe("MINUTESTAMP · ولادة");
  });

  it("drops the qualifier the chooser needs", () => {
    expect(label("mothers-day-arab-world", "en")).toBe("MINUTESTAMP · MOTHER’S DAY");
    expect(label("fathers-day-southern-europe", "en")).toBe("MINUTESTAMP · FATHER’S DAY");
    expect(label("qixi", "ar")).toBe("MINUTESTAMP · عيد الحب الصيني");
  });

  it("drops it in full-width brackets too, as Chinese and Japanese write them", () => {
    expect(label("thanksgiving-us", "en")).toBe("MINUTESTAMP · THANKSGIVING");
    expect(label("thanksgiving-us", "zh")).toBe("MINUTESTAMP · 感恩节");
    expect(label("thanksgiving-canada", "ja")).toBe("MINUTESTAMP · 感謝祭");
    expect(label("thanksgiving-canada", "fr")).toBe("MINUTESTAMP · ACTION DE GRÂCE");
  });

  it("names a national day's country unless the day's name already does", () => {
    expect(label("national-ca-canada-day", "en")).toBe("MINUTESTAMP · CANADA DAY");
    expect(label("national-gh-independence-day", "en")).toBe("MINUTESTAMP · INDEPENDENCE DAY · GHANA");
    expect(label("national-sa-saudi-national-day", "en")).toBe("MINUTESTAMP · SAUDI NATIONAL DAY");
    expect(label("national-gb-eng-saint-georges-day", "en")).toBe("MINUTESTAMP · SAINT GEORGE’S DAY · ENGLAND");
    expect(label("national-il-independence-day", "en")).toBe("MINUTESTAMP · INDEPENDENCE DAY · ISRAEL");
  });

  it("always names the country in Arabic, where every national day is اليوم الوطني", () => {
    expect(label("national-ca-canada-day", "ar")).toBe("MINUTESTAMP · اليوم الوطني · كندا");
    expect(label("national-sa-saudi-national-day", "ar")).toBe("MINUTESTAMP · اليوم الوطني · المملكة العربية السعودية");
    expect(label("national-np-constitution-day", "ar")).toBe("MINUTESTAMP · يوم الدستور · نيبال");
  });
});
