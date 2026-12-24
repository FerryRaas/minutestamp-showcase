import { describe, expect, it } from "vitest";

import { price } from "@/lib/pricing/price";
import { composeMinuteView, readDay, readMonth } from "@/lib/registry/read";
import type { ClaimRecord, ClaimsSource } from "@/lib/registry/source";
import { dayTag, entryTag, monthTag, tagsForClaimOn } from "@/lib/registry/tags";

function stubSource(overrides: Partial<ClaimsSource> = {}): ClaimsSource {
  return {
    heldMinutes: async () => [],
    claimedCount: async () => 0,
    claimedCounts: async () => new Map(),
    heldAmong: async () => [],
    heldClaim: async () => null,
    entryByRegistryNumber: async () => null,
    recentEntries: async () => [],
    ...overrides,
  };
}

function record(overrides: Partial<ClaimRecord> = {}): ClaimRecord {
  return {
    status: "active",
    registryNumber: "MS-000342",
    displayName: "M. Okafor",
    message: "For the first morning.",
    moderation: "approved",
    isFirstOnDate: true,
    certificateUrl: null,
    stampedAt: "2026-09-01T10:15:00.000Z",
    occasion: "birth",
    certificateLanguage: "ar",
    namePublic: true, messagePublic: true,
    ...overrides,
  };
}

describe("the day view", () => {
  it("has exactly the fields of the /api/day contract, and a day-scoped count only", async () => {
    const view = await readDay(stubSource(), "2027-03-14");
    expect(Object.keys(view).sort()).toEqual(["cells", "claimed_count", "date_band"]);
  });

  it("lists all 1440 cells in order, with held minutes marked", async () => {
    const view = await readDay(
      stubSource({
        heldMinutes: async () => [
          { minuteIndex: 581, status: "active" },
          { minuteIndex: 0, status: "pending" },
        ],
        claimedCount: async () => 1,
      }),
      "2027-02-14",
    );

    expect(view.cells).toHaveLength(1440);
    expect(view.cells.every((cell, index) => cell.minute_index === index)).toBe(true);
    expect(view.cells[581]).toEqual({ minute_index: 581, status: "claimed", tier: null });
    expect(view.cells[0]).toEqual({ minute_index: 0, status: "pending", tier: null });
    expect(view.cells[1]).toEqual({ minute_index: 1, status: "available", tier: null });
    expect(view.claimed_count).toBe(1);
    expect(view.date_band).toBe("marquee");
  });
});

describe("the month view", () => {
  it("covers every day of the month with its own count and band, and nothing else", async () => {
    const days = await readMonth(
      stubSource({
        claimedCounts: async (from, to) => {
          expect([from, to]).toEqual(["2027-02-01", "2027-02-28"]);
          return new Map([["2027-02-14", 87]]);
        },
      }),
      "2027-02",
    );

    expect(Array.isArray(days)).toBe(true);
    expect(days).toHaveLength(28);
    // The 1st of a month is a standard date.
    expect(days[0]).toEqual({ date: "2027-02-01", claimed_count: 0, date_band: "standard" });
    expect(days[13]).toEqual({ date: "2027-02-14", claimed_count: 87, date_band: "marquee" });
    expect(days[14]).toEqual({ date: "2027-02-15", claimed_count: 0, date_band: "standard" });
    for (const day of days) {
      expect(Object.keys(day).sort()).toEqual(["claimed_count", "date", "date_band"]);
    }
  });
});

describe("the minute view", () => {
  const today = "2026-09-12";
  const date = "2027-02-14";
  const elevenEleven = 671;

  it("prices an available minute with the resolver, using today", () => {
    const view = composeMinuteView(date, elevenEleven, null, today);
    expect(view.status).toBe("available");
    expect(view.entry).toBeNull();
    expect(view.price).toEqual(price(date, elevenEleven, today));
    expect(view.price?.cents).toBe(1200);
  });

  it("still prices a pending minute, which may be released", () => {
    const view = composeMinuteView(date, elevenEleven, record({ status: "pending" }), today);
    expect(view.status).toBe("pending");
    expect(view.entry).toBeNull();
    expect(view.price?.cents).toBe(1200);
  });

  it("shows a claimed entry without any price", () => {
    const view = composeMinuteView(date, elevenEleven, record(), today);
    expect(view.status).toBe("claimed");
    expect(view.price).toBeNull();
    expect(view.entry).toEqual({
      registry_number: "MS-000342",
      display_name: "M. Okafor",
      message: "For the first morning.",
      is_first_on_date: true,
      certificate_url: null,
      stamped_at: "2026-09-01T10:15:00.000Z",
      occasion: "birth",
      certificate_language: "ar",
      name_withheld: false,
      tier: null,
    });
  });

  it("withholds the name and message until moderation approves them (invariant 9)", () => {
    for (const moderation of ["pending", "rejected"]) {
      const view = composeMinuteView(date, elevenEleven, record({ moderation }), today);
      expect(view.entry?.display_name).toBeNull();
      expect(view.entry?.message).toBeNull();
      expect(view.entry?.registry_number).toBe("MS-000342");
      expect(view.entry?.name_withheld).toBe(false);
    }
  });

  // Hidden unless the registrant chose to show them, even once approved.
  it("withholds the name and message of a registrant who did not choose to show them", () => {
    for (const moderation of ["approved", "pending"]) {
      const view = composeMinuteView(date, elevenEleven, record({ moderation, namePublic: false }), today);
      expect(view.entry?.display_name).toBeNull();
      expect(view.entry?.message).toBeNull();
      expect(view.entry?.name_withheld).toBe(true);
    }
  });
});

describe("cache tags", () => {
  it("names the entries a claim on a date must invalidate", () => {
    expect(dayTag("2027-03-14")).toBe("day:2027-03-14");
    expect(monthTag("2027-03")).toBe("month:2027-03");
    // "recent" must stay in this list: Recently entered is cached for hours and
    // relies on this tag, not on its own expiry, to show a new entry the moment it is made.
    expect(tagsForClaimOn("2027-03-14")).toEqual(["day:2027-03-14", "month:2027-03", "recent"]);
    expect(entryTag("MS-000342")).toBe("entry:MS-000342");
  });
});
