import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { isOccasionOffered } from "@/lib/certificate/themes";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { countryPageCopy, occasionPageCopy } from "@/lib/occasions/page-copy";
import {
  byDecade,
  countryPageBySlug,
  countryPages,
  nationalDaysByMonth,
  nearbyOccasionPages,
  occasionPageBySlug,
  occasionPages,
  occasionYears,
  pagePathFor,
  sameMonthCountries,
  shortWhen,
  whenItFalls,
} from "@/lib/occasions/pages";
import { claimableRange } from "@/lib/pricing/price";
import type { DatedOccasion } from "@/lib/occasions/types";

// As the owner settled it: a page for each occasion that has a
// design, and one for each country's national days, each found by search.

function dated(id: string): DatedOccasion {
  const occasion = defaultOccasionsConfig.dated.find((candidate) => candidate.id === id);
  if (occasion === undefined) throw new Error(`no occasion ${id}`);
  return occasion;
}

describe("the occasion pages", () => {
  it("are every occasion offered, national days apart, and nothing that is not offered", () => {
    const pages = occasionPages();
    const offered = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.buyerDated, ...defaultOccasionsConfig.personal].filter(
      (occasion) => isOccasionOffered(occasion.id) && (occasion.kind === "personal" || occasion.country === null),
    );
    expect(pages.map((page) => page.occasion.id).sort()).toEqual(offered.map((occasion) => occasion.id).sort());
    expect(pages).toHaveLength(30);
    expect(pages.some((page) => page.occasion.id === "easter")).toBe(false);
  });

  it("list the year in calendar order, then the calendars the buyer dates, then a life's moments", () => {
    const pages = occasionPages();
    const groups = pages.map((page) => page.group);
    expect(groups.indexOf("calendar")).toBeGreaterThan(groups.lastIndexOf("year"));
    expect(groups.indexOf("life")).toBeGreaterThan(groups.lastIndexOf("calendar"));
    const year = pages.filter((page) => page.group === "year").map((page) => page.occasion.id);
    expect(year[0]).toBe("new-years-day");
    expect(year.at(-1)).toBe("new-years-eve");
    expect(year.indexOf("march-equinox")).toBeGreaterThan(year.indexOf("saint-patricks-day"));
    expect(year.indexOf("march-equinox")).toBeLessThan(year.indexOf("earth-day"));
  });

  it("live at their occasion's id and read back from it", () => {
    const page = occasionPageBySlug("valentines-day");
    expect(page?.path).toBe("/occasions/valentines-day");
    expect(occasionPageBySlug("easter")).toBeNull();
    expect(occasionPageBySlug("national-sa-saudi-national-day")).toBeNull();
  });
});

