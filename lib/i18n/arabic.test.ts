import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { composeMinuteCard } from "@/lib/certificate/render";
import { claimDisclosures, claimReview, whatYouReceive } from "@/lib/claims/copy";
import { parseClaimInput } from "@/lib/claims/input";
import { managePath, receipt, sendReceipt } from "@/lib/claims/receipt";
import { refundLine } from "@/lib/legal/policy";
import { rightToLeftHtml, type Mail } from "@/lib/mail/mailer";
import { commandsFor } from "@/lib/day/command";
import { dateBandLabel, dayHeader } from "@/lib/day/header";
import { dayMetadata } from "@/lib/day/metadata";
import { monthsOfYear, weekdayInitial } from "@/lib/day/navigation";
import { minutePopover } from "@/lib/day/popover";
import { finderDateMessage, finderMinute, parseFinderChoice } from "@/lib/home/finder";
import { glideSteps, pricesFinePrint } from "@/lib/home/prices";
import { stampedOn, timeAgo } from "@/lib/home/recent";
import { SHOWCASE, showcaseName, showcaseNote } from "@/lib/home/showcase";
import { longDate, monthYear, weekdayName } from "@/lib/i18n/dates";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";
import { firstEntryHook, minuteMetadata, nextStepLine, priceReasonParts, stampLine, statusLabel } from "@/lib/minute/copy";
import { composeDayCard, dayCardModel, dayCardPath } from "@/lib/share/day-card";
import { loadSharePalette } from "@/lib/share/palette";
import type { DayView } from "@/lib/registry/types";
import { claimableRange, price } from "@/lib/pricing/price";

// The words the site composes from its data, as an Arabic page writes them. Arabic
// keeps Western digits and the certificate's months, and every sentence is held to
// the Arabic banned words (invariant 7).

describe("an Arabic date", () => {
  it("is written day first, with the certificate's months and Western digits", () => {
    expect(longDate("2027-03-14", "ar")).toBe("14 مارس 2027");
    expect(weekdayName("2027-03-14", "ar")).toBe("الأحد");
    expect(monthYear("2027-02", "ar")).toBe("فبراير 2027");
    expect(longDate("2027-03-14", "en")).toBe("14 March 2027");
  });
});

describe("the Arabic home page's finder", () => {
  const today = "2026-09-26";

  it("says what a date outside the range is, and what a time must look like", () => {
    const { end } = claimableRange(today);
    expect(finderDateMessage(today, "ar")).toBe(`أدخل تاريخًا بين 1 يناير 1950 و${longDate(end, "ar")}.`);
    expect(parseFinderChoice({ date: "2027-03-14", time: "25:00", hourOnly: false }, today, "ar")).toEqual({
      ok: false,
      field: "time",
      message: "أدخل الوقت بصيغة HH:MM، من 00:00 إلى 23:59.",
    });
  });

  it("describes an open minute, its price and a past date's first entry", () => {
    const copy = finderMinute({ date: "1987-06-03", minuteIndex: 581, status: "available", claimedCount: 0, today, language: "ar" });
    expect(copy.statusLabel).toBe("متاحة");
    expect(copy.price?.reason).toBe("بعد أن يمضي التاريخ");
    expect(copy.hook).toBe("ستسجّل أول قيد من 1440 ليوم 3 يونيو 1987.");
    expect(statusLabel("pending", "ar")).toBe("يجري تسجيلها");
    expect(statusLabel("claimed", "ar")).toBe("مسجّلة");
  });

  it("names the window its date's step covers", () => {
    const quote = price("2026-10-10", 581, today);
    expect(priceReasonParts(quote, "ar")).toEqual({ reason: "آخر 30 يومًا", amount: "$10" });
    expect(firstEntryHook({ date: "2027-03-14", claimedCount: 0, today, language: "ar" })).toBeNull();
  });
});

