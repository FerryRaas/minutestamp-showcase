import { classicTheme } from "@/lib/certificate/themes/classic";
import { anniversary } from "@/lib/certificate/themes/designs/anniversary";
import { birth } from "@/lib/certificate/themes/designs/birth";
import { birthday } from "@/lib/certificate/themes/designs/birthday";
import { christmas } from "@/lib/certificate/themes/designs/christmas";
import { christmasEve } from "@/lib/certificate/themes/designs/christmas-eve";
import { earthDay } from "@/lib/certificate/themes/designs/earth-day";
import { eidAlAdha } from "@/lib/certificate/themes/designs/eid-al-adha";
import { eidAlFitr } from "@/lib/certificate/themes/designs/eid-al-fitr";
import { engagement } from "@/lib/certificate/themes/designs/engagement";
import { firstMeeting } from "@/lib/certificate/themes/designs/first-meeting";
import { graduation } from "@/lib/certificate/themes/designs/graduation";
import { halloween } from "@/lib/certificate/themes/designs/halloween";
import { internationalWomensDay } from "@/lib/certificate/themes/designs/international-womens-day";
import { internationalWorkersDay } from "@/lib/certificate/themes/designs/international-workers-day";
import { journey } from "@/lib/certificate/themes/designs/journey";
import { leapDay } from "@/lib/certificate/themes/designs/leap-day";
import { nationalSymbolFor } from "@/lib/certificate/themes/designs/national";
import { nationalDayWith } from "@/lib/certificate/themes/designs/national-day";
import { newHome } from "@/lib/certificate/themes/designs/new-home";
import { newYearsDay } from "@/lib/certificate/themes/designs/new-years-day";
import { newYearsEve } from "@/lib/certificate/themes/designs/new-years-eve";
import { nowruz } from "@/lib/certificate/themes/designs/nowruz";
import { ramadan } from "@/lib/certificate/themes/designs/ramadan";
import { saintPatricksDay } from "@/lib/certificate/themes/designs/saint-patricks-day";
import { decemberSolstice, juneSolstice, marchEquinox, septemberEquinox } from "@/lib/certificate/themes/designs/seasons";
import { thanksgivingCanada, thanksgivingUs } from "@/lib/certificate/themes/designs/thanksgiving";
import { valentinesDay } from "@/lib/certificate/themes/designs/valentines-day";
import { wedding } from "@/lib/certificate/themes/designs/wedding";
import { CLASSIC_THEME, isOccasionOffered, NATIONAL_PREFIX } from "@/lib/certificate/themes/offered";
import type { Palette, ThemeDrawing } from "@/lib/certificate/themes/types";

export type { Palette, ThemeDrawing } from "@/lib/certificate/themes/types";
export { CLASSIC_THEME, DESIGNED_OCCASIONS, isOccasionOffered, NATIONAL_PREFIX } from "@/lib/certificate/themes/offered";

// Which design a certificate draws with. An occasion is offered
// only once its design exists; until then, and for a claim with no
// occasion, the certificate is classic. The occasion designs arrive.

const DRAWINGS: Readonly<Record<string, ThemeDrawing>> = {
  [CLASSIC_THEME]: classicTheme,
  // Batch 1.
  "valentines-day": valentinesDay,
  birth,
  journey,
  ramadan,
  "eid-al-fitr": eidAlFitr,
  "eid-al-adha": eidAlAdha,
  // Batch 2.
  "new-years-day": newYearsDay,
  "new-years-eve": newYearsEve,
  "christmas-eve": christmasEve,
  christmas,
  halloween,
  "leap-day": leapDay,
  // Batch 3.
  "international-womens-day": internationalWomensDay,
  "saint-patricks-day": saintPatricksDay,
  nowruz,
  "earth-day": earthDay,
  "international-workers-day": internationalWorkersDay,
  "march-equinox": marchEquinox,
  "june-solstice": juneSolstice,
  "september-equinox": septemberEquinox,
  "december-solstice": decemberSolstice,
  // Batch 4.
  birthday,
  "first-meeting": firstMeeting,
  engagement,
  wedding,
  anniversary,
  graduation,
  "new-home": newHome,
  // Batch 5, Thanksgiving in each country (2026-10-12).
  "thanksgiving-us": thanksgivingUs,
  "thanksgiving-canada": thanksgivingCanada,
};

/** Themes that wear one palette between them, under its own name in design/tokens.css. */
const SHARED_PALETTES: Readonly<Record<string, string>> = {
  "march-equinox": "seasons",
  "june-solstice": "seasons",
  "september-equinox": "seasons",
  "december-solstice": "seasons",
};

/** The design a certificate draws: its occasion's, or the classic one. */
export function themeFor(occasion: string | null): string {
  return occasion !== null && isOccasionOffered(occasion) ? occasion : CLASSIC_THEME;
}

export function themeDrawing(theme: string): ThemeDrawing {
  // A country's own symbol where it has one, the template's star where it has none.
  if (theme.startsWith(NATIONAL_PREFIX)) return nationalDayWith(nationalSymbolFor(theme, NATIONAL_PREFIX));
  return DRAWINGS[theme] ?? classicTheme;
}

export function themeIds(): readonly string[] {
  return Object.keys(DRAWINGS);
}

/**
 * A theme's palette from the tokens of design/tokens.css: `--cert-<id>-<role>`, the classic
 * certificate's included. None of them reads the site's own colours, so the site can be
 * restyled without redrawing a certificate.
 */
export function themePalette(theme: string, tokens: Readonly<Record<string, string>>): Palette {
  const read = (name: string): string => {
    const value = tokens[name];
    if (value === undefined) throw new Error(`design/tokens.css has no --${name}`);
    return value;
  };
  const national = theme.startsWith(NATIONAL_PREFIX);
  const source = national ? "national" : SHARED_PALETTES[theme] ?? theme;
  const role = (name: "bg" | "ink" | "dim" | "accent" | "faint" | "grid") => read(`cert-${source}-${name}`);
  const palette: Palette = { bg: role("bg"), ink: role("ink"), dim: role("dim"), accent: role("accent"), faint: role("faint"), grid: role("grid") };
  return national ? { ...palette, stripes: flagColours(theme, tokens) } : palette;
}

/**
 * A national day's flag colours, from the generated design/flag-colours.css. The country is
 * the first one or two parts of the occasion's name that the file knows a flag for, which
 * tells `national-gb-eng-…` from `national-gb-…`.
 */
function flagColours(theme: string, tokens: Readonly<Record<string, string>>): readonly string[] {
  const parts = theme.slice(NATIONAL_PREFIX.length).split("-");
  for (const size of [2, 1]) {
    const country = parts.slice(0, size).join("-");
    const colours = [1, 2, 3].map((i) => tokens[`flag-${country}-${i}`]).filter((colour): colour is string => colour !== undefined);
    if (colours.length >= 2) return colours;
  }
  throw new Error(`design/flag-colours.css has no flag for ${theme}`);
}