describe("the country pages", () => {
  it("hold every national day, each on exactly one country's page", () => {
    const pages = countryPages();
    const national = defaultOccasionsConfig.dated.filter((occasion) => occasion.country !== null);
    const held = pages.flatMap((page) => page.days.map((day) => day.id));
    expect(held.sort()).toEqual(national.map((occasion) => occasion.id).sort());
    expect(pages).toHaveLength(new Set(national.map((occasion) => occasion.country)).size);
  });

  it("put the national day first and the others it marks after", () => {
    const argentina = countryPageBySlug("argentina");
    expect(argentina?.days.map((day) => day.names.en)).toEqual(["May Revolution Day", "Independence Day"]);
  });

  it("live at the country's name, written for an address", () => {
    expect(countryPageBySlug("saudi-arabia")?.country).toBe("SA");
    expect(countryPageBySlug("england")?.country).toBe("GB-ENG");
    expect(countryPageBySlug("cote-divoire")?.country).toBe("CI");
    expect(countryPageBySlug("sao-tome-and-principe")?.country).toBe("ST");
    expect(countryPageBySlug("saudi-arabia")?.path).toBe("/national-days/saudi-arabia");
    expect(countryPageBySlug("valentines-day")).toBeNull();
  });

  it("never share an address with each other or with an occasion", () => {
    const slugs = [...occasionPages(), ...countryPages()].map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("list the countries whose national day falls in the same month, by day", () => {
    const saudi = countryPageBySlug("saudi-arabia");
    if (saudi === null) throw new Error("no Saudi Arabia");
    const others = sameMonthCountries(saudi);
    expect(others.map((page) => page.country)).not.toContain("SA");
    expect(others.map((page) => page.country)).toContain("BR");
    expect(others.every((page) => page.days[0].rule.kind === "fixed" && page.days[0].rule.month === 9)).toBe(true);
  });

  it("are listed by month on the national days page, each day of each country once", () => {
    const months = nationalDaysByMonth();
    expect(months.map((month) => month.name)).toEqual([
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ]);
    const rows = months.flatMap((month) => month.rows);
    expect(rows).toHaveLength(defaultOccasionsConfig.dated.filter((occasion) => occasion.country !== null).length);
    const july = months[6].rows.map((row) => row.day);
    expect(july).toEqual([...july].sort((a, b) => a - b));
  });

  it("are listed under Arabic months on the Arabic page, at the same anchors", () => {
    const arabic = nationalDaysByMonth("ar");
    expect(arabic[0]).toMatchObject({ name: "يناير", anchor: "january" });
    expect(arabic.map((month) => month.anchor)).toEqual(nationalDaysByMonth().map((month) => month.anchor));
  });
});

describe("where an occasion's page is", () => {
  it("is its own page, or its country's for a national day, or none", () => {
    expect(pagePathFor("halloween")).toBe("/occasions/halloween");
    expect(pagePathFor("national-sa-saudi-national-day")).toBe("/national-days/saudi-arabia");
    expect(pagePathFor("national-ar-independence-day")).toBe("/national-days/argentina");
    expect(pagePathFor("easter")).toBeNull();
    expect(pagePathFor("no-such-occasion")).toBeNull();
  });
});

describe("when an occasion falls, in words", () => {
  it("says a fixed date and the years it has been held", () => {
    expect(whenItFalls(dated("valentines-day"))).toBe("14 February, every year");
    expect(whenItFalls(dated("leap-day"))).toBe("29 February, every leap year");
    expect(whenItFalls(dated("earth-day"))).toBe("22 April, every year since 1970");
    expect(shortWhen(dated("valentines-day"))).toBe("14 February");
  });

  it("says an equinox or solstice by the days it can fall on, in UTC", () => {
    expect(whenItFalls(dated("march-equinox"))).toBe("19, 20 or 21 March, the day of the equinox in UTC");
    expect(whenItFalls(dated("december-solstice"))).toBe("21 or 22 December, the day of the solstice in UTC");
    expect(shortWhen(dated("june-solstice"))).toBe("20, 21 or 22 June");
  });

  it("says a computed rule as a rule", () => {
    expect(whenItFalls(dated("thanksgiving-us"))).toBe("The fourth Thursday of November, every year");
    expect(whenItFalls(dated("easter"))).toBe("Easter Sunday, every year");
    expect(whenItFalls(dated("carnival"))).toBe("47 days before Easter, every year");
    expect(whenItFalls(dated("oktoberfest-opening"))).toBe("The first Saturday on or after 16 September, every year, except 2020 and 2021");
  });

  it("says each of them in Arabic", () => {
    expect(whenItFalls(dated("valentines-day"), "ar")).toBe("14 فبراير، كل عام");
    expect(whenItFalls(dated("leap-day"), "ar")).toBe("29 فبراير، كل سنة كبيسة");
    expect(whenItFalls(dated("earth-day"), "ar")).toBe("22 أبريل، كل عام منذ 1970");
    expect(whenItFalls(dated("march-equinox"), "ar")).toBe("19 أو 20 أو 21 مارس، يوم الاعتدال بتوقيت UTC");
    expect(whenItFalls(dated("december-solstice"), "ar")).toBe("21 أو 22 ديسمبر، يوم الانقلاب الشمسي بتوقيت UTC");
    expect(whenItFalls(dated("thanksgiving-us"), "ar")).toBe("الخميس الرابع من نوفمبر، كل عام");
    expect(whenItFalls(dated("easter"), "ar")).toBe("أحد الفصح، كل عام");
    expect(whenItFalls(dated("carnival"), "ar")).toBe("قبل عيد الفصح بـ47 يومًا، كل عام");
    expect(whenItFalls(dated("oktoberfest-opening"), "ar")).toBe("أول سبت يوافق 16 سبتمبر أو يليه، كل عام، عدا 2020 و2021");
    expect(shortWhen(dated("june-solstice"), "ar")).toBe("20 أو 21 أو 22 يونيو");
  });

  it("says each of them in Chinese and Japanese, how often before the rule", () => {
    expect(whenItFalls(dated("valentines-day"), "zh")).toBe("每年2月14日");
    expect(whenItFalls(dated("leap-day"), "zh")).toBe("每逢闰年的2月29日");
    expect(whenItFalls(dated("earth-day"), "zh")).toBe("自1970年起，每年4月22日");
    expect(whenItFalls(dated("march-equinox"), "zh")).toBe("3月19日、20日或21日，即按 UTC 计算的春分");
    expect(whenItFalls(dated("december-solstice"), "zh")).toBe("12月21日或22日，即按 UTC 计算的冬至");
    expect(whenItFalls(dated("thanksgiving-us"), "zh")).toBe("每年11月的第四个星期四");
    expect(whenItFalls(dated("carnival"), "zh")).toBe("每年复活节前 47 天");
    expect(whenItFalls(dated("oktoberfest-opening"), "zh")).toBe("每年9月16日当天或之后的第一个星期六（2020年、2021年除外）");
    expect(shortWhen(dated("june-solstice"), "zh")).toBe("6月20日、21日或22日");

    expect(whenItFalls(dated("valentines-day"), "ja")).toBe("毎年2月14日");
    expect(whenItFalls(dated("leap-day"), "ja")).toBe("うるう年の2月29日");
    expect(whenItFalls(dated("earth-day"), "ja")).toBe("1970年以降、毎年4月22日");
    expect(whenItFalls(dated("march-equinox"), "ja")).toBe("3月19日、20日または21日、UTCで春分にあたる日");
    expect(whenItFalls(dated("thanksgiving-us"), "ja")).toBe("毎年11月の第4木曜日");
    expect(whenItFalls(dated("carnival"), "ja")).toBe("毎年イースターの47日前");
    expect(whenItFalls(dated("oktoberfest-opening"), "ja")).toBe("毎年9月16日以降、最初の土曜日（2020年・2021年を除く）");
    expect(shortWhen(dated("june-solstice"), "ja")).toBe("6月20日、21日または22日");
  });

  it("sets Chinese and Japanese with their own marks and none of their banned words, for every occasion", () => {
    const HAN = "\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef";
    const asciiMark = new RegExp(`[${HAN}][,.;:?!()]|[,;:?!(]\\s?[${HAN}]`, "u");
    for (const language of ["zh", "ja"] as const) {
      for (const occasion of defaultOccasionsConfig.dated) {
        const words = whenItFalls(occasion, language);
        expect(words, `${occasion.id} ${language}`).not.toMatch(asciiMark);
        expect(bannedWordsIn(language, words), `${occasion.id} ${language}`).toEqual([]);
      }
    }
  });
});

describe("an occasion's years", () => {
  const today = "2026-09-25";

  it("are every year open today that it falls in", () => {
    const years = occasionYears(dated("valentines-day"), claimableRange(today));
    expect(years[0]).toBe("1950-02-14");
    expect(years.at(-1)).toBe("2027-02-14");
    expect(years).toHaveLength(78);
  });

  it("begin at its first occurrence and keep to the leap years", () => {
    expect(occasionYears(dated("national-ss-independence-day"), claimableRange(today))[0]).toBe("2011-07-09");
    const leap = occasionYears(dated("leap-day"), claimableRange(today));
    expect(leap[0]).toBe("1952-02-29");
    expect(leap.at(-1)).toBe("2024-02-29");
  });

  it("group by decade, the newest first and each decade in order", () => {
    const decades = byDecade(["1999-02-14", "2000-02-14", "2001-02-14", "2027-02-14"]);
    expect(decades).toEqual([
      { decade: 2020, dates: ["2027-02-14"] },
      { decade: 2000, dates: ["2000-02-14", "2001-02-14"] },
      { decade: 1990, dates: ["1999-02-14"] },
    ]);
  });
});

describe("the occasions near one", () => {
  it("are the two before and the two after it in the year, round the turn of it", () => {
    const newYear = occasionPageBySlug("new-years-day");
    if (newYear === null) throw new Error("no New Year's Day");
    expect(nearbyOccasionPages(newYear).map((page) => page.occasion.id)).toEqual([
      "christmas",
      "new-years-eve",
      "valentines-day",
      "leap-day",
    ]);
  });

  it("are the rest of its group for a life's moment", () => {
    const wedding = occasionPageBySlug("wedding");
    if (wedding === null) throw new Error("no wedding");
    const near = nearbyOccasionPages(wedding);
    expect(near.map((page) => page.occasion.id)).not.toContain("wedding");
    expect(near.every((page) => page.group === "life")).toBe(true);
  });
});

describe("what the pages say", () => {
  it("names the occasion and a country's day in the page's language alone", () => {
    const valentine = occasionPageBySlug("valentines-day");
    const saudi = countryPageBySlug("saudi-arabia");
    if (valentine === null || saudi === null) throw new Error("missing page");
    expect(occasionPageCopy(valentine)).toMatchObject({
      heading: "Valentine's Day",
      title: "Valentine's Day, to the minute",
    });
    expect(countryPageCopy(saudi)).toMatchObject({ heading: "Saudi Arabia" });
    expect(countryPageCopy(saudi).lede).toMatch(/^Saudi National Day, 23 September, every year\./);
  });

  it("names them in Arabic on an Arabic page, and only in Arabic", () => {
    const valentine = occasionPageBySlug("valentines-day");
    const saudi = countryPageBySlug("saudi-arabia");
    const wedding = occasionPageBySlug("wedding");
    const ramadan = occasionPageBySlug("ramadan");
    if (valentine === null || saudi === null || wedding === null || ramadan === null) throw new Error("missing page");
    expect(occasionPageCopy(valentine, "ar")).toMatchObject({
      eyebrow: "مناسبة",
      heading: "عيد الحب",
      title: "عيد الحب، دقيقةً بدقيقة",
    });
    expect(occasionPageCopy(valentine, "ar").lede).toMatch(/^14 فبراير، كل عام\. /);
    expect(occasionPageCopy(wedding, "ar").lede).toMatch(/^في أي تاريخ تختاره، من 1950 حتى 31 ديسمبر من العام المقبل\./);
    expect(occasionPageCopy(ramadan, "ar").lede).toContain("التقويم الهجري");
    expect(countryPageCopy(saudi, "ar")).toMatchObject({
      eyebrow: "يوم وطني",
      heading: "المملكة العربية السعودية",
      title: "المملكة العربية السعودية: اليوم الوطني السعودي، 23 سبتمبر",
    });
    expect(countryPageCopy(saudi, "ar").lede).toMatch(/^اليوم الوطني السعودي، 23 سبتمبر، كل عام\. /);
  });

  it("says nothing that depends on today, so the pages can be built once", () => {
    for (const page of occasionPages()) expect(occasionPageCopy(page).description).not.toMatch(/20[2-9]\d/);
  });

  it("never uses a banned word, in either language", () => {
    for (const language of ["en", "ar"] as const) {
      const copies = [
        ...occasionPages().map((page) => occasionPageCopy(page, language)),
        ...countryPages().map((page) => countryPageCopy(page, language)),
      ];
      for (const copy of copies) {
        for (const text of Object.values(copy)) expect(bannedWordsIn(language, text), text).toEqual([]);
      }
    }
  });
});
