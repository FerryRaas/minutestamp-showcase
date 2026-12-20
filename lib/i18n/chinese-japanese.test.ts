import { describe, expect, it } from "vitest";

import { certificateLanguageFor, offeredCertificateLanguages } from "@/lib/certificate/languages";
import { certificateText, minuteCardText } from "@/lib/certificate/copy";
import { giftCardFor, giftCardText } from "@/lib/certificate/gift-card";
import { previewMarkWord } from "@/lib/certificate/preview";
import { parseClaimInput } from "@/lib/claims/input";
import { receipt } from "@/lib/claims/receipt";
import { refundLine } from "@/lib/legal/policy";
import { commandsFor } from "@/lib/day/command";
import { formatLongDate } from "@/lib/day/header";
import { glideSteps, pricesFinePrint } from "@/lib/home/prices";
import { showcaseName } from "@/lib/home/showcase";
import { FRAME } from "@/lib/i18n/copy/frame";
import { HOME } from "@/lib/i18n/copy/home";
import { dayAndMonth, monthYear, weekdayName } from "@/lib/i18n/dates";
import { LANGUAGE_TAG, OPEN_GRAPH_LOCALE, SITE_LANGUAGE_NAMES } from "@/lib/i18n/languages";
import { isTranslated, languagesOf, linkPath, SHOWN_LANGUAGES } from "@/lib/i18n/paths";
import { priceReasonParts } from "@/lib/minute/copy";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { occasionById } from "@/lib/occasions/resolve";
import { claimableRange, price } from "@/lib/pricing/price";
import { dayHeader } from "@/lib/day/header";
import { DAY } from "@/lib/i18n/copy/day";
import { ENTRY } from "@/lib/i18n/copy/entry";
import { firstEntryHook, minuteMetadata, nextStepLine, statusLabel } from "@/lib/minute/copy";
import { WEEKDAY_INITIALS } from "@/lib/day/navigation";
import { dayCardModel, dayCardPath, parseDayCardFile } from "@/lib/share/day-card";
import { parseSiteCardFile, siteCardPath } from "@/lib/share/site-card";

// The site in Simplified Chinese and Japanese, written batch by batch and not yet shown
// to visitors: the owner's decisions of 2026-09-27.

