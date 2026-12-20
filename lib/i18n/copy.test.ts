import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { plainText } from "@/components/rich-text";
import { QUESTIONS } from "@/lib/about/questions";
import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { fill, plural, stringsIn, type Copy, type CopyTree } from "@/lib/i18n/copy";
import { SITE_LANGUAGES } from "@/lib/i18n/languages";
import { MOMENTS, momentWords } from "@/lib/moments/moments";

// Every word the site says, in every language it says it in, is held to that
// language's banned words (invariant 7), and every string in another language carries what
// its English one does: the same values to fill and the same pieces to link or bold. Since
// M7.23 French and Spanish too, and French to its typography; Chinese and
// Japanese, each part as it is written, and each to its punctuation.

const COPY_DIRECTORY = join(__dirname, "copy");

/** Every module under lib/i18n/copy, and every set of words it exports. */
async function allCopy(): Promise<{ name: string; copy: Copy<CopyTree> }[]> {
  const files = readdirSync(COPY_DIRECTORY).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
  const found: { name: string; copy: Copy<CopyTree> }[] = [];
  for (const file of files) {
    const exported = (await import(`./copy/${file.replace(/\.ts$/, "")}.ts`)) as Record<string, unknown>;
    for (const [name, value] of Object.entries(exported)) {
      if (typeof value === "object" && value !== null && "en" in value && "ar" in value) found.push({ name: `${file}:${name}`, copy: value as Copy<CopyTree> });
    }
  }
  return found;
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

/** A Chinese or a Japanese character, kana and Han, or their own punctuation. */
const HAN = "\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef";

/** `，` not `,`: an ASCII mark written against a Chinese or Japanese character. */
const ASCII_MARK_AGAINST_HAN = new RegExp(`[${HAN}][,.;:?!()]|[,;:?!(]\\s?[${HAN}]`, "u");

/** `1440分钟` for `1440 分钟`: a Latin letter or a figure set hard against Chinese. */
const UNSPACED_LATIN = /[\u3400-\u9fff][A-Za-z0-9$#×]|[A-Za-z0-9$%][\u3400-\u9fff]/u;

/** A date, a year or a decade as Chinese writes them, whose figures hold to their counters: `2027年3月14日`. */
const withoutDates = (text: string) => text.replace(/\d+年代|(?:\d+年)?(?:\d+月)?\d+日|\d+年(?:\d+月)?|\d+月/gu, "");

/** A value like each one the code fills in, so a figure it sets against a character counts as a written one. */
const SAMPLE_VALUES: Readonly<Record<string, string>> = {
  date: "2027年3月14日",
  start: "1950年1月1日",
  end: "2027年12月31日",
  price: "$8",
  time: "09:41",
  count: "9",
  countries: "9 个国家",
  days: "9 天",
  upper: "180",
  lower: "30 天",
  total: "1440",
  year: "2027",
  first: "1950",
  last: "2027",
  month: "2027年3月",
  number: "MS-000342",
  now: "$8",
  next: "$10",
  line: "现价 $8",
  when: "于2027年3月14日",
  left: "60",
  limit: "60",
  minutes: "15",
  hours: "48 小时",
  amount: "8",
  from: "爸爸妈妈",
};

/** Every string written in `language`, its markup set aside and its values filled, with its questions and moments. */
async function hanTexts(language: "zh" | "ja"): Promise<string[]> {
  const parts = await allCopy();
  return [
    ...parts.flatMap(({ copy }) => stringsIn(copy[language])).map(({ text }) => text),
    ...QUESTIONS[language].flatMap(({ question, answer }) => [question, answer]),
    ...MOMENTS.flatMap((moment) => Object.values(momentWords(moment, language)).filter((text): text is string => text !== null)),
  ].map((text) => plainText(text).replace(/\{(\w+)\}/g, (_, key: string) => SAMPLE_VALUES[key] ?? ""));
}
const pieces = (text: string) => [...text.matchAll(/<(\w+)>/g)].map((match) => match[1]).sort();

describe("the site's words", () => {
  it("are found: every copy module exports at least one set", async () => {
    const copy = await allCopy();
    expect(copy.map(({ name }) => name)).toEqual(expect.arrayContaining(["frame.ts:FRAME", "home.ts:HOME"]));
  });

  it("use none of the words the product never uses, in any language", async () => {
    for (const { name, copy } of await allCopy()) {
      for (const language of SITE_LANGUAGES) {
        for (const { path, text } of stringsIn(copy[language])) {
          // A `{placeholder}` names a value the code fills in, and is no word of the page's.
          const words = plainText(text).replace(/\{\w+\}/g, "");
          expect(bannedWordsIn(language, words), `${name} ${language}.${path}`).toEqual([]);
        }
      }
    }
  });

  it("say in every language everything English says: the same values, links and emphasis", async () => {
    for (const { name, copy } of await allCopy()) {
      for (const language of SITE_LANGUAGES.filter((other) => other !== "en")) {
        const translation = new Map(stringsIn(copy[language]).map(({ path, text }) => [path, text]));
        for (const { path, text } of stringsIn(copy.en)) {
          const translated = translation.get(path);
          // A count's forms differ by language, so only its placeholder is held to English.
          if (translated === undefined) continue;
          expect(pieces(translated), `${name} ${language}.${path}`).toEqual(pieces(text));
          const english = placeholders(text);
          expect(placeholders(translated).filter((key) => key !== "count"), `${name} ${language}.${path}`).toEqual(
            english.filter((key) => key !== "count"),
          );
        }
      }
    }
  });

  it("set French with its spaces: none but a no-break one before : ; ! ? or inside « »", async () => {
    const french = await allCopy();
    const texts = [...french.flatMap(({ copy }) => stringsIn(copy.fr)).map(({ text }) => text), ...QUESTIONS.fr.flatMap(({ question, answer }) => [question, answer])];
    for (const text of texts) {
      expect(text, text).not.toMatch(/ [:;!?»]|« /);
      expect(text, text).not.toMatch(/[^\s  \d(<>][;!?]/u);
    }
  });

  it("set Chinese and Japanese with their own punctuation, never an ASCII mark against a character", async () => {
    for (const language of ["zh", "ja"] as const) {
      for (const text of await hanTexts(language)) expect(text, text).not.toMatch(ASCII_MARK_AGAINST_HAN);
    }
  });

  it("space Chinese from a Latin word or a figure, but not a date's figures from their counters", async () => {
    for (const text of await hanTexts("zh")) expect(withoutDates(text), text).not.toMatch(UNSPACED_LATIN);
  });

  it("never space two Japanese characters apart", async () => {
    for (const text of await hanTexts("ja")) expect(text, text).not.toMatch(/[\u3040-\u30ff\u3400-\u9fff] [\u3040-\u30ff\u3400-\u9fff]/u);
  });

  it("ask a Spanish question with its opening mark", async () => {
    const spanish = await allCopy();
    const texts = [...spanish.flatMap(({ copy }) => stringsIn(copy.es)).map(({ text }) => text), ...QUESTIONS.es.map(({ question }) => question)];
    for (const text of texts) if (text.includes("?")) expect(text, text).toContain("¿");
  });

  it("leave nothing empty", async () => {
    for (const { name, copy } of await allCopy()) {
      for (const language of SITE_LANGUAGES) {
        for (const { path, text } of stringsIn(copy[language])) expect(text.trim(), `${name} ${language}.${path}`).not.toBe("");
      }
    }
  });
});

describe("the words kept beside their data", () => {
  it("in the moments and the questions, use none of the banned words", () => {
    for (const language of SITE_LANGUAGES) {
      const moments = MOMENTS.flatMap((moment) => {
        const words = momentWords(moment, language);
        return [words.title, words.line, words.clockNote ?? ""];
      });
      const questions = QUESTIONS[language].flatMap(({ question, answer }) => [question, answer]);
      expect(bannedWordsIn(language, [...moments, ...questions].join("\n")), language).toEqual([]);
    }
  });

  it("ask the same questions in each language, and give every moment its words in each", () => {
    for (const language of SITE_LANGUAGES) {
      expect(QUESTIONS[language], language).toHaveLength(QUESTIONS.en.length);
      for (const moment of MOMENTS) {
        const words = momentWords(moment, language);
        expect(words.title, `${moment.id} ${language}`).not.toBe("");
        // A calendar moment is the same minute on every clock, in every language.
        expect(words.clockNote === null, `${moment.id} ${language}`).toBe(moment.clockNote === null);
      }
    }
  });
});

describe("filling and counting", () => {
  it("fills values, and leaves a value it was not given as it was", () => {
    expect(fill("Enter a date between {start} and {end}.", { start: "1 January 1950", end: "31 December 2027" })).toBe(
      "Enter a date between 1 January 1950 and 31 December 2027.",
    );
    expect(fill("{known} {unknown}", { known: 1 })).toBe("1 {unknown}");
  });

  it("chooses each language's form of a count", () => {
    const days = { zero: "{count} يوم", one: "يوم واحد", two: "يومين", few: "{count} أيام", many: "{count} يومًا", other: "{count} يوم" };
    expect([1, 2, 3, 10, 11, 31, 100, 180].map((count) => plural("ar", count, days))).toEqual([
      "يوم واحد",
      "يومين",
      "3 أيام",
      "10 أيام",
      "11 يومًا",
      "31 يومًا",
      "100 يوم",
      "180 يومًا",
    ]);
    expect([1, 2, 180].map((count) => plural("en", count, { one: "{count} day", other: "{count} days" }))).toEqual(["1 day", "2 days", "180 days"]);
  });
});
