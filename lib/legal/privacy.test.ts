import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { handledBy, reviewPeriod, whatIsKept } from "@/lib/legal/privacy";
import { defaultRetention } from "@/lib/privacy/retention";

// The privacy page promised to set out, before the registry opened, what else it
// keeps, for how long, and who handles it. The periods here are read from the same config
// the daily sweep enforces, so the page and the sweep cannot say different things.

const WHAT_IS_KEPT = whatIsKept("en");
const HANDLED_BY = handledBy("en");
const all = [...WHAT_IS_KEPT, ...HANDLED_BY];

describe("what is kept", () => {
  it("covers every kind of thing the registry holds", () => {
    expect(WHAT_IS_KEPT.map((rule) => rule.title)).toEqual([
      "An entry",
      "Your email address and the payment",
      "A yearly note, if you ask for one",
      "A checkout never finished",
      "A privacy request",
      "Repeated attempts",
      "Visits",
      "Your browser",
    ]);
  });

  it("states the periods the sweep enforces", () => {
    const text = WHAT_IS_KEPT.map((rule) => rule.text).join(" ");
    expect(text).toContain(`${defaultRetention.unpaidClaimDays} days`);
    expect(text).toContain(`${defaultRetention.privacyRequestMonths} months`);
    expect(text).toContain(`${defaultRetention.rateLimitHours} hours`);
  });

  it("says the address is never kept, and that no cookie is set", () => {
    expect(WHAT_IS_KEPT.find((rule) => rule.title === "Repeated attempts")?.text).toContain("never the address");
    expect(WHAT_IS_KEPT.find((rule) => rule.title === "Visits")?.text).toContain("no cookie");
    expect(WHAT_IS_KEPT.find((rule) => rule.title === "Your browser")?.text).toContain("no cookie");
  });
});

describe("who handles it", () => {
  it("names each service the registry relies on", () => {
    expect(HANDLED_BY.map((rule) => rule.title)).toEqual(["Paddle", "Vercel", "Neon", "Resend", "Cloudflare"]);
  });

  it("says Paddle never gives us the card", () => {
    expect(HANDLED_BY[0].text).toContain("never your card");
  });
});

describe("the wording", () => {
  it("uses none of the words the product never uses", () => {
    expect(bannedWordsIn("en", all.flatMap((rule) => [rule.title, rule.text]).join("\n"))).toEqual([]);
  });
});

describe("in Arabic", () => {
  it("keeps every rule English has, the periods from the same config, and none of the banned words", () => {
    expect(whatIsKept("ar")).toHaveLength(WHAT_IS_KEPT.length);
    expect(handledBy("ar").map((rule) => rule.title)).toEqual(["Paddle", "Vercel", "Neon", "Resend", "Cloudflare"]);
    const text = whatIsKept("ar").map((rule) => rule.text).join(" ");
    expect(text).toContain("15 دقيقة");
    expect(text).toContain(`${defaultRetention.unpaidClaimDays} يومًا`);
    expect(text).toContain(`${defaultRetention.privacyRequestMonths} شهرًا`);
    expect(text).toContain(`${defaultRetention.rateLimitHours} ساعة`);
    const words = [...whatIsKept("ar"), ...handledBy("ar")].flatMap((rule) => [rule.title, rule.text]);
    expect(bannedWordsIn("ar", words.join("\n"))).toEqual([]);
  });

  it("says within how long a request is acted on, in the count's own form", () => {
    expect(reviewPeriod("en")).toBe("2 days");
    expect(reviewPeriod("ar")).toBe("يومين");
  });
});