describe("the site in Chinese and Japanese", () => {
  it("answers at /zh and /ja for the pages written in them, and sends the rest to English", () => {
    for (const language of ["zh", "ja"] as const) {
      // Batch 2 the home page, batch 3 the grid and the entry pages, batch 4 the claim, batch 5
      // About, the moments, the occasions and the national days.
      const written = ["/", "/day/2027-03-14", "/minute/2027-03-14/09:41", "/claim/2027-03-14/09:41", "/manage/abc"];
      const batch5 = ["/about", "/moments", "/occasions", "/occasions/valentines-day", "/national-days", "/national-days/france"];
      for (const page of [...written, ...batch5]) {
        expect(isTranslated(language, page), `${language} ${page}`).toBe(true);
      }
      expect(linkPath(language, "/")).toBe(`/${language}`);
      expect(linkPath(language, "/day/2027-03-14")).toBe(`/${language}/day/2027-03-14`);
      expect(linkPath(language, "/about")).toBe(`/${language}/about`);
      // Batch 6, the last: the legal pages.
      for (const page of ["/terms", "/privacy", "/refunds"]) {
        expect(isTranslated(language, page), `${language} ${page}`).toBe(true);
        expect(linkPath(language, page)).toBe(`/${language}${page}`);
      }
      expect(linkPath(language, "/moderation/key")).toBe("/moderation/key");
    }
  });

  it("is shown to visitors since its last batch: the switch, the suggestion, the alternates and the map lead to it", () => {
    expect([...SHOWN_LANGUAGES]).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
    expect(languagesOf("/")).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
    expect(languagesOf("/terms")).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
  });

  it("names itself, and declares its script so a device draws the right forms", () => {
    expect(SITE_LANGUAGE_NAMES.zh).toBe("简体中文");
    expect(SITE_LANGUAGE_NAMES.ja).toBe("日本語");
    expect(LANGUAGE_TAG.zh).toBe("zh-Hans");
    expect(LANGUAGE_TAG.ja).toBe("ja");
    expect(OPEN_GRAPH_LOCALE.zh).toBe("zh_CN");
  });

  it("has the words of the frame and the home page in its own words", () => {
    expect(HOME.zh.hero.title).toBe("登记它发生的那一分钟。");
    expect(HOME.ja.hero.title).toBe("その出来事が起きた1分を登録する。");
    expect(FRAME.zh.suggestion.text).toBe("此页面有简体中文版。");
    expect(FRAME.ja.suggestion.text).toBe("このページは日本語でもご覧いただけます。");
    expect(FRAME.ja.notFound.title).toBe("このアドレスには記録がありません。");
  });

  // Batch 4: migration 0012 lets a claim record either, and take a certificate in either.
  it("records a claim taken in either, with its certificate in either", () => {
    const body = { date: "2027-03-14", minute_index: 581, display_name: "李娜", site_language: "zh", certificate_language: "zh" };
    const parsed = parseClaimInput(body, "2026-09-27");
    expect(parsed.ok && parsed.claim.siteLanguage).toBe("zh");
    expect(parsed.ok && parsed.claim.certificateLanguage).toBe("zh");
    const japanese = parseClaimInput({ ...body, display_name: "山田はなこ", site_language: "ja", certificate_language: "ja" }, "2026-09-27");
    expect(japanese.ok && japanese.claim.certificateLanguage).toBe("ja");
  });

  // Until both were shown, a Chinese or a Japanese certificate was offered on its own pages
  // alone (the owner's decision); since the last batch, everywhere.
  it("offers a Chinese and a Japanese certificate on every page, now that both are shown", () => {
    for (const language of ["en", "ar", "fr", "es", "zh", "ja"] as const) {
      expect(offeredCertificateLanguages(language), language).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
    }
    expect(certificateLanguageFor("ja")).toBe("ja");
  });
});

describe("dates, in Chinese and Japanese", () => {
  it("count the year, the month and the day, with no space between a figure and its counter", () => {
    expect(formatLongDate("2027-03-14", "zh")).toBe("2027年3月14日");
    expect(formatLongDate("2027-03-01", "ja")).toBe("2027年3月1日");
    expect(dayAndMonth("02-14", "zh")).toBe("2月14日");
    expect(monthYear("2027-02", "ja")).toBe("2027年2月");
    expect(weekdayName("2027-03-14", "zh")).toBe("星期日");
    expect(weekdayName("2027-03-14", "ja")).toBe("日曜日");
  });
});

describe("prices, in Chinese and Japanese", () => {
  it("are written as in every language, and climb the same steps in each one's words", () => {
    expect(glideSteps(undefined, "zh").map((step) => step.amount)).toEqual(["$6", "$8", "$10", "$12"]);
    expect(glideSteps(undefined, "zh").map((step) => step.when)).toEqual(["距今超过 180 天", "距今 180 至 31 天", "最后 30 天", "日期过去之后"]);
    expect(glideSteps(undefined, "ja").map((step) => step.when)).toEqual(["180日より先", "180〜31日先", "最後の30日", "日付が過ぎたあと"]);
    expect(glideSteps(undefined, "ja").map((step) => step.name)).toEqual(["受付中", "間近", "直前", "アーカイブ"]);
  });

  it("publish the fine print in each one's own sentence, from the same config", () => {
    expect(pricesFinePrint(undefined, "zh")).toBe(
      "以上为普通日期中普通分钟的价格。特别日期与重大日期（×1.25 和 ×1.5，例如分点或2月14日）的价格更高。它们都沿着同样的阶梯上升，永不下降。",
    );
    expect(pricesFinePrint(undefined, "ja")).toBe(
      "通常の日付の通常の1分の料金です。特別な日付と格別な日付（×1.25と×1.5、たとえば分点や2月14日）は料金が高くなります。どれも同じ段階を上り、下がることはありません。",
    );
  });

  it("give a minute's reason in each", () => {
    const quote = price("2027-02-14", 660, "2027-02-10");
    expect(priceReasonParts(quote, "zh").reason).toMatch(/^重大日期 ×1\.5，/);
    expect(priceReasonParts(quote, "ja").reason).toMatch(/^格別な日付 ×1\.5、/);
  });
});

