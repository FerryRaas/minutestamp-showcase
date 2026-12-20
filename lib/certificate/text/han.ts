import { readFileSync } from "node:fs";
import { join } from "node:path";

// Chinese and Japanese in the certificate's text setter. Three
// things the Latin and Arabic scripts never asked of it:
//
// 1. **Fonts in slices.** Noto Serif and Noto Sans in their Chinese (SC) and Japanese (JP)
//    cuts run to megabytes a weight, so they stay in their Fontsource packages, cut into a
//    hundred or so slices each, and a drawing loads only the slices that hold its letters.
//    Each package says which letters each slice holds (`unicode.json`).
// 2. **Two forms of one character.** A Han character is drawn one way in China and another
//    in Japan (直, 骨, 写). A paragraph says which it wants; a name with kana is Japanese.
// 3. **Lines without spaces.** Words are not spaced apart, so a line may break between two
//    characters: at the boundaries of words where it can, found by the server's own
//    dictionary (`Intl.Segmenter`), and between any two characters where a word is too wide
//    for the line. Never before a closing mark nor after an opening one (the kinsoku rules):
//    no line opens on `。` or `」`, none closes on `「`; and a particle stays with the word it
//    follows, so no line opens on Japanese `を` or Chinese `的` after a word.

export type HanForms = "zh" | "ja";

/** The sans or the serif, as the typeface asks. */
export type HanStyle = "serif" | "sans";

export type HanWeight = 400 | 500 | 600;

export type HanFamily = `noto-${HanStyle}-${"sc" | "jp"}`;

export function hanFamily(style: HanStyle, forms: HanForms): HanFamily {
  return `noto-${style}-${forms === "ja" ? "jp" : "sc"}`;
}

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** The forms a page in `language` draws in: Chinese's and Japanese's own, none for the rest. */
export function hanFormsOfLanguage(language: string): HanForms | undefined {
  return language === "zh" || language === "ja" ? language : undefined;
}

/** The forms a text is drawn in: Japanese if it carries kana, else the one preferred. */
export function hanFormsOf(text: string, preferred: HanForms = "zh"): HanForms {
  return KANA.test(text) ? "ja" : preferred;
}

type Slice = { readonly from: number; readonly to: number; readonly slice: string };

const indexes = new Map<HanFamily, readonly Slice[]>();

/** Every numbered slice's ranges, sorted; the Latin and Cyrillic slices stay the other fonts' job. */
function indexOf(family: HanFamily): readonly Slice[] {
  let index = indexes.get(family);
  if (index === undefined) {
    const ranges = JSON.parse(readFileSync(join(process.cwd(), "node_modules", "@fontsource", family, "unicode.json"), "utf8")) as Record<string, string>;
    const slices: Slice[] = [];
    for (const [name, list] of Object.entries(ranges)) {
      const numbered = /^\[(\d+)\]$/.exec(name);
      if (numbered === null) continue;
      for (const range of list.split(",")) {
        const [from, to = from] = range.trim().replace(/^U\+/i, "").split("-");
        slices.push({ from: Number.parseInt(from, 16), to: Number.parseInt(to, 16), slice: numbered[1] });
      }
    }
    index = slices.sort((a, b) => a.from - b.from);
    indexes.set(family, index);
  }
  return index;
}

/**
 * The file of `family` at `weight` that holds `codePoint`, relative to the working directory,
 * or null where none does.
 */
export function sliceFile(family: HanFamily, weight: HanWeight, codePoint: number): string | null {
  const index = indexOf(family);
  let low = 0;
  let high = index.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const range = index[middle];
    if (codePoint < range.from) high = middle - 1;
    else if (codePoint > range.to) low = middle + 1;
    else return `node_modules/@fontsource/${family}/files/${family}-${range.slice}-${weight}-normal.woff`;
  }
  return null;
}

/**
 * Letters and marks written without spaces between words: Han, kana, their punctuation and
 * the full-width forms. A line may break between two of them, and nowhere else but at spaces.
 */
const UNSPACED = /[⺀-⿿　-ヿ㇀-ㇿ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯\u{20000}-\u{3FFFF}]/u;

/** Never at the start of a line: closing marks, small kana, the long vowel and the repeat marks. */
const NO_LINE_START = new Set([..."、。，．：；？！）］｝〕〉》」』】〙〗〟’”｠»ーゝゞヽヾ々〻ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶㇰㇱㇲㇳㇴㇵㇶㇷㇸㇹㇺㇻㇼㇽㇾㇿ・…‥〜～!),.:;?]}"]);

/** Never at the end of a line: opening marks. */
const NO_LINE_END = new Set([..."（［｛〔〈《「『【〘〖〝‘“｟«([{"]);

export type LineBreak = "word" | "character";

/**
 * Words that lean on the one before them and never start a line of their own: Japanese
 * particles and endings, written in hiragana (`が`, `を`, `する`), and Chinese `的`, `了` and
 * their kind. A line may still break before one after a comma or a stop.
 */
const LEANS_BACK: Readonly<Record<HanForms, RegExp>> = {
  ja: /^\p{Script=Hiragana}/u,
  zh: /^[的了着过地得们吗呢吧啊么]/u,
};

const STOP = /[、。，．！？；：）」』】〕〉》]$/u;

/**
 * Where a line may break in `text` with no space, by UTF-16 offset of the character after the
 * break: `word` at the boundary of a word, `character` anywhere else it is allowed.
 */
export function lineBreaks(text: string, forms: HanForms): ReadonlyMap<number, LineBreak> {
  const breaks = new Map<number, LineBreak>();
  let offset = 0;
  let previous: string | null = null;
  for (const character of text) {
    if (previous !== null && UNSPACED.test(previous) && UNSPACED.test(character) && !NO_LINE_START.has(character) && !NO_LINE_END.has(previous)) {
      breaks.set(offset, "character");
    }
    previous = character;
    offset += character.length;
  }
  if (breaks.size === 0) return breaks;

  for (const { index, segment } of new Intl.Segmenter(forms, { granularity: "word" }).segment(text)) {
    if (!breaks.has(index)) continue;
    if (LEANS_BACK[forms].test(segment) && !STOP.test(text.slice(0, index))) continue;
    breaks.set(index, "word");
  }
  return breaks;
}
