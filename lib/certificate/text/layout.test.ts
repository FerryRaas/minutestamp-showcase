import { describe, expect, it } from "vitest";

import { setParagraph, type ParagraphSpec, type SetParagraph } from "@/lib/certificate/text/layout";

// The text setter: HarfBuzz shapes, the Unicode bidirectional
// algorithm orders, and lines wrap at spaces. Checked with the real certificate fonts.

const INK = "black";
const NBSP = "\u00A0";

function spec(overrides: Partial<ParagraphSpec> & Pick<ParagraphSpec, "spans">): ParagraphSpec {
  return { typeface: "serif", size: 40, direction: "ltr", color: INK, maxWidth: 4000, ...overrides };
}

/** The words of each line as they read on the page, left to right, spaces left out. */
function wordsByLine(set: SetParagraph): string[][] {
  return Array.from({ length: set.lineCount }, (_, line) =>
    set.items
      .filter((item) => item.line === line && item.text.trim() !== "")
      .sort((a, b) => a.x - b.x)
      .map((item) => item.text),
  );
}

describe("glyph coverage", () => {
  it("draws English, Latin Extended and Arabic without a missing glyph", async () => {
    const samples: ParagraphSpec[] = [
      spec({ spans: [{ text: "This entry records that minute 09:41 of 14 March 2027 was claimed, the day’s 582nd." }] }),
      spec({ spans: [{ text: "Łukasz Żółć, Zoë Brontë, Şeyma Güneş, Ngô Bảo Châu" }] }),
      spec({ typeface: "arabic-serif", direction: "rtl", spans: [{ text: "يُثبت هذا القيد تسجيل الدقيقة 09:41 من يوم 14 مارس 2027، وهي الدقيقة 582." }] }),
      spec({ spans: [{ text: "This entry records that " }, { text: "ليلى الحداد", weight: "bold" }, { text: " claimed minute 09:41." }] }),
      spec({ typeface: "sans", spans: [{ text: "REGISTRY NUMBER · رقم القيد" }] }),
      spec({ typeface: "mono", direction: "rtl", spans: [{ text: "#582 من 1440" }] }),
    ];
    for (const sample of samples) {
      const set = await setParagraph(sample);
      expect(set.missingGlyphs, sample.spans.map((span) => span.text).join("")).toBe(0);
    }
  });

  it("counts what no font in the stack can draw", async () => {
    const set = await setParagraph(spec({ spans: [{ text: "ภาษาไทย" }] }));
    expect(set.missingGlyphs).toBeGreaterThan(0);
  });
});