describe("the Arabic prices", () => {
  it("walk the four steps with their days in Arabic, the counted noun agreeing with each number", () => {
    expect(glideSteps(defaultPricingConfig, "ar")).toEqual([
      { band: "catalogue", name: "مفتوح", amount: "$6", when: "قبل التاريخ بأكثر من 180 يومًا" },
      { band: "approaching", name: "يقترب", amount: "$8", when: "قبل التاريخ بـ180 إلى 31 يومًا" },
      { band: "imminent", name: "وشيك", amount: "$10", when: "آخر 30 يومًا" },
      { band: "archive", name: "الأرشيف", amount: "$12", when: "بعد أن يمضي التاريخ" },
    ]);
  });

  it("name what costs more, and follow the config as the English does", () => {
    expect(bare(pricesFinePrint(defaultPricingConfig, "ar"))).toBe(
      "الأسعار أعلاه لدقيقة عادية في يوم عادي. الأيام المميزة والاستثنائية (×1.25 و×1.5، مثل أحد الاعتدالين أو 14 فبراير) أغلى ثمنًا. " +
        "وكلها تصعد الدرجات نفسها، ولا ينخفض سعر أي منها.",
    );
    const dearer: PricingConfig = {
      ...defaultPricingConfig,
      minutes: { ...defaultPricingConfig.minutes, hour_mark_cents: 900, pattern_cents: 1100, pattern_minutes: ["11:11"] },
      dates: { ...defaultPricingConfig.dates, notable_days_of_month: [13] },
    };
    const line = bare(pricesFinePrint(dearer, "ar"));
    expect(line).toContain("رؤوس الساعات ($9)، الدقائق المميزة الأرقام مثل 11:11 ($11)، والأيام المميزة");
    expect(line).toContain("مثل اليوم 13 من الشهر أو 14 فبراير");
    expect(bannedWordsIn("ar", line)).toEqual([]);
  });
});

describe("Recently entered, in Arabic", () => {
  const stamp = "2026-09-18T21:07:00Z";
  const at = (iso: string) => Date.parse(iso);

  it("says how long ago with each count's own form", () => {
    expect(timeAgo(stamp, at("2026-09-18T21:07:30Z"), "ar")).toBe("الآن");
    expect(timeAgo(stamp, at("2026-09-18T21:08:30Z"), "ar")).toBe("منذ دقيقة");
    expect(timeAgo(stamp, at("2026-09-18T21:09:30Z"), "ar")).toBe("منذ دقيقتين");
    expect(timeAgo(stamp, at("2026-09-18T21:12:00Z"), "ar")).toBe("منذ 5 دقائق");
    expect(timeAgo(stamp, at("2026-09-18T21:51:00Z"), "ar")).toBe("منذ 44 دقيقة");
    expect(timeAgo(stamp, at("2026-09-19T20:00:00Z"), "ar")).toBe("منذ 22 ساعة");
    expect(timeAgo(stamp, at("2026-09-19T21:07:30Z"), "ar")).toBe("أمس");
    expect(timeAgo(stamp, at("2026-09-25T21:07:30Z"), "ar")).toBe("منذ 7 أيام");
    expect(timeAgo(stamp, at("2026-11-01T00:00:00Z"), "ar")).toBe("في 18 سبتمبر 2026");
    expect(stampedOn(stamp, "ar")).toBe("18 سبتمبر 2026، 21:07 UTC");
  });
});

describe("the Arabic showcase", () => {
  it("names each sample in Arabic", () => {
    const classic = SHOWCASE.find((item) => item.theme === "classic");
    const wedding = SHOWCASE.find((item) => item.theme === "wedding");
    expect(classic && [showcaseName(classic, "ar"), showcaseNote(classic, "ar")]).toEqual(["كلاسيكية", "بلا مناسبة"]);
    expect(wedding && showcaseName(wedding, "ar")).not.toBe(wedding && showcaseName(wedding, "en"));
  });
});

