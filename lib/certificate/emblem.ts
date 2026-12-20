import { createHash } from "node:crypto";

import { svgDataUri } from "@/lib/certificate/ornament";
import { loadCertificateTokens } from "@/lib/certificate/palette";
import { isOccasionOffered, themeDrawing, themeFor, themePalette } from "@/lib/certificate/themes";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { occasionById, occasionTitle } from "@/lib/occasions/resolve";

// An occasion's mark for the site itself: its name, and its certificate emblem as a small
// coin in the occasion's own colours. The day grid popover wears it, so
// a date's default occasion shows quietly without touching the grid.

/** The coin is drawn at this size and scaled by the page; its ring reaches the edge. */
export const COIN_SIZE = 96;

export type OccasionMark = {
  readonly id: string;
  readonly name: string;
  /** A `data:` URI of the emblem, or null while the occasion's design is unfinished. */
  readonly emblem: string | null;
};

export async function occasionMark(occasion: string | null, language: SiteLanguage = "en"): Promise<OccasionMark | null> {
  if (occasion === null) return null;
  const known = occasionById(occasion);
  if (known === null) return null;
  const svg = await occasionCoinSvg(occasion);
  // Every national day is اليوم الوطني in Arabic, so an Arabic page names its country too.
  const name = language === "en" ? known.names.en : occasionTitle(known, language);
  return { id: occasion, name, emblem: svg === null ? null : svgDataUri(svg) };
}

/** The coin as SVG, or null for an unknown occasion or one whose design is unfinished. */
export async function occasionCoinSvg(occasion: string): Promise<string | null> {
  if (occasionById(occasion) === null || !isOccasionOffered(occasion)) return null;
  return coin(occasion);
}

const COIN_FILE = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.([0-9a-f]{10})\.png$/;

/**
 * `/api/occasion-coin/wedding.3f9a1c2b7d.png`: the coin as a small image
 * for the home page, versioned by its drawing. Null when there is no coin.
 */
export async function occasionCoinPath(occasion: string): Promise<string | null> {
  const svg = await occasionCoinSvg(occasion);
  return svg === null ? null : `/api/occasion-coin/${occasion}.${coinVersion(svg)}.png`;
}

export function coinVersion(svg: string): string {
  return createHash("sha256").update(svg).digest("hex").slice(0, 10);
}

export function parseCoinFile(file: string): { occasion: string; version: string } | null {
  const match = COIN_FILE.exec(file);
  return match === null ? null : { occasion: match[1], version: match[2] };
}

async function coin(occasion: string): Promise<string> {
  const theme = themeFor(occasion);
  const palette = themePalette(theme, await loadCertificateTokens());
  // The emblem is drawn larger than the coin and cropped to it, so the motif fills the
  // coin and the medallion's ring and tick scale, too fine to read this small, fall
  // outside it.
  const middle = COIN_SIZE / 2;
  const drawing = themeDrawing(theme).emblem({ cx: middle, cy: middle, r: COIN_SIZE * 0.62, palette, minuteIndex: 0 });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COIN_SIZE} ${COIN_SIZE}" width="${COIN_SIZE}" height="${COIN_SIZE}">`,
    `<clipPath id="coin"><circle cx="${middle}" cy="${middle}" r="${middle - 1}"/></clipPath>`,
    `<circle cx="${middle}" cy="${middle}" r="${middle - 1}" fill="${palette.bg}"/>`,
    `<g clip-path="url(#coin)">${drawing}</g>`,
    "</svg>",
  ].join("");
}
