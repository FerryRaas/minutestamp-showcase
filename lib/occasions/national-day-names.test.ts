import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { NATIONAL_DAY_NAMES, nationalDayName } from "@/lib/occasions/national-day-names";
import { countryPages } from "@/lib/occasions/pages";

// On the Arabic site each national day has a name of its own, and the Arabic
// certificate keeps "اليوم الوطني"; on the French and Spanish
// sites too, their certificates keeping "Fête nationale" and "Día nacional".

const LANGUAGES = ["ar", "fr", "es", "zh", "ja"] as const;

describe("the national days' names on the site in each language", () => {
  const days = countryPages().flatMap((page) => page.days);

  it("name every national day in the catalogue, and nothing the catalogue lacks", () => {
    const english = new Set(days.map((day) => day.names.en));
    for (const language of LANGUAGES) {
      const table = NATIONAL_DAY_NAMES[language];
      expect([...english].filter((name) => table[name] === undefined), language).toEqual([]);
      expect(Object.keys(table).filter((name) => !english.has(name)), language).toEqual([]);
    }
  });

  it("tell a country's days apart, where it marks more than one", () => {
    for (const page of countryPages()) {
      for (const language of LANGUAGES) {
        const names = page.days.map((day) => nationalDayName(day, language));
        expect(new Set(names).size, `${page.slug} ${language}`).toBe(names.length);
      }
    }
  });

  it("leave the English, and the certificate's Arabic, as they were", () => {
    const [saudi] = countryPages().filter((page) => page.slug === "saudi-arabia");
    expect(nationalDayName(saudi.days[0], "en")).toBe("Saudi National Day");
    expect(nationalDayName(saudi.days[0], "ar")).toBe("اليوم الوطني السعودي");
    expect(saudi.days[0].names.ar).toBe("اليوم الوطني");
    expect(nationalDayName(saudi.days[0], "fr")).toBe("Fête nationale saoudienne");
    expect(saudi.days[0].names.fr).toBe("Fête nationale");
  });

  it("use none of the banned words", () => {
    for (const language of LANGUAGES) expect(bannedWordsIn(language, Object.values(NATIONAL_DAY_NAMES[language]).join("\n")), language).toEqual([]);
  });
});
