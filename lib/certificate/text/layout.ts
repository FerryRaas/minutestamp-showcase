import bidiFactory from "bidi-js";

import { hanFamily, lineBreaks, sliceFile, type HanFamily, type HanForms, type HanWeight, type LineBreak } from "@/lib/certificate/text/han";
import { loadFace, shape, type LoadedFace, type ShapedGlyph } from "@/lib/certificate/text/harfbuzz";
import { TYPEFACE_FILES, type StackEntry, type Typeface, type Weight } from "@/lib/certificate/text/typefaces";

// The certificate's text setter. next/og cannot set Arabic, so
// text is set here and handed over as an SVG image of glyph outlines:
// 1. each character takes the first font in its typeface's stack that has it;
// 2. the Unicode bidirectional algorithm (bidi-js) resolves each character's level;
// 3. runs of one level, font and style are shaped by HarfBuzz, words apart;
// 4. lines break greedily at spaces, never at a no-break space, and between two
//    Chinese or Japanese characters where the rules allow (lib/certificate/text/han.ts):
//    at the boundaries of words, and inside a word only when it is wider than the line;
// 5. each line is put in visual order and aligned.
// The drawing carries outlines only, never the text itself.

const bidi = bidiFactory();

export type Span = {
  readonly text: string;
  readonly weight?: Weight;
  /** Defaults to the paragraph's colour. */
  readonly color?: string;
};

export type ParagraphSpec = {
  readonly spans: readonly Span[];
  readonly typeface: Typeface;
  /** Font size in pixels. */
  readonly size: number;
  /** The paragraph's base direction. */
  readonly direction: "ltr" | "rtl";
  readonly color: string;
  readonly maxWidth: number;
  /** Distance between baselines, as a multiple of the size. */
  readonly lineHeight?: number;
  /** `start` is the left edge of a left-to-right paragraph and the right edge of a right-to-left one. */
  readonly align?: "start" | "center" | "end";
  /** `max` keeps the box at `maxWidth`; `fit` narrows it to the widest line. */
  readonly width?: "max" | "fit";
  /** Extra space after each glyph, in ems. Never applied to Arabic, which joins. */
  readonly tracking?: number;
  /** The forms Chinese and Japanese characters are drawn in; Chinese unless said. */
  readonly han?: HanForms;
};

export type SetItem = {
  readonly text: string;
  /** Left edge in the box, in pixels. */
  readonly x: number;
  readonly width: number;
  readonly rtl: boolean;
  readonly line: number;
};

export type SetParagraph = {
  readonly width: number;
  readonly height: number;
  /** The first line's baseline, from the top of the box. */
  readonly baseline: number;
  readonly lineCount: number;
  /** Every run as placed, spaces included. */
  readonly items: readonly SetItem[];
  /** Glyphs no font in the stack could draw. */
  readonly missingGlyphs: number;
  readonly svg: string;
};

type Run = {
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly face: LoadedFace;
  readonly level: number;
  readonly color: string;
  readonly breakable: boolean;
  /** A line may break before this run with no space: Chinese or Japanese. */
  readonly breakBefore: LineBreak | null;
  glyphs: ShapedGlyph[];
  width: number;
};

const BREAKABLE_SPACE = /^[ \t\n]$/;
const TAKES_PREVIOUS_FONT = /^[\p{M}\p{Zs}‌‍︀-️]$/u;

/**
 * Curly quotes, which the Latin faces draw too, but which beside Chinese or Japanese take the
 * Chinese or Japanese font, full-width as those languages set them: `“生日快乐”`.
 */
const QUOTE = /^[‘’“”]$/u;
const HAN_OR_KANA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** Whether the character nearest `offset` on either side, spaces aside, is Chinese or Japanese. */
function besideHan(text: string, offset: number, length: number): boolean {
  const before = text.slice(0, offset).trimEnd();
  const after = text.slice(offset + length).trimStart();
  const previous = [...before].at(-1);
  const next = [...after][0];
  return (previous !== undefined && HAN_OR_KANA.test(previous)) || (next !== undefined && HAN_OR_KANA.test(next));
}
const ARABIC = /\p{Script=Arabic}/u;

const round = (value: number) => Math.round(value * 100) / 100;

/** A stack's entry once loaded: a face, or a font in slices whose slices load as needed. */
type StackFont = { readonly face: LoadedFace } | { readonly family: HanFamily; readonly weight: HanWeight };

/**
 * A stack loaded for a paragraph: its files, and its Chinese and Japanese in the forms asked
 * for, then in the other, since each cut lacks letters the other has (the Japanese no 记, the
 * Chinese no 𠮷 of 𠮷田), and a name in one may sit on a certificate in the other.
 */
async function loadStack(entries: readonly StackEntry[], forms: HanForms): Promise<StackFont[]> {
  const other: HanForms = forms === "ja" ? "zh" : "ja";
  const fonts = await Promise.all(
    entries.map(async (entry): Promise<StackFont[]> =>
      typeof entry === "string"
        ? [{ face: await loadFace(entry) }]
        : [
            { family: hanFamily(entry.han, forms), weight: entry.weight },
            { family: hanFamily(entry.han, other), weight: entry.weight },
          ],
    ),
  );
  return fonts.flat();
}