// Chinese and Japanese, from fonts in slices, in the forms the paragraph asks for, and
// broken into lines where nothing spaces the words apart.
describe("Chinese and Japanese", () => {
  const lineText = (set: SetParagraph) =>
    Array.from({ length: set.lineCount }, (_, line) =>
      set.items
        .filter((item) => item.line === line)
        .sort((a, b) => a.x - b.x)
        .map((item) => item.text)
        .join(""),
    );

  it("are drawn in every typeface without a missing glyph, a name in either beside the other's words", async () => {
    const samples: ParagraphSpec[] = [
      spec({ spans: [{ text: "本记录证明，" }, { text: "李娜", weight: "bold" }, { text: "登记了2027年3月14日的09:41这一分钟。" }] }),
      spec({ han: "ja", spans: [{ text: "この記録は、" }, { text: "山田はなこ", weight: "bold" }, { text: "が2027年3月14日の09:41を登録したことを証します。" }] }),
      spec({ han: "ja", spans: [{ text: "この記録は、" }, { text: "李娜", weight: "bold" }, { text: "が登録しました。" }] }),
      spec({ spans: [{ text: "This entry records that " }, { text: "𠮷田 花子", weight: "bold" }, { text: " claimed minute 09:41." }] }),
      spec({ typeface: "sans", spans: [{ text: "登记编号 · 登録番号 · REGISTRY NUMBER" }] }),
      spec({ typeface: "arabic-serif", direction: "rtl", spans: [{ text: "يُثبت هذا القيد تسجيل الدقيقة باسم " }, { text: "山田太郎", weight: "bold" }] }),
      spec({ typeface: "mono", spans: [{ text: "#582 / 1440 分钟" }] }),
    ];
    for (const sample of samples) {
      const set = await setParagraph(sample);
      expect(set.missingGlyphs, sample.spans.map((span) => span.text).join("")).toBe(0);
    }
  });

  it("set a curly quote beside them in their font, full-width, and beside Latin in the Latin", async () => {
    const width = (set: SetParagraph, text: string) => set.items.find((item) => item.text === text)?.width ?? 0;
    const chinese = await setParagraph(spec({ size: 44, spans: [{ text: "“生日快乐”" }] }));
    expect(width(chinese, "“")).toBeCloseTo(44, 0);
    expect(width(chinese, "乐”")).toBeCloseTo(88, 0);
    const latin = await setParagraph(spec({ size: 44, spans: [{ text: "“Happy”" }] }));
    expect(width(latin, "“Happy”")).toBeLessThan(44 * 4);
    expect(latin.missingGlyphs + chinese.missingGlyphs).toBe(0);
  });

  it("draw a Han character in the Chinese or the Japanese form, as the paragraph asks", async () => {
    const chinese = await setParagraph(spec({ spans: [{ text: "直" }] }));
    const japanese = await setParagraph(spec({ han: "ja", spans: [{ text: "直" }] }));
    expect(chinese.missingGlyphs + japanese.missingGlyphs).toBe(0);
    expect(japanese.svg).not.toBe(chinese.svg);
  });

  it("break between words when a line is full, never inside one that fits", async () => {
    const one = await setParagraph(spec({ width: "fit", spans: [{ text: "登" }] }));
    // Room for five characters: 登记 这 一 fill four, and 分钟 goes whole to the next line.
    const set = await setParagraph(spec({ maxWidth: one.width * 5.5, spans: [{ text: "登记这一分钟" }] }));
    expect(lineText(set)).toEqual(["登记这一", "分钟"]);
  });

  it("cut a word wider than the line between its characters, each line within the width", async () => {
    const one = await setParagraph(spec({ width: "fit", spans: [{ text: "国" }] }));
    const maxWidth = one.width * 3.5;
    const text = "中华人民共和国";
    const set = await setParagraph(spec({ maxWidth, spans: [{ text }] }));
    expect(set.lineCount).toBeGreaterThan(1);
    expect(lineText(set).join("")).toBe(text);
    for (const item of set.items) expect(item.x + item.width).toBeLessThanOrEqual(maxWidth + 0.5);
  });

  it("never open a line on a closing mark, nor close one on an opening mark", async () => {
    const one = await setParagraph(spec({ han: "ja", width: "fit", spans: [{ text: "あ" }] }));
    const text = "「こんにちは」と、母は言った。「ありがとう」と私は答えた。";
    for (const characters of [4.5, 6.5, 8.5, 10.5]) {
      const set = await setParagraph(spec({ han: "ja", maxWidth: one.width * characters, spans: [{ text }] }));
      const lines = lineText(set);
      expect(lines.join("")).toBe(text);
      for (const line of lines.slice(1)) expect("」、。").not.toContain(line[0]);
      for (const line of lines.slice(0, -1)) expect(line.at(-1)).not.toBe("「");
    }
  });

  it("leave Latin as it was: a line still breaks only at its spaces", async () => {
    const set = await setParagraph(spec({ maxWidth: 420, spans: [{ text: "This entry records that minute 09:41 was claimed." }] }));
    for (const line of wordsByLine(set)) for (const word of line) expect(word).toMatch(/^[^\s]+$/);
    expect(wordsByLine(set).flat().join(" ")).toBe("This entry records that minute 09:41 was claimed.");
  });
});

describe("Arabic shaping", () => {
  it("joins letters, so a word is narrower than its letters set one by one", async () => {
    const setArabic = (text: string) => setParagraph(spec({ typeface: "arabic-serif", direction: "rtl", width: "fit", spans: [{ text }] }));
    const word = await setArabic("ليلى");
    const letters = await Promise.all(["ل", "ي", "ل", "ى"].map(setArabic));
    expect(word.width).toBeLessThan(letters.reduce((sum, letter) => sum + letter.width, 0) * 0.8);
  });
});

describe("reading order", () => {
  it("lays an Arabic paragraph from right to left", async () => {
    const set = await setParagraph(spec({ typeface: "arabic-serif", direction: "rtl", spans: [{ text: "ليلى الحداد" }] }));
    expect(wordsByLine(set)).toEqual([["الحداد", "ليلى"]]);
  });

  it("keeps numbers left to right inside Arabic, and puts the comma after them in reading order", async () => {
    const set = await setParagraph(
      spec({ typeface: "arabic-serif", direction: "rtl", spans: [{ text: "سجّلت الدقيقة 09:41 من يوم 14 مارس 2027، وهي" }] }),
    );
    expect(wordsByLine(set)).toEqual([["وهي", "،", "2027", "مارس", "14", "يوم", "من", "09:41", "الدقيقة", "سجّلت"]]);
  });

  it("sets an Arabic name inside an English sentence right to left", async () => {
    const set = await setParagraph(
      spec({ spans: [{ text: "This entry records that " }, { text: "ليلى الحداد", weight: "bold" }, { text: " claimed minute 09:41." }] }),
    );
    expect(wordsByLine(set)).toEqual([["This", "entry", "records", "that", "الحداد", "ليلى", "claimed", "minute", "09:41."]]);
  });

  it("keeps a Latin name inside an Arabic sentence left to right", async () => {
    const set = await setParagraph(spec({ typeface: "arabic-serif", direction: "rtl", spans: [{ text: "باسم Laila Haddad، وهي" }] }));
    expect(wordsByLine(set)).toEqual([["وهي", "،", "Laila", "Haddad", "باسم"]]);
  });
});