describe("the command bar, in Chinese and Japanese", () => {
  const range = claimableRange("2026-09-16");
  const context = (language: "zh" | "ja") => ({ shownDate: "2027-12-25", today: "2026-09-16", range, language });

  it("reads a date as both write it, in full-width figures too, and a minute after it", () => {
    expect(commandsFor("2027年3月14日", context("zh"))[0]).toMatchObject({ kind: "day", date: "2027-03-14", label: "2027年3月14日" });
    expect(commandsFor("２０２７年３月１４日", context("ja"))[0]).toMatchObject({ kind: "day", date: "2027-03-14" });
    expect(commandsFor("2027年3月14日 09:41", context("ja"))[0]).toMatchObject({ kind: "minute", date: "2027-03-14", minuteIndex: 581 });
  });

  it("finds an occasion by its Chinese or Japanese name, and a country's national day by the country", () => {
    expect(commandsFor("圣诞节", context("zh"))[0]).toMatchObject({ occasionId: "christmas", label: "圣诞节" });
    expect(commandsFor("クリスマス", context("ja"))[0]).toMatchObject({ occasionId: "christmas", label: "クリスマス" });
    expect(commandsFor("沙特", context("zh"))[0]).toMatchObject({ occasionId: "national-sa-saudi-national-day" });
  });
});

