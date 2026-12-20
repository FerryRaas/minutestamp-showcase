import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { woffToSfnt } from "@/lib/certificate/text/woff";

// HarfBuzz, compiled to WebAssembly (harfbuzzjs), and the certificate's font files loaded
// into it once per process: a name alone is a TTF in assets/fonts; a path is a slice of a
// Chinese or Japanese font in its package, unwrapped from WOFF as it loads.

type HarfBuzz = typeof import("harfbuzzjs");

export type LoadedFace = {
  readonly file: string;
  readonly font: InstanceType<HarfBuzz["Font"]>;
  readonly upem: number;
  readonly ascender: number;
  readonly descender: number;
  readonly covers: (codePoint: number) => boolean;
  /** The glyph's outline in font units, y up; cached. */
  readonly outline: (glyph: number) => string;
};

export type ShapedGlyph = {
  readonly glyph: number;
  readonly xAdvance: number;
  readonly xOffset: number;
  readonly yOffset: number;
};

let harfbuzz: Promise<HarfBuzz> | undefined;
const faces = new Map<string, Promise<LoadedFace>>();

export function loadHarfBuzz(): Promise<HarfBuzz> {
  harfbuzz ??= import("harfbuzzjs");
  return harfbuzz;
}

export function loadFace(file: string): Promise<LoadedFace> {
  let face = faces.get(file);
  if (face === undefined) {
    face = (async () => {
      const path = file.includes("/") ? join(process.cwd(), file) : join(process.cwd(), "assets", "fonts", file);
      const [hb, data] = await Promise.all([loadHarfBuzz(), readFile(path)]);
      const hbFace = new hb.Face(new hb.Blob(Uint8Array.from(file.endsWith(".woff") ? woffToSfnt(data) : data)));
      const font = new hb.Font(hbFace);
      const unicodes = new Set(hbFace.collectUnicodes());
      const extents = font.hExtents();
      const outlines = new Map<number, string>();
      return {
        file,
        font,
        upem: hbFace.upem,
        ascender: extents.ascender,
        descender: extents.descender,
        covers: (codePoint) => unicodes.has(codePoint),
        outline: (glyph) => {
          let path = outlines.get(glyph);
          if (path === undefined) {
            path = font.glyphToPath(glyph);
            outlines.set(glyph, path);
          }
          return path;
        },
      };
    })();
    faces.set(file, face);
  }
  return face;
}

/** Shapes one run of text in one face and direction; glyphs come back in visual order. */
export async function shape(face: LoadedFace, text: string, rtl: boolean): Promise<ShapedGlyph[]> {
  const hb = await loadHarfBuzz();
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  buffer.setDirection(rtl ? hb.Direction.RTL : hb.Direction.LTR);
  hb.shape(face.font, buffer);
  const positions = buffer.getGlyphPositions();
  return buffer.getGlyphInfos().map((info, index) => ({
    glyph: info.codepoint,
    xAdvance: positions[index].xAdvance,
    xOffset: positions[index].xOffset,
    yOffset: positions[index].yOffset,
  }));
}