describe("spaces", () => {
  it("between two fonts take the narrower font's width, on both sides of a word", async () => {
    const set = await setParagraph(spec({ typeface: "mono", direction: "rtl", spans: [{ text: "#582 من 1440" }] }));
    const spaces = set.items.filter((item) => item.text === " ");
    expect(spaces).toHaveLength(2);
    expect(spaces[0].width).toBeCloseTo(spaces[1].width, 5);
  });
});

describe("line wrapping", () => {
  const sentence = "This entry records that minute 09:41 of 14 March 2027 was claimed, the 582nd of that day’s 1440 minutes.";

  it("breaks at spaces and keeps every line inside the width", async () => {
    const set = await setParagraph(spec({ maxWidth: 700, spans: [{ text: sentence }] }));
    expect(set.lineCount).toBeGreaterThan(1);
    for (let line = 0; line < set.lineCount; line += 1) {
      const items = set.items.filter((item) => item.line === line);
      const left = Math.min(...items.map((item) => item.x));
      const right = Math.max(...items.map((item) => item.x + item.width));
      expect(right - left).toBeLessThanOrEqual(700);
    }
    expect(wordsByLine(set).flat().join(" ")).toBe(sentence);
  });

  it("never breaks at a no-break space", async () => {
    const text = `وهي الدقيقة 582 من يوم 14${NBSP}مارس${NBSP}2027 من دقائق ذلك اليوم`;
    for (const maxWidth of [300, 420, 560, 700]) {
      const set = await setParagraph(spec({ typeface: "arabic-serif", direction: "rtl", maxWidth, spans: [{ text }] }));
      const lineOf = (word: string) => set.items.find((item) => item.text.trim() === word)?.line;
      expect(lineOf("14"), `at ${maxWidth}`).toBe(lineOf("مارس"));
      expect(lineOf("مارس"), `at ${maxWidth}`).toBe(lineOf("2027"));
    }
  });

  it("stacks lines one line height apart", async () => {
    const set = await setParagraph(spec({ maxWidth: 700, lineHeight: 1.5, spans: [{ text: sentence }] }));
    expect(set.height).toBeGreaterThan(40 * 1.5 * (set.lineCount - 1));
  });
});

describe("alignment and output", () => {
  it("centres each line in the box", async () => {
    const set = await setParagraph(spec({ maxWidth: 1000, align: "center", spans: [{ text: "Stamped 14 September 2026" }] }));
    const left = Math.min(...set.items.map((item) => item.x));
    const right = Math.max(...set.items.map((item) => item.x + item.width));
    expect(Math.abs(left - (set.width - right))).toBeLessThan(1);
  });

  it("starts an Arabic line at the right edge", async () => {
    const set = await setParagraph(spec({ typeface: "arabic-serif", direction: "rtl", maxWidth: 1000, spans: [{ text: "رقم القيد" }] }));
    const right = Math.max(...set.items.map((item) => item.x + item.width));
    expect(right).toBeCloseTo(1000, 0);
  });

  it("fits the box to the widest line when asked", async () => {
    const set = await setParagraph(spec({ width: "fit", spans: [{ text: "MS-000342" }] }));
    expect(set.width).toBeLessThan(400);
    expect(set.svg).toMatch(new RegExp(`^<svg [^>]*width="${set.width}"`));
  });

  it("draws glyph outlines in each span's colour", async () => {
    const set = await setParagraph(spec({ spans: [{ text: "claimed by " }, { text: "Laila", color: "gold" }] }));
    expect(set.svg).toContain('fill="gold"');
    expect(set.svg).toContain(`fill="${INK}"`);
    expect(set.svg).toMatch(/<path /);
  });

  it("tracks Latin letters but never Arabic ones", async () => {
    const plain = await setParagraph(spec({ typeface: "sans", width: "fit", spans: [{ text: "MINUTESTAMP" }] }));
    const tracked = await setParagraph(spec({ typeface: "sans", width: "fit", tracking: 0.08, spans: [{ text: "MINUTESTAMP" }] }));
    expect(tracked.width - plain.width).toBeGreaterThanOrEqual(Math.floor(11 * 40 * 0.08));

    const arabic = await setParagraph(spec({ typeface: "arabic-sans", direction: "rtl", width: "fit", spans: [{ text: "رقم القيد" }] }));
    const arabicTracked = await setParagraph(spec({ typeface: "arabic-sans", direction: "rtl", width: "fit", tracking: 0.08, spans: [{ text: "رقم القيد" }] }));
    expect(arabicTracked.width - arabic.width).toBeLessThanOrEqual(Math.ceil(0.08 * 40));
  });
});
