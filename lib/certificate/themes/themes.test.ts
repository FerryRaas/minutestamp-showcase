import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { GIFT_CARD_LAYOUT_VERSION } from "@/lib/certificate/gift-card";
import { CERTIFICATE_LAYOUT_VERSION } from "@/lib/certificate/model";
import { handAngle } from "@/lib/certificate/themes/classic";
import { CLASSIC_THEME, DESIGNED_OCCASIONS, isOccasionOffered, NATIONAL_PREFIX, themeDrawing, themeFor, themeIds, themePalette } from "@/lib/certificate/themes";
import { NATIONAL_SYMBOLS } from "@/lib/certificate/themes/designs/national";
import { nationalDay } from "@/lib/certificate/themes/designs/national-day";
import { parseTokens } from "@/lib/certificate/tokens";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";

const tokens = {
  ...parseTokens(readFileSync(join(process.cwd(), "design", "tokens.css"), "utf8")),
  ...parseTokens(readFileSync(join(process.cwd(), "design", "flag-colours.css"), "utf8")),
};

describe("themes", () => {
  // The claim form asks this list, not the drawings, so the two must never part.
  it("offer exactly the occasions that have a drawing", () => {
    expect([...DESIGNED_OCCASIONS].sort()).toEqual(themeIds().filter((theme) => theme !== CLASSIC_THEME).sort());
  });

  it("draw classic for no occasion, and for an occasion whose design is unfinished", () => {
    expect(themeFor(null)).toBe(CLASSIC_THEME);
    expect(themeFor("april-fools-day")).toBe(CLASSIC_THEME);
    expect(isOccasionOffered("april-fools-day")).toBe(false);
    expect(isOccasionOffered(CLASSIC_THEME)).toBe(false);
  });

  it("draw an occasion's own design once it exists, which offers the occasion", () => {
    expect(themeFor("valentines-day")).toBe("valentines-day");
    expect(isOccasionOffered("valentines-day")).toBe(true);
  });

  it("are named for occasions in the catalogue", () => {
    const ids = new Set(
      [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated].map((occasion) => occasion.id),
    );
    expect(themeIds().filter((theme) => theme !== CLASSIC_THEME && !ids.has(theme))).toEqual([]);
  });

  it("take every colour from design/tokens.css", () => {
    for (const theme of themeIds()) {
      for (const [role, value] of Object.entries(themePalette(theme, tokens))) {
        expect(value, `${theme} ${role}`).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    }
  });

  it("draw the classic certificate in its own colours, whatever the site's are", () => {
    const classic = themePalette(CLASSIC_THEME, tokens);
    const restyledSite = { ...tokens, bg: "#FFFFFF", surface: "#FFFFFF", text: "#000000", "text-dim": "#111111", accent: "#222222", line: "#333333" };
    expect(themePalette(CLASSIC_THEME, restyledSite)).toEqual(classic);
    expect(classic).toEqual({
      bg: tokens["cert-classic-bg"],
      ink: tokens["cert-classic-ink"],
      dim: tokens["cert-classic-dim"],
      accent: tokens["cert-classic-accent"],
      faint: tokens["cert-classic-faint"],
      grid: tokens["cert-classic-grid"],
    });
  });

  it("fail loudly on a theme with no palette", () => {
    expect(() => themePalette("no-such-theme", tokens)).toThrow(/tokens\.css/);
  });
});

describe("every design", () => {
  it("draws its emblem and band, in portrait and link-preview sizes", () => {
    for (const theme of themeIds()) {
      const palette = themePalette(theme, tokens);
      const drawing = themeDrawing(theme);
      for (const [r, band, width, height] of [[108, 24, 1200, 1500], [96, 14, 1200, 630]]) {
        const emblem = drawing.emblem({ cx: 600, cy: 215, r, palette, minuteIndex: 581 });
        const frame = drawing.band({ width, height, inset: 40, band, scale: band / 24, palette });
        expect(emblem, theme).toMatch(/<(path|circle)/);
        expect(frame, theme).toMatch(/<(path|rect|circle)/);
        expect(`${emblem}${frame}`, theme).not.toMatch(/NaN|undefined/);
      }
    }
  });
});

describe("national days", () => {
  // Israel's and Nepal's days follow their own calendars, so the buyer dates them.
  const nationalOccasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.buyerDated].filter(({ id }) => id.startsWith(NATIONAL_PREFIX));

  it("are all offered, and all draw the one template's band", () => {
    expect(nationalOccasions.length).toBeGreaterThan(190);
    for (const { id } of nationalOccasions) {
      expect(isOccasionOffered(id), id).toBe(true);
      expect(themeDrawing(id).band, id).toBe(nationalDay.band);
    }
  });

  // A country's own symbol in the medallion, the owner's list, batch by batch.
  it("draw a country's symbol in the medallion where it has one, and the star where it has none", () => {
    for (const { id, country } of nationalOccasions) {
      const symbol = country !== null && NATIONAL_SYMBOLS[country.toLowerCase()] !== undefined;
      if (symbol) expect(themeDrawing(id).emblem, id).not.toBe(nationalDay.emblem);
      else expect(themeDrawing(id).emblem, id).toBe(nationalDay.emblem);
    }
  });

  it("have symbols only for countries the catalogue holds, batch by batch", () => {
    const countries = new Set(nationalOccasions.map(({ country }) => country?.toLowerCase()));
    for (const code of Object.keys(NATIONAL_SYMBOLS)) expect(countries.has(code), code).toBe(true);
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(expect.arrayContaining(["sa", "ae", "qa", "kw", "bh", "om", "eg", "jo", "lb", "sy", "iq", "ps", "ye", "ma", "dz", "tn", "ly", "sd"]));
    // Batch 3: the rest of Europe; four keep the star, for reasons the occasions spec gives.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(
      expect.arrayContaining(["al", "am", "az", "by", "ba", "bg", "hr", "cy", "cz", "ee", "ge", "hu", "is", "mt", "md", "me", "mk", "ro", "rs", "sk", "si", "li", "lv", "lt", "lu"]),
    );
    for (const kept of ["ad", "mc", "sm", "va"]) expect(NATIONAL_SYMBOLS[kept], kept).toBeUndefined();
    // Batch 7, the last: Oceania.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(expect.arrayContaining(["fj", "ki", "mh", "fm", "nr", "pw", "pg", "ws", "sb", "to", "tv", "vu"]));
    // Batch 6: the rest of the Americas and the Caribbean.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(
      expect.arrayContaining(["ag", "bs", "bb", "bz", "bo", "cl", "co", "cr", "cu", "dm", "do", "ec", "sv", "gd", "gt", "gy", "ht", "hn", "jm", "ni", "pa", "py", "pe", "kn", "lc", "vc", "sr", "tt", "uy", "ve"]),
    );
    // Batch 5: the rest of Asia, with Israel's hoopoe; North Korea keeps the star.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(
      expect.arrayContaining(["af", "bd", "bt", "bn", "kh", "kz", "kg", "la", "my", "mv", "mn", "mm", "sg", "lk", "tj", "th", "tl", "tm", "uz", "vn", "np", "il"]),
    );
    expect(NATIONAL_SYMBOLS.kp).toBeUndefined();
    // Batch 4: Africa; twenty-two keep the star, likewise.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(
      expect.arrayContaining(["ao", "bj", "bw", "bi", "td", "km", "cd", "ci", "dj", "et", "gm", "gh", "mr", "mu", "na", "rw", "sn", "sc", "tz", "zm", "zw", "ke", "mg", "ml"]),
    );
    for (const kept of ["bf", "cv", "cm", "cf", "cg", "gq", "er", "sz", "ga", "gn", "gw", "ls", "lr", "mw", "mz", "ne", "st", "sl", "so", "ss", "tg", "ug"]) {
      expect(NATIONAL_SYMBOLS[kept], kept).toBeUndefined();
    }
    // Batch 2: the other countries the occasions spec named for bespoke designs.
    expect(Object.keys(NATIONAL_SYMBOLS)).toEqual(
      expect.arrayContaining(["us", "ca", "mx", "br", "ar", "gb-eng", "gb-sct", "gb-wls", "fr", "de", "it", "es", "pt", "nl", "be", "ch", "at", "gr", "se", "no", "dk", "fi", "pl", "ua", "ru", "tr", "cn", "jp", "kr", "ph", "in", "pk", "id", "ir", "au", "nz", "ng", "za"]),
    );
  });

  it("draw each symbol as sound SVG, with nothing left out of its sums", () => {
    for (const code of Object.keys(NATIONAL_SYMBOLS)) {
      const theme = nationalOccasions.find(({ country }) => country?.toLowerCase() === code)?.id ?? "";
      const svg = themeDrawing(theme).emblem({ cx: 600, cy: 215, r: 108, palette: themePalette(theme, tokens), minuteIndex: 0 });
      expect(svg, code).not.toMatch(/NaN|undefined|Infinity/);
      expect(svg.length, code).toBeGreaterThan(2000);
    }
  });

  it("each stripe their band with their flag's colours, from design/flag-colours.css", () => {
    for (const { id } of nationalOccasions) {
      const stripes = themePalette(id, tokens).stripes ?? [];
      expect(stripes.length, id).toBeGreaterThanOrEqual(2);
      expect(stripes.length, id).toBeLessThanOrEqual(3);
      for (const colour of stripes) expect(colour, id).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("tell a nation of the United Kingdom from the United Kingdom itself", () => {
    const [england, wales] = ["national-gb-eng-saint-georges-day", "national-gb-wls-saint-davids-day"];
    expect(themePalette(england, tokens).stripes).toEqual([tokens["flag-gb-eng-1"], tokens["flag-gb-eng-2"]].filter(Boolean));
    expect(themePalette(england, tokens).stripes).not.toEqual(themePalette(wales, tokens).stripes);
  });

  it("fail loudly on a country with no flag", () => {
    expect(() => themePalette("national-zz-national-day", tokens)).toThrow(/flag-colours\.css/);
  });
});

describe("the classic dial", () => {
  it("runs the day once round, 00 at the top", () => {
    expect(handAngle(0)).toBe(0);
    expect(handAngle(360)).toBe(90);
    expect(handAngle(720)).toBe(180);
    expect(handAngle(1080)).toBe(270);
    expect(handAngle(581)).toBeCloseTo(145.25, 5);
  });

  it("draws a different hand for a different minute", () => {
    const palette = themePalette(CLASSIC_THEME, tokens);
    const draw = (minuteIndex: number) => themeDrawing(CLASSIC_THEME).emblem({ cx: 600, cy: 215, r: 108, palette, minuteIndex });
    expect(draw(581)).not.toBe(draw(582));
    expect(draw(0)).toContain("<circle");
  });
});

// An image's URL carries the layout version and is cached as immutable for a year, so a
// drawing that changes under the same version is never seen by anyone who has the old one.
// Each pair of versions below names the one set of drawings it was published with: change a
// drawing, and this fails until both versions move on and the new set is recorded under them.
const DRAWINGS_BY_VERSION: Readonly<Record<string, string>> = {
  "5/3": "d1e2a83cb9a28b3b",
  "6/4": "180b74c5a02f631f",
  "7/5": "50d7add638e73630",
  // The gift card's quotes beside Chinese, set in the Chinese font; the themes as they were.
  "7/6": "50d7add638e73630",
  // The message under the stamp; the band and the emblem are as they were.
  "8/6": "50d7add638e73630",
  // Batch 5: Thanksgiving in the United States and in Canada; every other drawing as it was.
  "9/6": "6b9ec8b6755e00d7",
};

describe("layout versions", () => {
  it("move on whenever a drawing changes", () => {
    const palette = { bg: "#000001", ink: "#000002", dim: "#000003", accent: "#000004", faint: "#000005", grid: "#000006", stripes: ["#000007", "#000008"] };
    const national = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.buyerDated].map(({ id }) => id).filter((id) => id.startsWith(NATIONAL_PREFIX));
    const drawn = [...themeIds(), ...national].map((theme) => {
      const drawing = themeDrawing(theme);
      return [
        theme,
        drawing.band({ width: 1200, height: 1500, inset: 40, band: 24, scale: 1, palette }),
        drawing.emblem({ cx: 600, cy: 260, r: 108, palette, minuteIndex: 581 }),
      ].join("\n");
    });
    const fingerprint = createHash("sha256").update(drawn.join("\n")).digest("hex").slice(0, 16);
    expect(DRAWINGS_BY_VERSION[`${CERTIFICATE_LAYOUT_VERSION}/${GIFT_CARD_LAYOUT_VERSION}`]).toBe(fingerprint);
  });
});
