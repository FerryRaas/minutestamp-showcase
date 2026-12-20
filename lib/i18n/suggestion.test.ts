import { describe, expect, it } from "vitest";

import { suggestedLanguage } from "@/lib/i18n/suggestion";

// A browser set to Arabic sees one quiet line on an English page; nothing redirects.

describe("the language suggested to a browser", () => {
  it("is Arabic for a browser that prefers it, on an English page written in it", () => {
    expect(suggestedLanguage(["ar"], "en", ["en", "ar"])).toBe("ar");
    expect(suggestedLanguage(["ar-SA", "en-US"], "en", ["en", "ar"])).toBe("ar");
    // A language the page is not offered in is passed over: German, and French until it is shown.
    expect(suggestedLanguage(["de", "ar"], "en", ["en", "ar"])).toBe("ar");
    expect(suggestedLanguage(["fr-CA", "ar"], "en", ["en", "ar"])).toBe("ar");
    // Once French is offered, a browser set to it is offered French.
    expect(suggestedLanguage(["fr-CA", "ar"], "en", ["en", "ar", "fr", "es"])).toBe("fr");
  });

  it("is nothing when the browser prefers English, or names none of the site's languages", () => {
    expect(suggestedLanguage(["en-GB", "ar"], "en", ["en", "ar"])).toBeNull();
    expect(suggestedLanguage(["fr", "de"], "en", ["en", "ar"])).toBeNull();
    expect(suggestedLanguage([], "en", ["en", "ar"])).toBeNull();
  });

  it("is Simplified Chinese for a browser that reads it, and nothing for one that reads Traditional", () => {
    const all = ["en", "ar", "fr", "es", "zh", "ja"] as const;
    for (const tag of ["zh", "zh-CN", "zh-SG", "zh-Hans", "zh-Hans-HK"]) expect(suggestedLanguage([tag], "en", all), tag).toBe("zh");
    for (const tag of ["zh-TW", "zh-HK", "zh-MO", "zh-Hant", "zh-Hant-TW"]) expect(suggestedLanguage([tag], "en", all), tag).toBeNull();
    // The browser's next language decides, as for a language the page is not offered in.
    expect(suggestedLanguage(["zh-TW", "ja"], "en", all)).toBe("ja");
    expect(suggestedLanguage(["ja-JP"], "en", all)).toBe("ja");
  });

  it("is nothing on an Arabic page, or on a page written in English alone", () => {
    expect(suggestedLanguage(["en"], "ar", ["en", "ar"])).toBeNull();
    expect(suggestedLanguage(["ar"], "en", ["en"])).toBeNull();
  });
});
