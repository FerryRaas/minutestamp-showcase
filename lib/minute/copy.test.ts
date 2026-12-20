import { describe, expect, it } from "vitest";

import { firstEntryHook, minuteMetadata, nextStepLine, priceReason, stampLine, statusLabel } from "@/lib/minute/copy";
import { clockToMinuteIndex } from "@/lib/pricing/minute";
import { price } from "@/lib/pricing/price";
import type { ClaimRecord } from "@/lib/registry/source";

const TODAY = "2026-09-14";

function quote(date: string, clock: string, today: string = TODAY) {
  return price(date, clockToMinuteIndex(clock), today);
}

function claim(overrides: Partial<ClaimRecord> = {}): ClaimRecord {
  return {
    status: "active",
    registryNumber: "MS-000342",
    displayName: "M. Okafor",
    message: null,
    moderation: "approved",
    isFirstOnDate: false,
    certificateUrl: null,
    stampedAt: "2026-09-01T10:15:42.000Z",
    occasion: null,
    certificateLanguage: "en",
    namePublic: true, messagePublic: true,
    ...overrides,
  };
}

// Since 2026-10-02, at the owner's word, in plain words: the window the date's step covers, in
// the published table's words, after the date's place in the calendar when it is not a
// standard one, and the minute's band only while bands are priced apart (none is).
describe("the price reason", () => {
  it("names the date's place in the calendar, and the window its step covers", () => {
    // 11:11 was a Pattern minute at $120 until M7.9. It reads like every other minute now,
    // which is the point: nothing about the clock it shows changes what it costs.
    expect(priceReason(quote("2027-02-14", "11:11"))).toBe("Marquee date ×1.5, 180 to 31 days away, $12.");
    expect(priceReason(quote("2027-02-14", "09:41"))).toBe("Marquee date ×1.5, 180 to 31 days away, $12.");
    // The September equinox: the season days are the notable ones.
    expect(priceReason(quote("2026-09-23", "09:41"))).toBe("Notable date ×1.25, the final 30 days, $13.");
  });

  it("says a past date has passed, and a standard date only its window", () => {
    expect(priceReason(quote("1987-06-03", "09:41"))).toBe("Once the date has passed, $12.");
    expect(priceReason(quote("1987-02-14", "09:41"))).toBe("Marquee date ×1.5, once the date has passed, $18.");
    expect(priceReason(quote("1999-12-31", "00:00"))).toBe("Marquee date ×1.5, once the date has passed, $18.");
    expect(priceReason(quote("2027-07-15", "13:00"))).toBe("More than 180 days away, $6.");
    expect(priceReason(quote("2027-07-15", "09:41"))).toBe("More than 180 days away, $6.");
  });
});

// Implementation requirement 4: "$8 now. Moves to $10 on 14 February 2027."
describe("the next step line", () => {
  it("quotes the next price and its date", () => {
    expect(nextStepLine(quote("2027-02-14", "09:41"))).toBe("$12 now. Moves to $15 on 15 January 2027.");
    expect(nextStepLine(quote("2027-07-15", "09:41"))).toBe("$6 now. Moves to $8 on 16 January 2027.");
  });

  it("says 'after' the date when the next step is the Archive", () => {
    expect(nextStepLine(quote("2026-09-23", "09:41"))).toBe("$13 now. Moves to $15 after 23 September 2026.");
  });

  it("says tomorrow when the step comes the day after today", () => {
    const today = "2026-10-02";
    expect(nextStepLine(price("2026-10-02", 1055, today), "en", today)).toBe("$10 now. Moves to $12 tomorrow.");
    expect(nextStepLine(price("2026-10-02", 1055, today), "ar", today)).toBe("⁦$10⁩ الآن، ويصبح ⁦$12⁩ غدًا.");
    expect(nextStepLine(price("2026-10-02", 1055, today), "zh", today)).toBe("现价 $10，明天升至 $12。");
    expect(nextStepLine(price("2026-10-02", 1055, today), "ja", today)).toBe("現在$10。明日から$12になります。");
    // Told no today, or a step further off, it names the date as before.
    expect(nextStepLine(price("2026-10-02", 1055, today))).toBe("$10 now. Moves to $12 after 2 October 2026.");
    expect(nextStepLine(price("2026-10-03", 1055, today), "en", today)).toBe("$10 now. Moves to $12 after 3 October 2026.");
  });

  it("is absent when the price can no longer move", () => {
    expect(nextStepLine(quote("1987-06-03", "09:41"))).toBeNull();
    expect(nextStepLine(quote("1987-02-14", "11:11"))).toBeNull();
  });
});