describe("the command bar on an Arabic page", () => {
  const context = { shownDate: "2027-12-25", today: "2026-09-16", range: claimableRange("2026-09-16"), language: "ar" as const };

  it("answers in Arabic", () => {
    expect(commandsFor("09:41", context)).toEqual([
      { kind: "minute", date: "2027-12-25", minuteIndex: 581, label: "2027-12-25 · 09:41 · #582", detail: "25 ديسمبر 2027" },
    ]);
    expect(commandsFor("", context)[0]).toMatchObject({ kind: "day", detail: "اليوم" });
    expect(commandsFor("2027-03-14", context)).toEqual([{ kind: "day", date: "2027-03-14", label: "14 مارس 2027", detail: "الأحد" }]);
  });

  it("reads a date with an Arabic month, and an occasion or a country named in either language", () => {
    expect(commandsFor("14 مارس 2027", context)[0]).toMatchObject({ kind: "day", date: "2027-03-14" });
    expect(commandsFor("السعودية", context)[0]).toMatchObject({ kind: "occasion", label: "اليوم الوطني · المملكة العربية السعودية" });
    expect(commandsFor("christmas", context)[0]).toMatchObject({ kind: "occasion", label: "عيد الميلاد" });
    // Without its hamza, as it is often typed.
    expect(commandsFor("عيد الام", context)[0]).toMatchObject({ kind: "occasion" });
  });
});

// Batch 2: the grid and the entry page.
const LRI = "\u2066";
const PDI = "\u2069";
/** Without the isolates that keep a price whole inside an Arabic sentence. */
const bare = (text: string | null) => (text ?? "").replaceAll(LRI, "").replaceAll(PDI, "");

function emptyDay(date: string): DayView {
  return { date, claimed_count: 0, cells: Array.from({ length: 1440 }, (_, minute_index) => ({ minute_index, status: "available" as const })) } as unknown as DayView;
}

describe("the Arabic day", () => {
  const today = "2026-09-26";

  it("heads a date to come with its count, its price and when the price moves", () => {
    const header = dayHeader({ date: "2026-10-10", today, claimedCount: 5, language: "ar" });
    expect(header.title).toBe("10 أكتوبر 2026");
    expect(header.tally).toBe("5 من 1440 دقيقة مسجّلة");
    expect(header.claimed).toEqual({ label: "الدقائق المسجّلة", value: "5", detail: "من 1440" });
    expect(header.price).toEqual({ label: "الدقيقة العادية", value: "$10", detail: "الآن" });
    expect(header.nextStep).toEqual({ label: "درجة السعر التالية", value: "$12", detail: "بعد 10 أكتوبر 2026" });
    expect(bare(header.priceLine)).toBe("$10 الآن، ويصبح $12 بعد 10 أكتوبر 2026");
  });

  it("gives a past date no count, and the first entry while it holds", () => {
    const header = dayHeader({ date: "1987-06-03", today, claimedCount: 0, language: "ar" });
    expect(header.claimed).toBeNull();
    expect(header.hook).toBe("أول قيد من 1440 لهذا التاريخ");
    expect(dateBandLabel("2027-02-14", "ar")).toBe("يوم استثنائي");
    expect(dateBandLabel("2027-03-15", "ar")).toBeNull();
  });

  it("says what its tab and link preview say, at its Arabic address", () => {
    const copy = dayMetadata({ date: "2027-02-14", today, claimedCount: 0, language: "ar" });
    expect(copy).toEqual({
      title: "14 فبراير 2027",
      description: "عيد الحب. الدقائق الـ1440 كلها ما زالت متاحة. اختر واحدة ليختمها السجل باسمك.",
      path: "/ar/day/2027-02-14",
    });
    expect(dayMetadata({ date: "2027-02-14", today, claimedCount: 3, language: "ar" }).description).toBe(
      "عيد الحب. 3 من 1440 دقيقة مسجّلة. اختر واحدة ما زالت متاحة ليختمها السجل باسمك.",
    );
  });

  it("names the weekdays and months as Arabic calendars do", () => {
    expect(weekdayInitial("2026-09-27", "ar")).toBe("ح");
    expect(weekdayInitial("2026-09-26", "ar")).toBe("س");
    expect(monthsOfYear(2027, today, "ar")[2]).toMatchObject({ month: "2027-03", short: "مارس" });
  });

  it("opens a minute's popover in Arabic", () => {
    const popover = minutePopover({ date: "2026-10-10", minuteIndex: 581, status: "available", displayName: null, today, language: "ar" });
    expect(popover).toMatchObject({ statusLabel: "متاحة", price: { amount: "$10", reason: "آخر 30 يومًا" } });
  });

  it("draws its link preview in Arabic, at an address of its own", async () => {
    const model = dayCardModel("2027-02-14", emptyDay("2027-02-14"), today, "ar");
    expect(model).toMatchObject({ language: "ar", title: "14 فبراير 2027", label: "عيد الحب", tally: "0 من 1440 دقيقة مسجّلة" });
    expect(dayCardPath(model)).toMatch(/^\/api\/day-card\/2027-02-14\.ar\.png\?v=[0-9a-f]{10}$/);
    expect(dayCardPath(model)).not.toBe(dayCardPath(dayCardModel("2027-02-14", emptyDay("2027-02-14"), today)));
    const composition = await composeDayCard(model, await loadSharePalette());
    expect(composition.missingGlyphs).toBe(0);
    expect(bannedWordsIn("ar", `${model.title}
${model.label}
${model.tally}
${model.alt}`)).toEqual([]);
  });
});

