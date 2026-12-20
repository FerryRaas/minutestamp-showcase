import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { certificateText } from "@/lib/certificate/copy";
import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import type { CertificateModel } from "@/lib/certificate/model";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";

// Invariant 7: the certificate registers and records; it never conveys property. Every
// certificate language carries its own list of banned words.

describe("finding banned words", () => {
  it("catches the English words in any case and their common forms", () => {
    expect(bannedWordsIn("en", "You own this minute")).toEqual(["own"]);
    expect(bannedWordsIn("en", "The Owner of the Title Deed")).toEqual(["owner", "title", "deed"]);
    expect(bannedWordsIn("en", "an investment, an asset, property, NFTs")).toEqual(["investment", "asset", "property", "nfts"]);
  });

  it("does not flag English words that merely contain them", () => {
    expect(bannedWordsIn("en", "Stamped at a known hour, entitled to nothing, in the Downtown")).toEqual([]);
  });

  it("catches the Arabic words with or without diacritics", () => {
    expect(bannedWordsIn("ar", "هذه مِلكية الدقيقة")).toEqual(["ملكية"]);
    expect(bannedWordsIn("ar", "صكّ تملّك")).toEqual(["صك", "تملك"]);
    expect(bannedWordsIn("ar", "أنت تملك وأنت مالك، وهو استثمار وأصل")).toEqual(["تملك", "مالك", "استثمار", "أصل"]);
  });

  it("does not flag Arabic words that merely look alike", () => {
    expect(bannedWordsIn("ar", "المملكة العربية السعودية")).toEqual([]);
  });

  // French and Spanish, each word in its forms and with its accents.
  it("catches the French words, accented or not", () => {
    expect(bannedWordsIn("fr", "Vous possédez cette minute, vous en êtes propriétaire")).toEqual(["possédez", "propriétaire"]);
    expect(bannedWordsIn("fr", "Votre propre nom, un titre, une propriété, un investissement, des actifs, des NFT")).toEqual([
      "propre",
      "titre",
      "propriété",
      "investissement",
      "actifs",
      "nft",
    ]);
  });

  it("catches the Spanish words, accented or not", () => {
    expect(bannedWordsIn("es", "Usted posee este minuto y es su dueño")).toEqual(["posee", "dueño"]);
    expect(bannedWordsIn("es", "Su propio nombre, un título, una escritura, la propiedad, una inversión, activos, NFTs")).toEqual([
      "propio",
      "título",
      "escritura",
      "propiedad",
      "inversión",
      "activos",
      "nfts",
    ]);
  });

  it("does not flag French or Spanish words that merely contain them", () => {
    expect(bannedWordsIn("fr", "Une inscription au registre, enregistrée, avec son certificat")).toEqual([]);
    expect(bannedWordsIn("es", "Una inscripción en el registro, registrada, con su certificado; es posible")).toEqual([]);
  });

  // Nothing spaces Chinese or Japanese words apart, so a term is found wherever it stands.
  it("catches the Chinese words, inside a sentence and in full-width letters", () => {
    expect(bannedWordsIn("zh", "您拥有这一分钟，是它的所有者")).toEqual(["拥有", "所有者"]);
    expect(bannedWordsIn("zh", "产权、房契、财产、资产、投资、理财、数字藏品、自己的名字、ＮＦＴ")).toEqual([
      "产权",
      "房契",
      "财产",
      "资产",
      "投资",
      "理财",
      "数字藏品",
      "自己的",
      "nft",
    ]);
  });

  it("catches the Japanese words, and 登記 where Chinese 登记 is ordinary", () => {
    expect(bannedWordsIn("ja", "この1分を所有する持ち主、オーナー")).toEqual(["所有", "持ち主", "オーナー"]);
    expect(bannedWordsIn("ja", "権利書、登記、証書、不動産、財産、資産、投資、アセット、自分の名前")).toEqual([
      "権利書",
      "登記",
      "証書",
      "不動産",
      "財産",
      "資産",
      "投資",
      "アセット",
      "自分の",
    ]);
  });

  it("does not flag the Chinese and Japanese words the registry uses", () => {
    expect(bannedWordsIn("zh", "登记这一分钟。本记录不赋予任何法律权利。所有日期都已开放。")).toEqual([]);
    expect(bannedWordsIn("ja", "この1分を登録する。法的な権利は一切生じません。登録証、登録簿、刻印。")).toEqual([]);
  });
});

describe("certificate copy (invariant 7)", () => {
  const base: CertificateModel = {
    kind: "entry",
    date: "2027-03-14",
    minuteIndex: 581,
    registryNumber: "MS-000342",
    displayName: "M. Okafor",
    stampedAt: "2026-09-01T10:15:42.000Z",
    isFirstOnDate: true,
    occasion: null,
    language: "en",
  };
  const occasions = [
    null,
    ...[...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated].map(
      (occasion) => occasion.id,
    ),
  ];

  it.each(CERTIFICATE_LANGUAGES)("never uses a banned word in %s, for any occasion, named or not", (language) => {
    const found = new Set<string>();
    for (const occasion of occasions) {
      for (const displayName of [null, "M. Okafor"]) {
        for (const isFirstOnDate of [true, false]) {
          const text = certificateText({ ...base, occasion, language, displayName, isFirstOnDate });
          const words = [
            text.label, text.date, text.time, text.ordinal, text.stamp, text.registryLabel, text.firstEntry ?? "",
            text.disclosure, ...text.body.filter((span) => !span.name).map((span) => span.text),
          ];
          for (const word of bannedWordsIn(language, words.join("\n"))) found.add(`${word} (${occasion ?? "classic"})`);
        }
      }
    }
    expect([...found]).toEqual([]);
  });
});
