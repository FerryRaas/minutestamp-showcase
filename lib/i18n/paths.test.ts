import { describe, expect, it } from "vitest";

import { alternatesOf, isTranslated, languagesOf, linkPath, localePath, pagePathOf, samePageIn, splitLanguage } from "@/lib/i18n/paths";

// English keeps every address it had; Arabic is the same path under `/ar`.

describe("an address in each language", () => {
  it("leaves English as it is, and puts Arabic under /ar, query and fragment kept", () => {
    expect(localePath("en", "/day/2027-03-14")).toBe("/day/2027-03-14");
    expect(localePath("ar", "/day/2027-03-14")).toBe("/ar/day/2027-03-14");
    expect(localePath("ar", "/")).toBe("/ar");
    expect(localePath("ar", "/#find")).toBe("/ar#find");
    expect(localePath("ar", "/day/2027-03-14#09:41")).toBe("/ar/day/2027-03-14#09:41");
    expect(localePath("ar", "/archive?date=2027-03-14")).toBe("/ar/archive?date=2027-03-14");
  });

  it("is read back to its language and the page it shows", () => {
    expect(splitLanguage("/ar/day/2027-03-14")).toEqual({ language: "ar", path: "/day/2027-03-14" });
    expect(splitLanguage("/ar")).toEqual({ language: "ar", path: "/" });
    expect(splitLanguage("/day/2027-03-14")).toEqual({ language: "en", path: "/day/2027-03-14" });
    // A word that only begins like a language is not one.
    expect(splitLanguage("/archive")).toEqual({ language: "en", path: "/archive" });
    expect(pagePathOf("/en/day/2027-03-14")).toBe("/day/2027-03-14");
    expect(pagePathOf("/en")).toBe("/");
    expect(pagePathOf("/ar/about")).toBe("/about");
    expect(pagePathOf("/about")).toBe("/about");
  });

  it("leads an Arabic page's links to Arabic only where the page is written in it", () => {
    expect(isTranslated("ar", "/")).toBe(true);
    expect(linkPath("ar", "/")).toBe("/ar");
    expect(linkPath("en", "/about")).toBe("/about");
    expect(linkPath("ar", "/about")).toBe("/ar/about");
    expect(linkPath("ar", "/national-days/saudi-arabia")).toBe("/ar/national-days/saudi-arabia");
    // Since batch 5, the legal pages too: every public page.
    expect(linkPath("ar", "/terms")).toBe("/ar/terms");
    expect(linkPath("ar", "/privacy?entry=MS-000342#request")).toBe("/ar/privacy?entry=MS-000342#request");
    expect(linkPath("ar", "/refunds")).toBe("/ar/refunds");
    // The owner's own pages stay in English, whatever batch is out.
    expect(isTranslated("ar", "/moderation/key")).toBe(false);
    expect(linkPath("ar", "/numbers/key")).toBe("/numbers/key");
  });
});

describe("the same page in another language", () => {
  it("keeps the page, its query and its fragment", () => {
    expect(samePageIn("ar", { pathname: "/about" })).toBe("/ar/about");
    expect(samePageIn("en", { pathname: "/ar" })).toBe("/");
    expect(samePageIn("ar", { pathname: "/en" })).toBe("/ar");
    expect(samePageIn("en", { pathname: "/ar/minute/2027-03-14/09:41", search: "?x=1", hash: "#share" })).toBe("/minute/2027-03-14/09:41?x=1#share");
    expect(samePageIn("ar", { pathname: "/en/day/2027-03-14", search: "", hash: "#09:41" })).toBe("/ar/day/2027-03-14#09:41");
    // The owner's pages are in English alone.
    expect(samePageIn("ar", { pathname: "/moderation/key" })).toBe("/moderation/key");
  });

  it("is offered only where the page is written in more than one language", () => {
    // French and Spanish since M7.23's last batch, Chinese and Japanese since M7.24's.
    const all = ["en", "ar", "fr", "es", "zh", "ja"];
    expect(languagesOf("/")).toEqual(all);
    expect(languagesOf("/privacy")).toEqual(all);
    expect(languagesOf("/minute/2027-03-14/09:41")).toEqual(all);
    // A language not shown to visitors is offered nowhere.
    expect(languagesOf("/", new Set(["en", "ar"]))).toEqual(["en", "ar"]);
    for (const page of ["/moderation/key", "/numbers/key", "/dev/certificates"]) expect(languagesOf(page)).toEqual(["en"]);
  });

  it("is named in each page's metadata: its own address, and every language's", () => {
    expect(alternatesOf("ar", "/day/2027-03-14")).toEqual({
      canonical: "/ar/day/2027-03-14",
      languages: {
        en: "/day/2027-03-14",
        ar: "/ar/day/2027-03-14",
        fr: "/fr/day/2027-03-14",
        es: "/es/day/2027-03-14",
        // Chinese by its tag, which names its script.
        "zh-Hans": "/zh/day/2027-03-14",
        ja: "/ja/day/2027-03-14",
        "x-default": "/day/2027-03-14",
      },
    });
    expect(alternatesOf("en", "/")).toEqual({
      canonical: "/",
      languages: { en: "/", ar: "/ar", fr: "/fr", es: "/es", "zh-Hans": "/zh", ja: "/ja", "x-default": "/" },
    });
  });
});
