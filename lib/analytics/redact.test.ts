import { describe, expect, it } from "vitest";

import { analyticsUrl } from "@/lib/analytics/redact";

// Visits are counted by Vercel Web Analytics, which records the address of every page
// viewed. Some addresses on this site are keys: the owner's queue and numbers, and the private
// link in a registrant's receipt. None of that may leave the site, so what is sent is the page,
// never the key, and the owner's own pages are not counted at all.

const SITE = "https://minutestamp.com";

describe("what the visit counter is told", () => {
  it("passes an ordinary page as it is", () => {
    for (const path of ["/", "/about", "/day/2027-03-14", "/minute/2027-03-14/09:41", "/claim/2027-03-14/09:41", "/privacy"]) {
      expect(analyticsUrl(`${SITE}${path}`)).toBe(`${SITE}${path}`);
    }
  });

  it("never sends a registrant's private link, only that such a page was seen", () => {
    expect(analyticsUrl(`${SITE}/manage/tok_4f9a2c1e8b7d6a5f4e3d2c1b`)).toBe(`${SITE}/manage/[token]`);
  });

  it("names a checkout and a finished claim by their kind, not their reference", () => {
    expect(analyticsUrl(`${SITE}/checkout/txn_01abcdef`)).toBe(`${SITE}/checkout/[transaction]`);
    expect(analyticsUrl(`${SITE}/claim/done/2f0c6c1e-8a1b-4d3c-9e2f-1a2b3c4d5e6f`)).toBe(`${SITE}/claim/done/[claim]`);
  });

  it("does not count the owner's own pages, whose address is their key", () => {
    expect(analyticsUrl(`${SITE}/moderation/${"k".repeat(32)}`)).toBeNull();
    expect(analyticsUrl(`${SITE}/numbers/${"k".repeat(32)}`)).toBeNull();
    expect(analyticsUrl(`${SITE}/dev/certificates`)).toBeNull();
  });

  it("drops the query and the fragment, which can carry a payment link or a minute", () => {
    expect(analyticsUrl(`${SITE}/checkout?_ptxn=txn_01abcdef`)).toBe(`${SITE}/checkout`);
    expect(analyticsUrl(`${SITE}/day/2027-03-14#09:41`)).toBe(`${SITE}/day/2027-03-14`);
  });

  // An Arabic page's key is as private as an English one's.
  it("reads an Arabic page by the same rules, and counts it as Arabic", () => {
    expect(analyticsUrl(`${SITE}/ar`)).toBe(`${SITE}/ar`);
    expect(analyticsUrl(`${SITE}/ar/day/2027-03-14#09:41`)).toBe(`${SITE}/ar/day/2027-03-14`);
    expect(analyticsUrl(`${SITE}/ar/manage/tok_4f9a2c1e8b7d6a5f4e3d2c1b`)).toBe(`${SITE}/ar/manage/[token]`);
    expect(analyticsUrl(`${SITE}/ar/checkout/txn_01abcdef`)).toBe(`${SITE}/ar/checkout/[transaction]`);
    expect(analyticsUrl(`${SITE}/ar/claim/done/2f0c6c1e-8a1b-4d3c-9e2f-1a2b3c4d5e6f`)).toBe(`${SITE}/ar/claim/done/[claim]`);
    expect(analyticsUrl(`${SITE}/ar/moderation/${"k".repeat(32)}`)).toBeNull();
    expect(analyticsUrl(`${SITE}/ar/numbers/${"k".repeat(32)}`)).toBeNull();
  });

  it("sends nothing it cannot read", () => {
    expect(analyticsUrl("not a url")).toBeNull();
  });
});