describe("the Arabic entry page", () => {
  const today = "2026-09-26";

  it("says when the price moves, and when an entry was stamped", () => {
    expect(bare(nextStepLine(price("2026-10-10", 581, today), "ar"))).toBe("$10 الآن، ويصبح $12 بعد 10 أكتوبر 2026.");
    expect(stampLine("2026-09-01T10:15:00Z", "ar")).toBe("خُتم في السجل يوم 1 سبتمبر 2026، الساعة 10:15 UTC.");
  });

  it("describes a minute for its tab and link preview, at its Arabic address", () => {
    expect(minuteMetadata("2027-03-14", 581, null, "ar")).toEqual({
      title: "2027-03-14 · 09:41 · #582",
      description: "لا قيد بعد للدقيقة 09:41 من يوم 14 مارس 2027.",
      path: "/ar/minute/2027-03-14/09:41",
      indexable: false,
    });
    // A moment says what it is known for, in Arabic too.
    expect(minuteMetadata("1969-07-21", 176, null, "ar").description).toBe("الخطوة الأولى على القمر. لا قيد بعد للدقيقة 02:56 من يوم 21 يوليو 1969.");
  });

  it("draws the card of a minute with no entry in Arabic, every glyph found", async () => {
    const card = await composeMinuteCard({ date: "1969-07-21", minuteIndex: 176, language: "ar" });
    expect(card.missingGlyphs).toBe(0);
  });
});

