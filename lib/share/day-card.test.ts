import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import type { Composition, Layer } from "@/lib/certificate/render";
import { composeDayCard, dayCardModel, dayCardPath, parseDayCardFile, renderDayCard, DAY_CARD_SIZE } from "@/lib/share/day-card";
import { composeSiteCard, siteCardPath, siteCardVersion, parseSiteCardFile, SITE_CARD_MINUTE, SITE_CARD_WORDS } from "@/lib/share/site-card";
import { SHARE_SAFE_SQUARE } from "@/lib/share/card";
import { loadSharePalette } from "@/lib/share/palette";
import type { CellStatus, DayView } from "@/lib/registry/types";

// A day's link preview is its grid, lit where it is claimed, under its date; the home
// page's is the grid with one minute in the notation beside it.

const today = "2026-09-19";

function dayOf(statuses: Readonly<Record<number, CellStatus>>, claimedCount?: number): DayView {
  return {
    claimed_count: claimedCount ?? Object.values(statuses).filter((status) => status === "claimed").length,
    date_band: "standard",
    cells: Array.from({ length: 1440 }, (_, minute_index) => ({ minute_index, status: statuses[minute_index] ?? "available", tier: null })),
  };
}

function layer(composition: Composition, id: string): Layer {
  const found = composition.layers.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`no ${id} layer`);
  return found;
}

const inside = (outer: { width: number; height: number }, inner: Layer) =>
  inner.x >= 0 && inner.y >= 0 && inner.x + inner.width <= outer.width && inner.y + inner.height <= outer.height;