// Being first on a date is the hook of the Archive. Only while it is true.
describe("the entry #1 hook", () => {
  it("offers a past date with no entry its first", () => {
    expect(firstEntryHook({ date: "1987-06-03", claimedCount: 0, today: TODAY })).toBe(
      "You would hold entry #1 of 1440 for 3 June 1987.",
    );
  });

  it("is absent once the date has an entry, and for today or a date to come", () => {
    expect(firstEntryHook({ date: "1987-06-03", claimedCount: 1, today: TODAY })).toBeNull();
    expect(firstEntryHook({ date: TODAY, claimedCount: 0, today: TODAY })).toBeNull();
    expect(firstEntryHook({ date: "2027-03-14", claimedCount: 0, today: TODAY })).toBeNull();
  });
});

describe("the status label", () => {
  it("is the same wording as the grid popover", () => {
    expect(statusLabel("available")).toBe("Available");
    expect(statusLabel("pending")).toBe("Being claimed");
    expect(statusLabel("claimed")).toBe("Claimed");
  });
});

describe("the stamp line", () => {
  it("states when the entry was recorded, in UTC and 24-hour time", () => {
    expect(stampLine("2026-09-01T10:15:42.000Z")).toBe("Entered into the registry on 1 September 2026 at 10:15 UTC.");
    expect(stampLine("2026-12-31T23:59:59.999Z")).toBe("Entered into the registry on 31 December 2026 at 23:59 UTC.");
  });
});

// Settled: no price in link previews, and only claimed entries are indexed, the
// minutes of the moments apart (after M7.18).
describe("the page metadata", () => {
  const date = "2027-02-14";
  const minuteIndex = 581;

  it("describes a claimed entry with its approved registrant", () => {
    expect(minuteMetadata(date, minuteIndex, claim())).toEqual({
      title: "2027-02-14 · 09:41 · #582",
      description: "Entry MS-000342: M. Okafor claimed minute 09:41 of 14 February 2027.",
      path: "/minute/2027-02-14/09:41",
      indexable: true,
    });
  });

  it("leaves out a name that moderation has not approved (invariant 9)", () => {
    for (const moderation of ["pending", "rejected"]) {
      expect(minuteMetadata(date, minuteIndex, claim({ moderation })).description).toBe(
        "Entry MS-000342: minute 09:41 of 14 February 2027.",
      );
    }
  });

  it("leaves out a name its registrant chose not to show", () => {
    expect(minuteMetadata(date, minuteIndex, claim({ namePublic: false })).description).toBe(
      "Entry MS-000342: minute 09:41 of 14 February 2027.",
    );
  });

  it("marks a minute with no entry as not for indexing, and never quotes a price", () => {
    for (const held of [null, claim({ status: "pending" })]) {
      const metadata = minuteMetadata(date, minuteIndex, held);
      expect(metadata).toEqual({
        title: "2027-02-14 · 09:41 · #582",
        description: "No entry yet for minute 09:41 of 14 February 2027.",
        path: "/minute/2027-02-14/09:41",
        indexable: false,
      });
      expect(metadata.description).not.toContain("$");
    }
  });

  // Settled after M7.18, the owner's call: a moment's minute says what it is known for, so it
  // is worth a search result before anyone claims it, and it is in the sitemap either way.
  it("indexes a moment's minute before it is claimed, and names the moment", () => {
    for (const held of [null, claim({ status: "pending" })]) {
      expect(minuteMetadata("1969-07-21", 176, held)).toEqual({
        title: "1969-07-21 · 02:56 · #177",
        description: "The first step on the Moon. No entry yet for minute 02:56 of 21 July 1969.",
        path: "/minute/1969-07-21/02:56",
        indexable: true,
      });
    }
    expect(minuteMetadata("1969-07-21", 176, claim()).description).toBe(
      "The first step on the Moon. Entry MS-000342: M. Okafor claimed minute 02:56 of 21 July 1969.",
    );
  });
});