describe("occasions and countries, in Chinese and Japanese", () => {
  it("name every occasion and every country in each", () => {
    const occasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated];
    for (const occasion of occasions) {
      for (const language of ["zh", "ja"] as const) expect(occasion.names[language], `${occasion.id} ${language}`).not.toBe("");
    }
    for (const [code, names] of Object.entries(COUNTRY_NAMES)) {
      expect(names.zh, code).not.toMatch(/[A-Za-z（(]/);
      expect(names.ja, code).not.toMatch(/[A-Za-z（(]/);
    }
    expect(occasionById("wedding")?.names).toMatchObject({ zh: "婚礼", ja: "結婚式" });
  });

  it("tell a national day apart by its country, as the other languages do", () => {
    expect(showcaseName({ theme: "national-sa-saudi-national-day" }, "zh")).toBe("国庆日 · 沙特阿拉伯");
    expect(showcaseName({ theme: "national-sa-saudi-national-day" }, "ja")).toBe("ナショナルデー · サウジアラビア");
  });
});

describe("the home page's link preview, in Chinese and Japanese", () => {
  it("is drawn at an address of its own in each", () => {
    expect(siteCardPath("abc123def0", "zh")).toBe("/api/site-card/home.zh.png?v=abc123def0");
    expect(parseSiteCardFile("home.ja.png")).toBe("ja");
  });
});

// Batch 3: the grid and the entry pages.
describe("the grid, in Chinese and Japanese", () => {
  it("heads a day with its date, its count and its price in each", () => {
    const chinese = dayHeader({ date: "2027-03-14", today: "2027-02-01", claimedCount: 3, language: "zh" });
    expect(chinese.title).toBe("2027年3月14日");
    expect(chinese.tally).toBe("已登记 3 分钟，共 1440 分钟");
    expect(chinese.priceLine).toMatch(/^现价 \$\d+，于2027年\d+月\d+日升至 \$\d+$/);
    const japanese = dayHeader({ date: "2027-03-14", today: "2027-02-01", claimedCount: 3, language: "ja" });
    expect(japanese.tally).toBe("登録済み：1440分のうち3分");
    expect(japanese.priceLine).toMatch(/^現在\$\d+、2027年\d+月\d+日から\$\d+へ$/);
  });

  it("names the weekdays as Chinese and Japanese calendars head their columns", () => {
    expect(WEEKDAY_INITIALS.zh.join("")).toBe("日一二三四五六");
    expect(WEEKDAY_INITIALS.ja.join("")).toBe("日月火水木金土");
    expect(DAY.zh.grid.of).toBe("{date}的 1440 分钟");
  });

  it("draws the day's link preview at an address of its own in each", () => {
    const day = { date: "2027-03-14", claimed_count: 0, cells: [] } as unknown as Parameters<typeof dayCardModel>[1];
    const model = dayCardModel("2027-03-14", day, "2027-02-01", "ja");
    expect(dayCardPath(model)).toMatch(/^\/api\/day-card\/2027-03-14\.ja\.png\?v=/);
    expect(parseDayCardFile("2027-03-14.zh.png", "2026-09-28")).toEqual({ date: "2027-03-14", language: "zh" });
  });
});

describe("the entry page, in Chinese and Japanese", () => {
  it("says a minute's status, its next price and its entry in each", () => {
    expect(statusLabel("claimed", "zh")).toBe("已登记");
    expect(statusLabel("pending", "ja")).toBe("登録手続き中");
    const quote = price("2027-03-14", 581, "2027-02-01");
    expect(nextStepLine(quote, "zh")).toMatch(/^现价 \$\d+，于2027年\d+月\d+日升至 \$\d+。$/);
    expect(ENTRY.ja.claim).toBe("この1分を登録する");
  });

  it("offers a past date's first entry in each", () => {
    expect(firstEntryHook({ date: "1987-06-03", claimedCount: 0, today: "2026-09-28", language: "zh" })).toBe("您将登记1987年6月3日的记录 #1（共 1440 条）。");
    expect(firstEntryHook({ date: "1987-06-03", claimedCount: 0, today: "2026-09-28", language: "ja" })).toBe("1987年6月3日の記録 #1（1440件中）を登録することになります。");
  });

  it("describes the minute to a tab and a link preview in each", () => {
    expect(minuteMetadata("2027-03-14", 581, null, "zh").description).toBe("2027年3月14日 09:41 这一分钟尚无记录。");
    expect(minuteMetadata("2027-03-14", 581, null, "ja").path).toBe("/ja/minute/2027-03-14/09:41");
  });
});

// Batch 4: the certificate, the claim, its payment and its receipt.
describe("the certificate, in Chinese and Japanese", () => {
  const model = {
    kind: "entry" as const,
    date: "2027-03-14",
    minuteIndex: 581,
    registryNumber: "MS-000342",
    displayName: "李娜",
    stampedAt: "2026-09-28T10:15:42.000Z",
    isFirstOnDate: true,
    occasion: "wedding",
  };

  it("says what the entry records in each, with the name and without it", () => {
    const chinese = certificateText({ ...model, language: "zh" });
    expect(chinese.label).toBe("MINUTESTAMP · 婚礼");
    expect(chinese.date).toBe("2027年3月14日");
    expect(chinese.ordinal).toBe("#582\u00a0/\u00a01440");
    expect(chinese.body.map((span) => span.text).join("")).toBe("本记录证明，李娜登记了2027年3月14日\u00a009:41 这一分钟，即当天 1440 分钟中的第 582 分钟。");
    expect(certificateText({ ...model, language: "zh", displayName: "Layla" }).body[2]?.text).toMatch(/^ 登记了/);
    expect(chinese.firstEntry).toBe("当日首条记录");
    expect(chinese.disclosure).toBe("纪念性记录，不赋予任何法律权利。");
    const japanese = certificateText({ ...model, language: "ja", displayName: null });
    expect(japanese.label).toBe("MINUTESTAMP · 結婚式");
    expect(japanese.body[0]?.text).toBe("この記録は、2027年3月14日の09:41が登録されたことを証します。その日の1440分のうち582番目の1分です。");
    expect(japanese.stamp).toBe("刻印日時：2026年9月28日\u00a010:15\u00a0UTC");
    expect(japanese.disclosure).toBe("記念の記録です。法的な権利は一切生じません。");
  });

  it("names a national day by what it is, with its country", () => {
    expect(certificateText({ ...model, language: "zh", occasion: "national-sa-saudi-national-day" }).label).toBe("MINUTESTAMP · 国庆日 · 沙特阿拉伯");
    expect(certificateText({ ...model, language: "ja", occasion: "national-sa-saudi-national-day" }).label).toBe("MINUTESTAMP · ナショナルデー · サウジアラビア");
  });

  it("marks a preview, draws a gift's card and a minute with no entry in each", () => {
    expect(previewMarkWord("zh")).toBe("仅供预览");
    expect(previewMarkWord("ja")).toBe("プレビュー");
    const gift = { registryNumber: "MS-000342", date: "2027-03-14", minuteIndex: 581, displayName: "李娜", message: "你来到世上的那一分钟。", occasion: "birth", giftFrom: "Mum", certificateLanguage: "zh" as const };
    const chinese = giftCardText(giftCardFor(gift, new URL("https://minutestamp.com")));
    expect(chinese.heading).toBe("送给你的一分钟");
    expect(chinese.from).toBe("来自 Mum");
    expect(chinese.message).toBe("“你来到世上的那一分钟。”");
    const japanese = giftCardText(giftCardFor({ ...gift, certificateLanguage: "ja", giftFrom: "父と母", message: "ありがとう" }, new URL("https://minutestamp.com")));
    expect(japanese.from).toBe("父と母より");
    expect(japanese.message).toBe("「ありがとう」");
    expect(minuteCardText({ date: "2027-03-14", minuteIndex: 581, language: "ja" }, null).noEntry).toBe("まだ記録なし");
  });
});

describe("the claim, in Chinese and Japanese", () => {
  it("refuses in the language it was taken in", () => {
    const refusal = parseClaimInput({ date: "2027-03-14", minute_index: 581, display_name: "", site_language: "ja" }, "2026-09-27");
    expect(!refusal.ok && refusal.message).toBe("登録する名前を入力してください。");
  });

  it("states the refund rule in each", () => {
    expect(refundLine("zh")).toBe("如果我们拒绝了名字，将全额退款；付款后 48 小时内提出申请，也可退款。");
    expect(refundLine("ja")).toBe("名前をお断りした場合は全額を返金します。お支払いから48時間以内のお申し出でも返金します。");
  });

  it("sends its receipt in each, with its links to the pages in it", () => {
    const entry = {
      registryNumber: "MS-000342",
      date: "2027-03-14",
      minuteIndex: 581,
      displayName: "李娜",
      namePublic: false,
      priceCents: 800,
      currency: "USD",
      manageToken: "7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6",
      stampedAt: "2026-09-28T10:15:42.000Z",
      isGift: false,
      siteLanguage: "zh" as const,
    };
    const { subject, text, direction } = receipt(entry, new URL("https://minutestamp.com"));
    expect(subject).toBe("记录 MS-000342：2027-03-14 · 09:41 · #582");
    expect(text).toContain("2027年3月14日 09:41 这一分钟已登记在册。");
    expect(text).toContain("它在登记册中的页面：https://minutestamp.com/zh/minute/2027-03-14/09:41");
    expect(text).toContain("https://minutestamp.com/zh/manage/7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6");
    expect(direction).toBe("ltr");
  });
});
