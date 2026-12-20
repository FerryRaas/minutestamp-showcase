import { describe, expect, it } from "vitest";

import { readdirSync as listCopy } from "node:fs";

import { QUESTIONS } from "@/lib/about/questions";
import { stringsIn, type Copy, type CopyTree } from "@/lib/i18n/copy";
import { blockedReason } from "@/lib/moderation/blocklist";
import { MOMENTS, momentWords } from "@/lib/moments/moments";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { NATIONAL_DAY_NAMES } from "@/lib/occasions/national-day-names";

// The guard on the maintained list: every term added to it is read
// inside ordinary words from then on, and the collisions are not all obvious: `oxymoron`
// carries one. So the list is run against every English word
// the site itself says.
//
// A failure here is not a bug in the prose. It is a term that will refuse a real person.

describe("the maintained list against the site's own English", () => {
  it("refuses no word the site writes", async () => {
    const files = listCopy("lib/i18n/copy").filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    const texts: string[] = [];
    for (const file of files) {
      const exported = (await import(`@/lib/i18n/copy/${file.replace(/\.ts$/, "")}`)) as Record<string, unknown>;
      for (const value of Object.values(exported)) {
        if (typeof value !== "object" || value === null || !("en" in value)) continue;
        texts.push(...stringsIn((value as Copy<CopyTree>).en).map(({ text }) => text));
      }
    }
    texts.push(...QUESTIONS.en.flatMap(({ question, answer }) => [question, answer]));
    texts.push(...MOMENTS.flatMap((moment) => Object.values(momentWords(moment, "en")).filter((text): text is string => text !== null)));
    texts.push(...Object.values(COUNTRY_NAMES).map((names) => names.en));
    const occasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated];
    texts.push(...occasions.map((occasion) => occasion.names.en));

    const words = new Set(texts.join(" ").replace(/<\/?\w+>|\{\w+\}/g, " ").split(/[^\p{L}\p{N}']+/u).filter((word) => word.length >= 3));
    expect([...words].filter((word) => blockedReason(word) === "refused")).toEqual([]);
    expect(words.size).toBeGreaterThan(1000);
  });
});

// French and Spanish terms joined the list, so it is run against every French and
// Spanish word the site itself says: its copy, its questions and moments, and the names of
// every occasion, country and national day.
describe("the maintained list against the site's own French and Spanish", () => {
  it("refuses no word the site writes in either", async () => {
    const files = listCopy("lib/i18n/copy").filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    const texts: string[] = [];
    for (const file of files) {
      const exported = (await import(`@/lib/i18n/copy/${file.replace(/\.ts$/, "")}`)) as Record<string, unknown>;
      for (const value of Object.values(exported)) {
        if (typeof value !== "object" || value === null || !("fr" in value)) continue;
        const copy = value as Copy<CopyTree>;
        texts.push(...stringsIn(copy.fr).map(({ text }) => text), ...stringsIn(copy.es).map(({ text }) => text));
      }
    }
    for (const language of ["fr", "es"] as const) {
      texts.push(...QUESTIONS[language].flatMap(({ question, answer }) => [question, answer]));
      texts.push(...MOMENTS.flatMap((moment) => Object.values(momentWords(moment, language)).filter((text): text is string => text !== null)));
      texts.push(...Object.values(NATIONAL_DAY_NAMES[language]));
      texts.push(...Object.values(COUNTRY_NAMES).map((names) => names[language]));
    }
    const occasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated];
    texts.push(...occasions.flatMap((occasion) => [occasion.names.fr, occasion.names.es]));

    const words = new Set(texts.join(" ").replace(/<\/?\w+>|\{\w+\}/g, " ").split(/[^\p{L}\p{N}']+/u).filter((word) => word.length >= 3));
    expect([...words].filter((word) => blockedReason(word) === "refused")).toEqual([]);
    expect(words.size).toBeGreaterThan(2000);
  });

  it("refuses the French and Spanish terms, whatever their accents", () => {
    for (const name of ["Crétin", "IDIOTA", "un idiota aquí"]) expect(blockedReason(name), name).toBe("refused");
    for (const name of ["Monique", "Couillet", "Computadora"]) expect(blockedReason(name), name).toBeNull();
  });
});

// Chinese and Japanese terms joined the list, read wherever they stand in a name, so it
// is run against every Chinese and Japanese phrase the site writes, as each part is written
// in them: its copy, its questions and moments, and the names of every occasion and country.
describe("the maintained list against the site's own Chinese and Japanese", () => {
  it("refuses no phrase the site writes in either", async () => {
    const files = listCopy("lib/i18n/copy").filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    const texts: string[] = [];
    for (const file of files) {
      const exported = (await import(`@/lib/i18n/copy/${file.replace(/\.ts$/, "")}`)) as Record<string, unknown>;
      for (const value of Object.values(exported)) {
        if (typeof value !== "object" || value === null || !("zh" in value)) continue;
        const copy = value as Copy<CopyTree>;
        texts.push(...stringsIn(copy.zh).map(({ text }) => text), ...stringsIn(copy.ja).map(({ text }) => text));
      }
    }
    for (const language of ["zh", "ja"] as const) {
      texts.push(...QUESTIONS[language].flatMap(({ question, answer }) => [question, answer]));
      texts.push(...MOMENTS.flatMap((moment) => Object.values(momentWords(moment, language)).filter((text): text is string => text !== null)));
      texts.push(...Object.values(COUNTRY_NAMES).map((names) => names[language]));
    }
    const occasions = [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated];
    texts.push(...occasions.flatMap((occasion) => [occasion.names.zh, occasion.names.ja]));

    const phrases = new Set(texts.join(" ").replace(/<\/?\w+>|\{\w+\}/g, " ").split(/[^\p{L}\p{N}']+/u).filter((phrase) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(phrase)));
    expect([...phrases].filter((phrase) => blockedReason(phrase) === "refused")).toEqual([]);
    expect(phrases.size).toBeGreaterThan(500);
  });

  it("refuses the Chinese and Japanese terms inside a name, in either script and width", () => {
    for (const name of ["李笨蛋", "山田バカ", "ﾊﾞｶ太郎"]) expect(blockedReason(name), name).toBe("refused");
    for (const name of ["李娜", "山田はなこ", "バカンスの太郎", "ハカ", "鬼子母神"]) expect(blockedReason(name), name).toBeNull();
  });
});
