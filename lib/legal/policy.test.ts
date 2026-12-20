import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { REFUND_WINDOW_HOURS, refundLine, refundRules, terms } from "@/lib/legal/policy";

const REFUND_RULES = refundRules("en");
const TERMS = terms("en");

// The refund rule the owner settled, and the terms, in the site's own voice. The rule
// is written once here because it is said in three places — the Review step before paying,
// the receipt, and /refunds — and three copies of a promise drift.

describe("the refund rule", () => {
  it("is the one the owner settled: a refused name, then 48 hours, then no", () => {
    expect(REFUND_WINDOW_HOURS).toBe(48);
    expect(REFUND_RULES.map((rule) => rule.title)).toEqual([
      "A name we refuse is refunded in full",
      "Changed your mind within 48 hours",
      "After that, the entry stands",
    ]);
    expect(REFUND_RULES[1].text).toContain("48 hours");
    expect(REFUND_RULES[2].text).toContain("no refund");
  });

  it("says it in one line where a line is all there is room for", () => {
    expect(refundLine()).toBe("Refunded in full if we refuse the name, or on request within 48 hours of paying.");
  });

  it("uses none of the words the product never uses", () => {
    const words = [refundLine(), ...REFUND_RULES.flatMap((rule) => [rule.title, rule.text]), ...TERMS.flatMap((term) => [term.title, term.text])];
    expect(bannedWordsIn("en", words.join("\n"))).toEqual([]);
  });
});

describe("the terms", () => {
  it("say what an entry is and is not, before anything else", () => {
    expect(TERMS[0].title).toBe("What an entry is");
    expect(TERMS[0].text).toContain("no legal right");
  });

  it("cover the minute, the price, the name, what may be removed, and the registry's life", () => {
    const titles = TERMS.map((term) => term.title);
    expect(titles).toContain("One minute, once");
    expect(titles).toContain("What a claim costs");
    expect(titles).toContain("Names and messages");
    expect(titles).toContain("What we may remove");
    expect(titles).toContain("If the registry ever closes");
  });

  it("never promises what cannot be kept about other people's copies", () => {
    const removal = TERMS.find((term) => term.title === "What we may remove");
    expect(removal?.text).toContain("cannot reach");
  });
});

describe("the terms and the refund rule in Arabic", () => {
  it("say every rule English says, in the same order, and none of the banned words", () => {
    expect(terms("ar")).toHaveLength(TERMS.length);
    expect(refundRules("ar")).toHaveLength(REFUND_RULES.length);
    const words = [...terms("ar"), ...refundRules("ar")].flatMap((rule) => [rule.title, rule.text]);
    expect(bannedWordsIn("ar", words.join("\n"))).toEqual([]);
    expect(terms("ar")[0].title).toBe("ما القيد");
  });

  it("name the refund window and the first year from the same config", () => {
    expect(refundRules("ar")[1].title).toBe("غيّرت رأيك خلال 48 ساعة");
    expect(terms("ar")[1].text).toContain("من 1 يناير 1950");
    expect(terms("en")[1].text).toContain("from 1 January 1950");
  });
});
