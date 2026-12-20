import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { hanFamily, hanFormsOf, lineBreaks, sliceFile } from "@/lib/certificate/text/han";
import { loadFace } from "@/lib/certificate/text/harfbuzz";
import { woffToSfnt } from "@/lib/certificate/text/woff";

// Chinese and Japanese in the text setter. The fonts stay in their packages, in slices,
// each loaded only for the letters a drawing needs; a Han character takes the Chinese or the
// Japanese form the paragraph asks for; and a line may break between two characters where the
// rules allow, at the boundaries of words first.

const codePoint = (character: string) => character.codePointAt(0) ?? 0;

describe("the fonts in slices", () => {
  it("find the slice that holds a character, in each family and weight the certificate draws", () => {
    for (const [family, weights] of [
      [hanFamily("serif", "zh"), [400, 600]],
      [hanFamily("serif", "ja"), [400, 600]],
      [hanFamily("sans", "zh"), [500, 600]],
      [hanFamily("sans", "ja"), [500, 600]],
    ] as const) {
      for (const weight of weights) {
        for (const character of ["登", "記", "の", "ア", "。", "「"]) {
          const file = sliceFile(family, weight, codePoint(character));
          expect(file, `${family} ${weight} ${character}`).not.toBeNull();
          expect(existsSync(join(process.cwd(), file ?? ""))).toBe(true);
        }
      }
    }
  });

  it("hold nothing for a script they do not draw", () => {
    expect(sliceFile("noto-serif-sc", 400, codePoint("ก"))).toBeNull();
    expect(sliceFile("noto-sans-jp", 500, codePoint("ب"))).toBeNull();
  });

  // So a stack falls back from one cut to the other (lib/certificate/text/layout.ts).
  it("each lack letters the other has: the Japanese cut simplified Chinese, the Chinese cut some kanji", () => {
    expect(sliceFile("noto-serif-jp", 400, codePoint("记"))).toBeNull();
    expect(sliceFile("noto-serif-sc", 400, codePoint("记"))).not.toBeNull();
    expect(sliceFile("noto-serif-sc", 400, codePoint("𠮷"))).toBeNull();
    expect(sliceFile("noto-serif-jp", 400, codePoint("𠮷"))).not.toBeNull();
  });

  it("unwrap from WOFF into OpenType that HarfBuzz reads, and draw what the index promised", async () => {
    const file = sliceFile("noto-serif-jp", 400, codePoint("登")) ?? "";
    const sfnt = woffToSfnt(readFileSync(join(process.cwd(), file)));
    expect(["00010000", "4f54544f"]).toContain(Buffer.from(sfnt.subarray(0, 4)).toString("hex"));
    const face = await loadFace(file);
    expect(face.covers(codePoint("登"))).toBe(true);
  });
});

describe("the forms of a Han character", () => {
  it("are Japanese for a text with kana, whatever is preferred", () => {
    expect(hanFormsOf("やまだ はなこ")).toBe("ja");
    expect(hanFormsOf("山田ハナコ", "zh")).toBe("ja");
  });

  it("are the preferred ones for Han alone, Chinese unless said", () => {
    expect(hanFormsOf("山田太郎")).toBe("zh");
    expect(hanFormsOf("山田太郎", "ja")).toBe("ja");
    expect(hanFormsOf("李娜", "zh")).toBe("zh");
  });
});

/** The text in pieces at every break of the kind asked for, or of any kind. */
function piecesAt(text: string, breaks: ReadonlyMap<number, string>, kind?: string): string[] {
  const offsets = [0, ...[...breaks].filter(([, found]) => kind === undefined || found === kind).map(([offset]) => offset).sort((a, b) => a - b), text.length];
  return offsets.slice(1).map((end, index) => text.slice(offsets[index], end));
}

describe("where a line may break with no space", () => {
  it("is at the boundaries of words first, found by the dictionary", () => {
    const text = "登记这一分钟，送给我的母亲";
    expect(piecesAt(text, lineBreaks(text, "zh"), "word")).toEqual(["登记", "这", "一", "分钟，", "送给", "我的", "母亲"]);
  });

  it("keeps a particle with the word before it, unless a comma or a stop comes between", () => {
    const japanese = "その出来事が起きた1分を登録する。";
    expect(piecesAt(japanese, lineBreaks(japanese, "ja"), "word")).toEqual(["その", "出来事が", "起きた1分を", "登録する。"]);
    const chinese = "登记那件事发生的那一分钟。";
    expect(piecesAt(chinese, lineBreaks(chinese, "zh"), "word")).toEqual(["登记", "那件事", "发生的", "那一", "分钟。"]);
    const afterComma = "この記録は、その日の1分です。";
    expect(piecesAt(afterComma, lineBreaks(afterComma, "ja"), "word")).toEqual(["この", "記録は、", "その日の1分です。"]);
  });

  it("is between any two characters inside a word, where nothing forbids it", () => {
    const text = "分钟";
    expect(piecesAt(text, lineBreaks(text, "zh"))).toEqual(["分", "钟"]);
  });

  it("is never before a closing mark, a small kana or the long vowel, nor after an opening mark", () => {
    const text = "「ちょっと」と、コーヒーを。";
    const pieces = piecesAt(text, lineBreaks(text, "ja"));
    for (const piece of pieces.slice(1)) expect("」、。ょーっ").not.toContain(piece[0]);
    for (const piece of pieces.slice(0, -1)) expect(piece.at(-1)).not.toBe("「");
  });

  it("is nowhere in Latin or Arabic, nor between Chinese and a Latin word or a figure", () => {
    expect(lineBreaks("Minute 09:41 of 14 March 2027", "zh").size).toBe(0);
    expect(lineBreaks("ليلى الحداد", "zh").size).toBe(0);
    expect(piecesAt("送给Layla的2027年", lineBreaks("送给Layla的2027年", "zh"))).toEqual(["送", "给Layla的2027年"]);
  });
});
