import { describe, expect, it } from "vitest";

import { dateBandRows, minuteBandRows, priceRules, stepRows, workedExamples } from "@/lib/about/schedule";
import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { ABOUT } from "@/lib/i18n/copy/about";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";

// The published price schedule the pricing spec requires (implementation requirement
// 5), every figure from the pricing config, every example priced by the resolver itself.

describe("the published price schedule", () => {
  it("makes the promise in the words the pricing spec gives it", () => {
    expect(ABOUT.en.prices.promise).toBe("The price of a minute never falls.");
    expect(ABOUT.ar.prices.promise).toBe("سعر الدقيقة لا ينخفض أبدًا.");
  });

  it("publishes no minute table while every minute costs the same", () => {
    // Axis 2, removed. Four rows of one number would say less than
    // no table, and /about drops the whole section when this is empty.
    expect(minuteBandRows()).toEqual([]);
  });

  it("publishes it again the moment a band is priced apart in config", () => {
    const config: PricingConfig = {
      ...defaultPricingConfig,
      minutes: { ...defaultPricingConfig.minutes, signature_cents: 9500, signature_minutes: ["00:00", "12:00"] },
    };
    const rows = minuteBandRows(config);
    expect(rows.map(({ name, perDay, base }) => [name, perDay, base])).toEqual([
      ["Standard minute", 1438, "$6"],
      ["Hour mark", 0, "$6"],
      ["Pattern minute", 0, "$6"],
      ["Signature minute", 2, "$95"],
    ]);
    expect(rows.reduce((sum, row) => sum + row.perDay, 0)).toBe(1440);
    expect(rows[3].which).toBe("00:00 and 12:00");
  });

  it("lists the date's bands with their multipliers, in every year", () => {
    expect(dateBandRows()).toEqual([
      { band: "standard", name: "Standard date", which: "Every other date", multiplier: "×1" },
      {
        band: "notable",
        name: "Notable date",
        // Only the days that are an event in themselves.
        which: "The days of the solstices and equinoxes in UTC",
        multiplier: "×1.25",
      },
      {
        band: "marquee",
        name: "Marquee date",
        // Each day is held to its month by a no-break space.
        which: "1 January, 14 February, 4 July, 31 October, 25 December and 31 December".replace(/(\d) /g, "$1\u00a0"),
        multiplier: "×1.5",
      },
    ]);
  });

  it("walks the glide's steps with the floor each sets", () => {
    expect(stepRows().map(({ name, when, floor }) => [name, when, floor])).toEqual([
      ["Open", "More than 180 days away", "$6"],
      ["Approaching", "180 to 31 days away", "$8"],
      ["Imminent", "The final 30 days", "$10"],
      ["Archive", "Once the date has passed", "$12"],
    ]);
  });

  it("works the examples of the pricing spec through the resolver, and shows the calculation", () => {
    expect(workedExamples().map(({ minute, date, step, calculation, price }) => [minute, date, step, calculation, price])).toEqual([
      ["09:41", "A standard date, 306 days away", "Open", "$6 × 1", "$6"],
      ["14:20", "A standard date, 21 days away", "Imminent", "$10 × 1", "$10"],
      ["23:15", "31\u00a0December, 110 days away", "Approaching", "$8 × 1.5", "$12"],
      ["11:11", "14\u00a0February, 155 days away", "Approaching", "$8 × 1.5", "$12"],
      ["09:41", "3 June 1987", "Archive", "$12 × 1", "$12"],
      ["00:00", "31 December 1999", "Archive", "$12 × 1.5", "$18"],
    ]);
  });

  it("follows the config when it changes", () => {
    const config: PricingConfig = {
      ...defaultPricingConfig,
      // All four together: validation refuses a config where a higher band costs less.
      minutes: {
        ...defaultPricingConfig.minutes,
        standard_cents: 1200,
        hour_mark_cents: 1200,
        pattern_cents: 1200,
        signature_cents: 1200,
      },
      lock: { hold_minutes: 20 },
    };
    expect(workedExamples(config)[0].calculation).toBe("$12 × 1");
    expect(workedExamples(config)[0].price).toBe("$12");
    expect(priceRules(config).map((rule) => rule.text).join(" ")).toContain("20 minutes");
  });

  it("states when steps change, how long a price is held, and that a paid price is final", () => {
    const rules = priceRules();
    expect(rules.map((rule) => rule.title)).toEqual([
      "Steps change once a day, at 00:00 Anywhere on Earth.",
      "A price is held while you pay.",
      "A claim is priced once.",
    ]);
    expect(rules[1].text).toContain("15 minutes");
  });

  it("uses none of the words the product never uses, in either language", () => {
    for (const language of ["en", "ar"] as const) {
      const words = [
        ...minuteBandRows(defaultPricingConfig, language).flatMap((row) => [row.name, row.which]),
        ...dateBandRows(defaultPricingConfig, language).flatMap((row) => [row.name, row.which]),
        ...stepRows(defaultPricingConfig, language).flatMap((row) => [row.name, row.when]),
        ...workedExamples(defaultPricingConfig, language).flatMap((row) => [row.date, row.step]),
        ...priceRules(defaultPricingConfig, language).flatMap((rule) => [rule.title, rule.text]),
      ];
      expect(bannedWordsIn(language, words.join("\n")), language).toEqual([]);
    }
  });
});

// The same schedule on the Arabic page, every figure the same and held left to right.
describe("the published price schedule in Arabic", () => {
  const LRI = "\u2066";
  const PDI = "\u2069";
  const bare = (text: string) => text.replaceAll(LRI, "").replaceAll(PDI, "");

  it("names the dates and their multipliers as English does", () => {
    const english = dateBandRows();
    const arabic = dateBandRows(defaultPricingConfig, "ar");
    expect(arabic.map((row) => row.name)).toEqual(["يوم عادي", "يوم مميز", "يوم استثنائي"]);
    expect(arabic.map((row) => bare(row.multiplier))).toEqual(english.map((row) => row.multiplier));
    expect(arabic[1].which).toBe("أيام الانقلابين والاعتدالين بتوقيت UTC");
    expect(arabic[2].which).toContain("14\u00a0فبراير");
  });

  it("prices every worked example the same, and says how far away in Arabic", () => {
    const english = workedExamples();
    const arabic = workedExamples(defaultPricingConfig, "ar");
    expect(arabic.map((row) => bare(row.price))).toEqual(english.map((row) => row.price));
    expect(arabic[0].date).toBe("يوم عادي، بعد 306 أيام");
    expect(arabic[1].date).toBe("يوم عادي، بعد 21 يومًا");
    expect(arabic[4].date).toBe("3 يونيو 1987");
    expect(arabic.map((row) => bare(row.calculation))).toEqual(english.map((row) => row.calculation));
  });

  it("holds a price for fifteen minutes, in Arabic numbers of minutes", () => {
    expect(priceRules(defaultPricingConfig, "ar")[1].text).toContain("15 دقيقة");
    expect(stepRows(defaultPricingConfig, "ar").map((row) => row.name)).toEqual(["مفتوح", "يقترب", "وشيك", "الأرشيف"]);
  });
});