const overlaps = (a: Layer, b: Layer) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The words a chat that crops the preview to its centred square still shows (M2b's rule). */
const WORDS = ["brand-mark", "brand", "title", "detail"];
const inSquare = (placed: Layer) => placed.x >= SHARE_SAFE_SQUARE.left && placed.x + placed.width <= SHARE_SAFE_SQUARE.right;

function wordsLaidOut(composition: Composition): void {
  expect(composition.missingGlyphs).toBe(0);
  for (const placed of composition.layers) expect(inside(DAY_CARD_SIZE, placed), placed.id).toBe(true);
  for (const id of WORDS) {
    expect(inSquare(layer(composition, id)), id).toBe(true);
    expect(overlaps(layer(composition, id), layer(composition, "grid")), id).toBe(false);
  }
  expect(overlaps(layer(composition, "brand"), layer(composition, "title"))).toBe(false);
  expect(overlaps(layer(composition, "title"), layer(composition, "detail"))).toBe(false);
}

describe("a day's link preview", () => {
  it("carries the date, its occasion and the day header's count", () => {
    const model = dayCardModel("2027-02-14", dayOf({ 581: "claimed", 600: "pending" }), today);
    expect(model).toMatchObject({ title: "14 February 2027", label: "Valentine's Day", tally: "1 of 1440 minutes claimed" });
    expect(model.claimed).toEqual([581]);
    expect(model.pending).toEqual([600]);
  });

  it("gives a past date no count, as its header does, and the entry #1 hook while it holds", () => {
    const past = dayCardModel("1987-06-02", dayOf({ 5: "claimed" }), today);
    expect(past.tally).toBeNull();
    expect(dayCardModel("1987-06-02", dayOf({}), today).tally).toBe("Entry #1 of 1440 for this date");
  });

  it("moves to a new address whenever what it draws changes, and only then", () => {
    const before = dayCardPath(dayCardModel("2027-03-16", dayOf({ 10: "claimed" }), today));
    expect(before).toMatch(/^\/api\/day-card\/2027-03-16\.png\?v=[0-9a-f]{10}$/);
    expect(dayCardPath(dayCardModel("2027-03-16", dayOf({ 10: "claimed" }), today))).toBe(before);
    expect(dayCardPath(dayCardModel("2027-03-16", dayOf({ 10: "claimed", 11: "claimed" }), today))).not.toBe(before);
    expect(dayCardPath(dayCardModel("2027-03-16", dayOf({ 10: "claimed", 11: "pending" }), today))).not.toBe(before);
    // The day the date passes, its count goes, as it does from the header.
    expect(dayCardPath(dayCardModel("2027-03-16", dayOf({ 10: "claimed" }), "2027-03-17"))).not.toBe(before);
  });

  it("answers only a claimable date's file", () => {
    expect(parseDayCardFile("2027-03-16.png", today)).toEqual({ date: "2027-03-16", language: "en" });
    // An Arabic preview has an address of its own; English has only the plain one.
    expect(parseDayCardFile("2027-03-16.ar.png", today)).toEqual({ date: "2027-03-16", language: "ar" });
    expect(parseDayCardFile("2027-03-16.en.png", today)).toBeNull();
    expect(parseDayCardFile("2027-03-16.de.png", today)).toBeNull();
    expect(parseDayCardFile("2027-02-30.png", today)).toBeNull();
    expect(parseDayCardFile("1900-01-01.png", today)).toBeNull();
    expect(parseDayCardFile("2027-03-16.jpg", today)).toBeNull();
  });

  it("lights each claimed minute and rings each pending one, over the whole day", async () => {
    const palette = await loadSharePalette();
    const composition = await composeDayCard(dayCardModel("2027-02-14", dayOf({ 0: "claimed", 581: "claimed", 1439: "pending" }), today), palette);
    const grid = layer(composition, "grid").svg;
    expect(grid.match(new RegExp(`fill="${palette.accent}"`, "g"))).toHaveLength(2);
    expect(grid.match(/stroke-opacity/g)).toHaveLength(1);
    wordsLaidOut(composition);
  });

  it("fits a long occasion name inside the square", async () => {
    const composition = await composeDayCard(
      { ...dayCardModel("2027-03-16", dayOf({}), today), label: "International Day for the Elimination of Racial Discrimination · Somewhere" },
      await loadSharePalette(),
    );
    wordsLaidOut(composition);
  });

  it("is drawn as a PNG at the size link previews use", async () => {
    const png = await renderDayCard(dayCardModel("2027-02-14", dayOf({ 581: "claimed" }), today));
    const view = new DataView(png);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
  }, 30_000);

  it("uses none of the words the product never uses", () => {
    for (const date of ["2027-02-14", "1987-06-02"]) {
      const { title, label, tally, alt } = dayCardModel(date, dayOf({}), today);
      expect(bannedWordsIn("en", [title, label, tally, alt].join("\n"))).toEqual([]);
    }
  });
});

describe("the home page's link preview", () => {
  it("shows the headline, the notation's example, and a grid with that minute lit", async () => {
    const palette = await loadSharePalette();
    const composition = await composeSiteCard(palette);
    expect(SITE_CARD_MINUTE).toEqual({ date: "2027-03-14", minuteIndex: 581 });
    expect(layer(composition, "grid").svg).toContain(`fill="${palette.accent}"`);
    wordsLaidOut(composition);
  });

  it("has one address per drawing", async () => {
    const palette = await loadSharePalette();
    expect(siteCardPath(siteCardVersion(palette))).toMatch(/^\/api\/site-card\/home\.png\?v=[0-9a-f]{10}$/);
    expect(siteCardVersion({ ...palette, accent: "#FFFFFF" })).not.toBe(siteCardVersion(palette));
    expect(parseSiteCardFile("home.png")).toBe("en");
    expect(parseSiteCardFile("home.ar.png")).toBe("ar");
    expect(parseSiteCardFile("home.en.png")).toBeNull();
    expect(parseSiteCardFile("other.png")).toBeNull();
    expect(siteCardPath("abc", "ar")).toBe("/api/site-card/home.ar.png?v=abc");
  });

  // The Arabic page's preview reads from the right, as its grid does.
  it("draws the Arabic headline, and the grid mirrored with its hours on the right", async () => {
    const palette = await loadSharePalette();
    const english = await composeSiteCard(palette, "en");
    const arabic = await composeSiteCard(palette, "ar");
    const litCell = (svg: string) => new RegExp(`<rect x="([\\d.]+)" y="([\\d.]+)"[^>]*fill="${palette.accent}"/>`).exec(svg);
    const englishCell = litCell(layer(english, "grid").svg);
    const arabicCell = litCell(layer(arabic, "grid").svg);
    expect(arabicCell?.[2]).toBe(englishCell?.[2]);
    // 09:41 is column 41 from the left in English, and from the right in Arabic: 18 from the left.
    expect(Number(arabicCell?.[1])).toBeCloseTo((Number(englishCell?.[1]) * 18) / 41, 1);
    expect(layer(arabic, "hour-0").x).toBeGreaterThan(layer(english, "hour-0").x);
    expect(bannedWordsIn("ar", `${SITE_CARD_WORDS.ar.headline}\n${SITE_CARD_WORDS.ar.alt}`)).toEqual([]);
    wordsLaidOut(arabic);
  });
});
