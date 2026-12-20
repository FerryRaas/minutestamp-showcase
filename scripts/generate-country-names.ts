// Generates lib/occasions/data/country-names.ts: the name of every country with a national
// day, dated or buyer-dated, in every language of the site, which holds every certificate
// language (French and Spanish, Chinese and Japanese), from CLDR
// through Intl.DisplayNames. The names are written into the repository rather than looked up
// at render time, so a newer ICU in a later Node cannot change what a certificate says.
//
// CLDR's names are built for menus. Where one reads wrong on a certificate, an override
// below replaces it, each listed in the occasions spec.
//
// Run: npx tsx scripts/generate-country-names.ts

import { writeFileSync } from "node:fs";

import { SITE_LANGUAGES, type SiteLanguage } from "@/lib/i18n/languages";
import { BUYER_DATED_OCCASIONS } from "@/lib/occasions/data/buyer-dated";
import { NATIONAL_DAYS } from "@/lib/occasions/data/national-days";

const OVERRIDES: Partial<Record<SiteLanguage, Record<string, string>>> = {
  en: {
    AG: "Antigua and Barbuda",
    BA: "Bosnia and Herzegovina",
    CD: "Democratic Republic of the Congo",
    CG: "Republic of the Congo",
    CV: "Cabo Verde",
    KN: "Saint Kitts and Nevis",
    LC: "Saint Lucia",
    MM: "Myanmar",
    PS: "Palestine",
    ST: "São Tomé and Príncipe",
    TT: "Trinidad and Tobago",
    VC: "Saint Vincent and the Grenadines",
    // ISO 3166-2 subdivisions, which Intl.DisplayNames does not name.
    "GB-ENG": "England",
    "GB-SCT": "Scotland",
    "GB-WLS": "Wales",
  },
  ar: {
    CD: "جمهورية الكونغو الديمقراطية",
    CG: "جمهورية الكونغو",
    MM: "ميانمار",
    PS: "فلسطين",
    TL: "تيمور الشرقية",
    "GB-ENG": "إنجلترا",
    "GB-SCT": "اسكتلندا",
    "GB-WLS": "ويلز",
  },
  // French and Spanish take the choices English and Arabic made, in each one's own
  // usage: the two Congos named in full, Myanmar and Palestine as English names them.
  fr: {
    CD: "République démocratique du Congo",
    CG: "République du Congo",
    MM: "Myanmar",
    PS: "Palestine",
    VA: "Cité du Vatican",
    "GB-ENG": "Angleterre",
    "GB-SCT": "Écosse",
    "GB-WLS": "Pays de Galles",
  },
  es: {
    CG: "República del Congo",
    CI: "Costa de Marfil",
    MM: "Myanmar",
    PS: "Palestina",
    TL: "Timor Oriental",
    "GB-ENG": "Inglaterra",
    "GB-SCT": "Escocia",
    "GB-WLS": "Gales",
  },
  // Chinese and Japanese likewise: the two Congos named in full, without CLDR's
  // capitals in brackets; Myanmar without Burma beside it; Palestine by its name.
  zh: {
    CD: "刚果民主共和国",
    CG: "刚果共和国",
    PS: "巴勒斯坦",
    "GB-ENG": "英格兰",
    "GB-SCT": "苏格兰",
    "GB-WLS": "威尔士",
  },
  ja: {
    CD: "コンゴ民主共和国",
    CG: "コンゴ共和国",
    MM: "ミャンマー",
    PS: "パレスチナ",
    "GB-ENG": "イングランド",
    "GB-SCT": "スコットランド",
    "GB-WLS": "ウェールズ",
  },
};

const countries = [
  ...NATIONAL_DAYS.map(({ country }) => country),
  ...BUYER_DATED_OCCASIONS.flatMap(({ country }) => (country === null ? [] : [country])),
];

const lines = countries.map((country) => {
  const names = SITE_LANGUAGES.map((language) => {
    const name = OVERRIDES[language]?.[country] ?? new Intl.DisplayNames([language], { type: "region" }).of(country);
    if (name === undefined || name === country) throw new Error(`no ${language} name for ${country}`);
    return `${language}: ${JSON.stringify(name)}`;
  });
  return `  ${JSON.stringify(country)}: { ${names.join(", ")} },`;
});

const file = [
  "// GENERATED FILE. Do not edit by hand.",
  "// Regenerate with: npx tsx scripts/generate-country-names.ts",
  "",
  'import type { LocalizedName } from "@/lib/occasions/types";',
  "",
  "export const COUNTRY_NAMES: Readonly<Record<string, LocalizedName>> = {",
  ...lines,
  "};",
  "",
].join("\n");

writeFileSync(new URL("../lib/occasions/data/country-names.ts", import.meta.url), file);
console.log(`wrote ${lines.length} countries`);
