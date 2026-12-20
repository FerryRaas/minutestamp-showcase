import { describe, expect, it } from "vitest";

import { occasionCoinPath, occasionCoinSvg, occasionMark, parseCoinFile } from "@/lib/certificate/emblem";

// The mark the day grid popover wears for a date's default occasion.

function svgOf(emblem: string): string {
  expect(emblem.startsWith("data:image/svg+xml;base64,")).toBe(true);
  return Buffer.from(emblem.slice("data:image/svg+xml;base64,".length), "base64").toString("utf8");
}

describe("an occasion's mark", () => {
  it("names the occasion and draws its emblem in its own colours", async () => {
    const mark = await occasionMark("valentines-day");
    expect(mark?.name).toBe("Valentine's Day");
    const svg = svgOf(mark?.emblem ?? "");
    expect(svg).toContain("<svg");
    expect(svg).toMatch(/<path/);
    expect(svg).not.toMatch(/NaN|undefined/);
    // The coin carries the occasion's own ground, not the site's.
    expect(svg).toContain("#1C0810");
  });

  it("names an occasion whose design is unfinished, and draws nothing for it", async () => {
    const mark = await occasionMark("april-fools-day");
    expect(mark).toEqual({ id: "april-fools-day", name: "April Fools' Day", emblem: null });
  });

  it("has nothing to show for a date with no default occasion, or an unknown one", async () => {
    expect(await occasionMark(null)).toBeNull();
    expect(await occasionMark("no-such-occasion")).toBeNull();
  });

  it("draws every occasion that a date can default to", async () => {
    const defaults = ["new-years-day", "leap-day", "international-womens-day", "nowruz", "earth-day", "halloween", "christmas", "june-solstice"];
    for (const occasion of defaults) {
      const mark = await occasionMark(occasion);
      expect(mark?.emblem, occasion).not.toBeNull();
      expect(svgOf(mark?.emblem ?? ""), occasion).not.toMatch(/NaN|undefined/);
    }
  });
});

// The home page shows coins as small images, since some weigh 245 KB as SVG.
describe("an occasion's coin as an image", () => {
  it("has an address that names the occasion and a version of its drawing", async () => {
    const path = await occasionCoinPath("wedding");
    expect(path).toMatch(/^\/api\/occasion-coin\/wedding\.[0-9a-f]{10}\.png$/);
    expect(parseCoinFile(path?.split("/").pop() ?? "")).toEqual({ occasion: "wedding", version: path?.split(".")[1] });
  });

  it("changes its version only when the drawing changes", async () => {
    expect(await occasionCoinPath("wedding")).toBe(await occasionCoinPath("wedding"));
    expect(await occasionCoinPath("wedding")).not.toBe(await occasionCoinPath("birth"));
  });

  it("has none for an unfinished or unknown occasion, and reads no other file name", async () => {
    expect(await occasionCoinSvg("april-fools-day")).toBeNull();
    expect(await occasionCoinPath("no-such-occasion")).toBeNull();
    for (const file of ["wedding.png", "wedding.0123456789.svg", "../wedding.0123456789.png", "Wedding.0123456789.png"]) {
      expect(parseCoinFile(file), file).toBeNull();
    }
  });
});
