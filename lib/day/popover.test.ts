import { describe, expect, it } from "vitest";

import { minutePopover } from "@/lib/day/popover";
import { priceReason } from "@/lib/minute/copy";
import { price } from "@/lib/pricing/price";

// Grid interaction: the time, status, registrant name if claimed,
// and either "Claim this minute" or "View entry"; from M2c, an available minute's price
// and its reason, and a link to the minute whatever its status.
describe("the minute popover", () => {
  const date = "2027-03-14";
  const minuteIndex = 581;
  const today = "2026-09-13";

  it("offers to claim an available minute, at its price and for its reason", () => {
    const copy = minutePopover({ date, minuteIndex, status: "available", displayName: null, today });
    expect(copy).toEqual({
      notation: "2027-03-14 · 09:41 · #582",
      statusLabel: "Available",
      displayName: null,
      nameWithheld: false,
      action: { kind: "claim" },
      price: copy.price,
      path: "/minute/2027-03-14/09:41",
    });
    // The same price and the same words as the entry page.
    const quote = price(date, minuteIndex, today);
    expect(`${copy.price?.reason}, ${copy.price?.amount}.`).toBe(priceReason(quote));
  });

  it("prices 11:11 like every other minute of its date, since M7.9", () => {
    const at = (minuteIndex: number) =>
      minutePopover({ date: "2027-02-14", minuteIndex, status: "available", displayName: null, today: "2026-09-12" });
    expect(at(11 * 60 + 11).price).toEqual({ amount: "$12", reason: "Marquee date ×1.5, 180 to 31 days away" });
    expect(at(9 * 60 + 41).price).toEqual(at(11 * 60 + 11).price);
  });

  it("says a pending minute is being claimed, with no price and no action", () => {
    expect(minutePopover({ date, minuteIndex, status: "pending", displayName: "Ignored", today })).toEqual({
      notation: "2027-03-14 · 09:41 · #582",
      statusLabel: "Being claimed",
      displayName: null,
      nameWithheld: false,
      action: null,
      price: null,
      path: "/minute/2027-03-14/09:41",
    });
  });

  it("names the registrant of a claimed minute and links to the entry, with no price", () => {
    expect(minutePopover({ date, minuteIndex, status: "claimed", displayName: "M. Okafor", today })).toEqual({
      notation: "2027-03-14 · 09:41 · #582",
      statusLabel: "Claimed",
      displayName: "M. Okafor",
      nameWithheld: false,
      action: { kind: "view", href: "/minute/2027-03-14/09:41" },
      price: null,
      path: "/minute/2027-03-14/09:41",
    });
  });

  // A registrant who did not choose to show their name; the popover says so.
  it("says a claimed minute's name is withheld, and only a claimed minute's", () => {
    expect(minutePopover({ date, minuteIndex, status: "claimed", displayName: null, nameWithheld: true, today })).toMatchObject({
      displayName: null,
      nameWithheld: true,
    });
    expect(minutePopover({ date, minuteIndex, status: "pending", displayName: null, nameWithheld: true, today }).nameWithheld).toBe(false);
  });

  it("shows no name while moderation has not approved one (invariant 9)", () => {
    expect(minutePopover({ date, minuteIndex, status: "claimed", displayName: null, today }).displayName).toBeNull();
  });
});
