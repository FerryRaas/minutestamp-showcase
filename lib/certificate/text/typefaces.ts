import type { HanStyle, HanWeight } from "@/lib/certificate/text/han";

// The typefaces the text setter draws with, each a
// stack of font files in assets/fonts. A character is set in the first file of its stack
// that has it, so the Latin faces fall back to Arabic ones and back again. Every
// stack ends in Chinese and Japanese, a font in slices (lib/certificate/text/han.ts) in the
// forms the paragraph asks for: Noto Serif behind the serifs, Noto Sans behind the rest.

export type Typeface = "serif" | "sans" | "mono" | "arabic-serif" | "arabic-sans";

export type Weight = "regular" | "bold";

/** A font in slices, whose Chinese or Japanese cut the paragraph chooses. */
export type HanEntry = { readonly han: HanStyle; readonly weight: HanWeight };

/** A font file in assets/fonts, or Chinese and Japanese in slices. */
export type StackEntry = string | HanEntry;

const PLEX = "ibm-plex-sans-arabic-arabic";

const SERIF: Readonly<Record<Weight, HanEntry>> = { regular: { han: "serif", weight: 400 }, bold: { han: "serif", weight: 600 } };
const SANS: Readonly<Record<Weight, HanEntry>> = { regular: { han: "sans", weight: 500 }, bold: { han: "sans", weight: 600 } };

export const TYPEFACE_FILES: Readonly<Record<Typeface, Readonly<Record<Weight, readonly StackEntry[]>>>> = {
  serif: {
    regular: ["eb-garamond-latin-400.ttf", "eb-garamond-latin-ext-400.ttf", "amiri-arabic-400.ttf", "amiri-latin-ext-400.ttf", SERIF.regular],
    bold: ["eb-garamond-latin-600.ttf", "eb-garamond-latin-ext-600.ttf", "amiri-arabic-700.ttf", "amiri-latin-ext-700.ttf", SERIF.bold],
  },
  sans: {
    regular: ["inter-latin-500.ttf", "inter-latin-ext-500.ttf", "inter-greek-500.ttf", `${PLEX}-500.ttf`, SANS.regular],
    bold: ["inter-latin-600.ttf", "inter-latin-ext-600.ttf", "inter-greek-600.ttf", `${PLEX}-600.ttf`, SANS.bold],
  },
  mono: {
    regular: ["jetbrains-mono-latin-400.ttf", "jetbrains-mono-latin-ext-400.ttf", `${PLEX}-500.ttf`, SANS.regular],
    bold: ["jetbrains-mono-latin-500.ttf", "jetbrains-mono-latin-ext-500.ttf", `${PLEX}-600.ttf`, SANS.bold],
  },
  "arabic-serif": {
    regular: ["amiri-arabic-400.ttf", "amiri-latin-400.ttf", "amiri-latin-ext-400.ttf", SERIF.regular],
    bold: ["amiri-arabic-700.ttf", "amiri-latin-700.ttf", "amiri-latin-ext-700.ttf", SERIF.bold],
  },
  "arabic-sans": {
    regular: [`${PLEX}-500.ttf`, "inter-latin-500.ttf", "inter-latin-ext-500.ttf", "inter-greek-500.ttf", SANS.regular],
    bold: [`${PLEX}-600.ttf`, "inter-latin-600.ttf", "inter-latin-ext-600.ttf", "inter-greek-600.ttf", SANS.bold],
  },
};
