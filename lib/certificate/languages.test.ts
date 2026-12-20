import { describe, expect, it } from "vitest";

import { CERTIFICATE_LANGUAGE_NAMES, CERTIFICATE_LANGUAGES, languagesInWords } from "@/lib/certificate/languages";

// The site names the certificate languages from the configured list, so a language
// that joins the list shows everywhere without a page being edited.
describe("the certificate languages", () => {
  it("each have a name in every language of the site, and in themselves", () => {
    for (const language of CERTIFICATE_LANGUAGES) {
      for (const name of Object.values(CERTIFICATE_LANGUAGE_NAMES[language].names)) expect(name, language).not.toBe("");
      expect(CERTIFICATE_LANGUAGE_NAMES[language].native, language).not.toBe("");
    }
    expect(CERTIFICATE_LANGUAGE_NAMES.ar).toEqual({
      names: { en: "Arabic", ar: "العربية", fr: "arabe", es: "árabe", zh: "阿拉伯语", ja: "アラビア語" },
      native: "العربية",
      direction: "rtl",
    });
  });

  it("are listed in words, however many there are", () => {
    expect(languagesInWords(["en"])).toBe("English");
    expect(languagesInWords(["en", "ar"])).toBe("English or Arabic");
    // French and Spanish join the list; M7.24, Chinese and Japanese.
    expect(languagesInWords()).toBe("English, Arabic, French, Spanish, Chinese or Japanese");
    // And as an Arabic page names them; M7.23, as a French or a Spanish page does.
    expect(languagesInWords(undefined, "ar")).toBe("الإنجليزية أو العربية أو الفرنسية أو الإسبانية أو الصينية أو اليابانية");
    expect(languagesInWords(undefined, "fr")).toBe("anglais, arabe, français, espagnol, chinois ou japonais");
    expect(languagesInWords(undefined, "es")).toBe("inglés, árabe, francés, español, chino o japonés");
    // As a Chinese or a Japanese page names them, with the enumeration comma.
    expect(languagesInWords(undefined, "zh")).toBe("英语、阿拉伯语、法语、西班牙语、中文或日语");
    expect(languagesInWords(undefined, "ja")).toBe("英語、アラビア語、フランス語、スペイン語、中国語、または日本語");
    expect(languagesInWords(["en", "zh", "ja"])).toBe("English, Chinese or Japanese");
  });
});