/** The first face in the stack that draws `codePoint`, loading the slice that holds it. */
async function faceFor(stack: readonly StackFont[], codePoint: number): Promise<LoadedFace | null> {
  for (const font of stack) {
    if ("face" in font) {
      if (font.face.covers(codePoint)) return font.face;
      continue;
    }
    const file = sliceFile(font.family, font.weight, codePoint);
    if (file === null) continue;
    const face = await loadFace(file);
    if (face.covers(codePoint)) return face;
  }
  return null;
}

/** A word wider than the line, cut where a line may break between two characters. */
function cutToWidth(word: readonly Run[], maxWidth: number): Run[][] {
  const pieces: Run[][] = [];
  let piece: Run[] = [];
  let width = 0;
  for (const run of word) {
    if (piece.length > 0 && run.breakBefore !== null && width + run.width > maxWidth) {
      pieces.push(piece);
      piece = [];
      width = 0;
    }
    piece.push(run);
    width += run.width;
  }
  if (piece.length > 0) pieces.push(piece);
  return pieces;
}

export async function setParagraph(spec: ParagraphSpec): Promise<SetParagraph> {
  const { size, direction, maxWidth } = spec;
  const lineStep = size * (spec.lineHeight ?? 1.35);
  const trackingPx = (spec.tracking ?? 0) * size;
  const text = spec.spans.map((span) => span.text).join("");
  const levels = bidi.getEmbeddingLevels(text, direction);
  const forms = spec.han ?? "zh";
  const breaks = lineBreaks(text, forms);

  const stacks: Record<Weight, StackFont[]> = {
    regular: await loadStack(TYPEFACE_FILES[spec.typeface].regular, forms),
    bold: await loadStack(TYPEFACE_FILES[spec.typeface].bold, forms),
  };
  /** Each stack's Chinese and Japanese alone, for a quote beside them. */
  const hanStacks: Record<Weight, StackFont[]> = {
    regular: stacks.regular.filter((font) => !("face" in font)),
    bold: stacks.bold.filter((font) => !("face" in font)),
  };
  // The faces each stack has drawn with so far, a slice once it has loaded; the first is the
  // stack's own first file, which draws what nothing in the stack can.
  const members: Record<Weight, Set<LoadedFace>> = {
    regular: new Set(stacks.regular.flatMap((font) => ("face" in font ? [font.face] : []))),
    bold: new Set(stacks.bold.flatMap((font) => ("face" in font ? [font.face] : []))),
  };

  // Runs: split wherever the level, font, style or spacing changes.
  const runs: Run[] = [];
  let offset = 0;
  let previousFace: LoadedFace | null = null;
  for (const span of spec.spans) {
    const weight = span.weight ?? "regular";
    const stack = stacks[weight];
    const color = span.color ?? spec.color;
    for (const character of span.text) {
      const codePoint = character.codePointAt(0) ?? 0;
      const hanQuote = QUOTE.test(character) && besideHan(text, offset, character.length) ? await faceFor(hanStacks[weight], codePoint) : null;
      const face: LoadedFace =
        hanQuote ??
        (TAKES_PREVIOUS_FONT.test(character) && previousFace !== null && members[weight].has(previousFace) && previousFace.covers(codePoint)
          ? previousFace
          : ((await faceFor(stack, codePoint)) ?? [...members[weight]][0]));
      members[weight].add(face);
      const level = levels.levels[offset];
      const breakable = BREAKABLE_SPACE.test(character);
      const breakBefore = breaks.get(offset) ?? null;
      const last = runs.at(-1);
      if (
        last !== undefined &&
        breakBefore === null &&
        last.end === offset &&
        last.face === face &&
        last.level === level &&
        last.color === color &&
        last.breakable === breakable
      ) {
        runs[runs.length - 1] = { ...last, end: offset + character.length, text: last.text + character };
      } else {
        runs.push({ start: offset, end: offset + character.length, text: character, face, level, color, breakable, breakBefore, glyphs: [], width: 0 });
      }
      previousFace = face;
      offset += character.length;
    }
  }

  // A space between two fonts, no-break or not, takes the narrower one's, so a wide
  // monospace space never opens a gap on one side of a word and not the other.
  const spaceEm = async (face: LoadedFace) => ((await shape(face, " ", false))[0]?.xAdvance ?? 0) / face.upem;
  const isSpace = (run: Run) => /^\p{Zs}+$/u.test(run.text);
  for (let index = 0; index < runs.length; index += 1) {
    const run = runs[index];
    if (!isSpace(run)) continue;
    const before = runs.slice(0, index).findLast((other) => !isSpace(other))?.face;
    const after = runs.slice(index + 1).find((other) => !isSpace(other))?.face;
    const coversRun = (face: LoadedFace) => [...run.text].every((character) => face.covers(character.codePointAt(0) ?? 0));
    if (before !== undefined && after !== undefined && before !== after && coversRun(before) && coversRun(after)) {
      runs[index] = { ...run, face: (await spaceEm(before)) <= (await spaceEm(after)) ? before : after };
    }
  }

  let missingGlyphs = 0;
  for (const run of runs) {
    run.glyphs = await shape(run.face, run.text, run.level % 2 === 1);
    const tracked = ARABIC.test(run.text) ? 0 : trackingPx;
    const scale = size / run.face.upem;
    run.width = run.glyphs.reduce((sum, glyph) => sum + glyph.xAdvance * scale + tracked, 0);
    missingGlyphs += run.glyphs.filter((glyph) => glyph.glyph === 0).length;
  }

  // Lines: whole words, joined by the spaces between them, broken at spaces, and between
  // Chinese or Japanese words, which nothing spaces apart.
  const lines: Run[][] = [];
  let line: Run[] = [];
  let lineWidth = 0;
  let spaces: Run[] = [];
  const place = (word: readonly Run[]) => {
    const wordWidth = word.reduce((sum, run) => sum + run.width, 0);
    const spaceWidth = spaces.reduce((sum, run) => sum + run.width, 0);
    if (line.length > 0 && lineWidth + spaceWidth + wordWidth > maxWidth) {
      lines.push(line);
      line = [];
      lineWidth = 0;
      spaces = [];
    }
    line.push(...spaces, ...word);
    lineWidth += spaces.reduce((sum, run) => sum + run.width, 0) + wordWidth;
    spaces = [];
  };
  for (let index = 0; index < runs.length; ) {
    if (runs[index].breakable) {
      if (line.length > 0) spaces.push(runs[index]);
      index += 1;
      continue;
    }
    const word: Run[] = [];
    while (index < runs.length && !runs[index].breakable && (word.length === 0 || runs[index].breakBefore !== "word")) {
      word.push(runs[index++]);
    }
    const wordWidth = word.reduce((sum, run) => sum + run.width, 0);
    for (const piece of wordWidth > maxWidth ? cutToWidth(word, maxWidth) : [word]) place(piece);
  }
  if (line.length > 0) lines.push(line);

  const widthOf = (runsOnLine: Run[]) => runsOnLine.reduce((sum, run) => sum + run.width, 0);
  const boxWidth = spec.width === "fit" ? Math.ceil(Math.max(0, ...lines.map(widthOf))) : maxWidth;
  const usedFaces = new Set(runs.map((run) => run.face));
  const ascent = Math.max(...[...usedFaces].map((face) => (face.ascender * size) / face.upem), 0);
  const descent = Math.max(...[...usedFaces].map((face) => (-face.descender * size) / face.upem), 0);
  const height = Math.ceil(ascent + lineStep * Math.max(0, lines.length - 1) + descent);

  const items: SetItem[] = [];
  const fills = new Map<string, string[]>();
  lines.forEach((runsOnLine, lineIndex) => {
    const first = runsOnLine[0].start;
    const last = runsOnLine[runsOnLine.length - 1].end - 1;
    const visualRank = new Map<number, number>();
    bidi.getReorderedIndices(text, levels, first, last).forEach((logical, visual) => visualRank.set(logical, visual));
    const visual = [...runsOnLine].sort((a, b) => (visualRank.get(a.start) ?? 0) - (visualRank.get(b.start) ?? 0));

    const width = widthOf(runsOnLine);
    const align = spec.align ?? "start";
    const leftAligned = (align === "start" && direction === "ltr") || (align === "end" && direction === "rtl");
    let x = align === "center" ? (boxWidth - width) / 2 : leftAligned ? 0 : boxWidth - width;
    const baseline = ascent + lineStep * lineIndex;

    for (const run of visual) {
      items.push({ text: run.text, x, width: run.width, rtl: run.level % 2 === 1, line: lineIndex });
      const scale = size / run.face.upem;
      const tracked = ARABIC.test(run.text) ? 0 : trackingPx;
      const paths = fills.get(run.color) ?? [];
      let pen = x;
      for (const glyph of run.glyphs) {
        const outline = run.face.outline(glyph.glyph);
        if (outline !== "") {
          const gx = round(pen + glyph.xOffset * scale);
          const gy = round(baseline - glyph.yOffset * scale);
          paths.push(`<path transform="matrix(${round(scale * 1e4) / 1e4} 0 0 ${-round(scale * 1e4) / 1e4} ${gx} ${gy})" d="${outline}"/>`);
        }
        pen += glyph.xAdvance * scale + tracked;
      }
      fills.set(run.color, paths);
      x += run.width;
    }
  });

  const groups = [...fills].map(([color, paths]) => `<g fill="${color}">${paths.join("")}</g>`).join("");
  const svg = `<svg width="${boxWidth}" height="${height}" viewBox="0 0 ${boxWidth} ${height}" xmlns="http://www.w3.org/2000/svg">${groups}</svg>`;

  return { width: boxWidth, height, baseline: ascent, lineCount: lines.length, items, missingGlyphs, svg };
}