// Batch 3: the claim, its payment and its receipt.
describe("an Arabic claim", () => {
  const today = "2026-09-26";
  const body = { date: "2027-03-14", minute_index: 581, display_name: "سارة", message: "", name_public: false, certificate_language: "ar", site_language: "ar" };

  it("carries the site's language, and is refused in it", () => {
    const parsed = parseClaimInput(body, today);
    expect(parsed.ok && parsed.claim.siteLanguage).toBe("ar");
    expect(parseClaimInput({ ...body, display_name: "" }, today)).toMatchObject({ ok: false, field: "display_name", message: "أضف الاسم الذي سيُقيَّد." });
    expect(parseClaimInput({ ...body, display_name: "x".repeat(61) }, today)).toMatchObject({ message: "لا يتجاوز الاسم 60 حرفًا." });
    // A claim that names no language, or one the site does not have, is English's.
    expect(parseClaimInput({ ...body, site_language: "de" }, today)).toMatchObject({ ok: true, claim: { siteLanguage: "en" } });
  });

  it("is reviewed in Arabic, with the disclosures and the refund rule", () => {
    const parsed = parseClaimInput({ ...body, is_gift: true, gift_from: "ماما وبابا" }, today);
    if (!parsed.ok) throw new Error(parsed.message);
    const review = claimReview({ claim: parsed.claim, quote: price("2027-03-14", 581, today), occasionTitle: null, language: "ar" });
    expect(review).toMatchObject({ language: "العربية", name: { note: "لا يظهر على صفحة القيد، ويبقى على شهادتك. ويعرض شريط القيود الحديثة في الصفحة الرئيسية الدقيقة وحدها." }, gift: "من ماما وبابا. تأتي معها بطاقة للطباعة أو الإرسال." });
    expect(refundLine("ar")).toBe("يُردّ المبلغ كاملًا إن رفضنا الاسم، أو عند الطلب خلال 48 ساعة من الدفع.");
    expect(claimDisclosures("ar")[2]).toBe(`يقرأ شخصٌ الأسماء والرسائل قبل أن تظهر. ${refundLine("ar")}`);
    expect(whatYouReceive({ isGift: true, language: "ar" })).toHaveLength(4);
    const words = [...claimDisclosures("ar"), ...whatYouReceive({ isGift: true, language: "ar" }), review.name.note, review.gift ?? ""].join("\n");
    expect(bannedWordsIn("ar", words)).toEqual([]);
  });
});

describe("an Arabic receipt", () => {
  const site = new URL("https://minutestamp.example");
  const entry = {
    registryNumber: "MS-000342",
    date: "2027-03-14",
    minuteIndex: 581,
    displayName: "سارة",
    namePublic: false,
    priceCents: 1100,
    currency: "USD",
    manageToken: "7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6",
    stampedAt: "2026-09-20T10:15:42.000Z",
    isGift: true,
    siteLanguage: "ar" as const,
  };

  it("says what was entered in Arabic, and links to the Arabic pages", () => {
    const { subject, text, direction } = receipt(entry, site);
    expect(direction).toBe("rtl");
    expect(subject).toBe("القيد MS-000342: 2027-03-14 · 09:41 · #582");
    expect(text).toContain("قُيّدت الدقيقة 09:41 من يوم 14 مارس 2027 في السجل.");
    expect(text).toContain("المدفوع: $11 USD");
    expect(text).toContain("خُتم في: 20 سبتمبر 2026، الساعة 10:15 UTC");
    expect(text).toContain("https://minutestamp.example/ar/minute/2027-03-14/09:41");
    expect(text).toContain(`https://minutestamp.example${managePath(entry.manageToken, "ar")}`);
    expect(managePath(entry.manageToken, "ar")).toBe(`/ar/manage/${entry.manageToken}`);
    expect(bannedWordsIn("ar", text)).toEqual([]);
  });

  it("goes out with a copy set right to left, its words escaped", async () => {
    const sent: Mail[] = [];
    await sendReceipt(entry, { mailer: { async send(mail) { sent.push(mail); } }, to: "buyer@example.com", site });
    expect(sent[0]).toMatchObject({ direction: "rtl" });
    expect(rightToLeftHtml("<b> & سارة")).toBe(
      '<div dir="rtl" style="white-space:pre-wrap;text-align:right;font-family:system-ui,sans-serif;line-height:1.6">&lt;b&gt; &amp; سارة</div>',
    );
    // An English receipt is as it was: plain text, and no direction named.
    await sendReceipt({ ...entry, siteLanguage: "en" }, { mailer: { async send(mail) { sent.push(mail); } }, to: "buyer@example.com", site });
    expect(sent[1].direction).toBeUndefined();
  });
});
