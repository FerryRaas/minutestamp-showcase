import { describe, expect, it } from "vitest";

import { bannedWordsIn } from "@/lib/certificate/banned-words";
import { certificateText } from "@/lib/certificate/copy";
import { giftCardFor, giftCardText } from "@/lib/certificate/gift-card";
import { previewMarkWord } from "@/lib/certificate/preview";
import { claimDisclosures, claimReview, whatYouReceive } from "@/lib/claims/copy";
import { parseClaimInput } from "@/lib/claims/input";
import { managePath, receipt } from "@/lib/claims/receipt";
import { commandsFor } from "@/lib/day/command";
import { refundLine } from "@/lib/legal/policy";
import { formatDollars, formatLongDate } from "@/lib/day/header";
import { glideSteps, lowestPrice, pricesFinePrint } from "@/lib/home/prices";
import { showcaseName } from "@/lib/home/showcase";
import { FRAME } from "@/lib/i18n/copy/frame";
import { DAY } from "@/lib/i18n/copy/day";
import { ENTRY } from "@/lib/i18n/copy/entry";
import { HOME } from "@/lib/i18n/copy/home";
import { LEGAL } from "@/lib/i18n/copy/legal";
import { dayAndMonth, monthYear } from "@/lib/i18n/dates";
import { isTranslated, languagesOf, linkPath, SHOWN_LANGUAGES } from "@/lib/i18n/paths";
import { nationalDayName } from "@/lib/occasions/national-day-names";
import { occasionById } from "@/lib/occasions/resolve";
import { priceReasonParts } from "@/lib/minute/copy";
import { claimableRange, price } from "@/lib/pricing/price";
import type { DatedOccasion } from "@/lib/occasions/types";

// The site in French and Spanish, written batch by batch and not yet shown to
// visitors. International French and the Spanish of Spain, as the owner chose.

describe("the site in French and Spanish", () => {
  it("answers at /fr and /es for every public page, and the owner's pages stay English", () => {
    for (const page of ["/", "/day/2027-03-14", "/minute/2027-03-14/09:41", "/claim/2027-03-14/09:41", "/about", "/terms", "/privacy", "/refunds", "/national-days/spain"]) {
      expect(isTranslated("fr", page), page).toBe(true);
      expect(isTranslated("es", page), page).toBe(true);
    }
    expect(linkPath("fr", "/")).toBe("/fr");
    expect(linkPath("es", "/privacy?entry=MS-000342#request")).toBe("/es/privacy?entry=MS-000342#request");
    expect(linkPath("fr", "/moderation/key")).toBe("/moderation/key");
  });

  // Batch 5: French and Spanish are shown to visitors, on every public page.
  it("is shown to visitors: the switch, the footer, the alternates and the map offer both", () => {
    // Chinese and Japanese beside them since M7.24's last batch.
    expect([...SHOWN_LANGUAGES]).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
    expect(languagesOf("/")).toEqual(["en", "ar", "fr", "es", "zh", "ja"]);
    expect(languagesOf("/numbers/key")).toEqual(["en"]);
  });

  it("has every word of every page in its own words", () => {
    expect(HOME.fr.hero.title).toBe("Enregistrez la minute où c'est arrivé.");
    expect(HOME.es.hero.title).toBe("Registra el minuto en que ocurrió.");
    expect(LEGAL.fr.terms.title).toBe("Les conditions, en termes simples");
    expect(LEGAL.es.translated).toContain("prevalece el texto en inglés");
    expect(DAY.fr.grid.title).toBe("Les 1440 minutes");
    expect(ENTRY.es.claim).toBe("Registrar este minuto");
    expect(FRAME.es.suggestion.text).toBe("Esta página está disponible en español.");
  });
});

describe("dates, in French and Spanish", () => {
  it("write the months small, the first of a French month `1er`, and join Spanish with `de`", () => {
    expect(formatLongDate("2027-03-14", "fr")).toBe("14 mars 2027");
    expect(formatLongDate("2027-03-01", "fr")).toBe("1er mars 2027");
    expect(formatLongDate("2027-03-14", "es")).toBe("14 de marzo de 2027");
    expect(dayAndMonth("02-14", "fr")).toBe("14 février");
    expect(dayAndMonth("02-14", "es")).toBe("14 de febrero");
    expect(monthYear("2027-02", "fr")).toBe("février 2027");
    expect(monthYear("2027-02", "es")).toBe("febrero de 2027");
  });
});

describe("prices, in French and Spanish", () => {
  it("are written as in every language, `$6`, the owner's choice", () => {
    expect(formatDollars(600)).toBe("$6");
    expect(lowestPrice()).toBe("$6");
    expect(glideSteps(undefined, "fr").map((step) => step.amount)).toEqual(["$6", "$8", "$10", "$12"]);
  });

  it("publish the same steps, and the fine print in each language's own sentence", () => {
    expect(glideSteps(undefined, "fr").map((step) => step.when)).toEqual([
      "Plus de 180 jours avant",
      "De 180 à 31 jours avant",
      "Les 30 jours restants",
      "Une fois la date passée",
    ]);
    expect(glideSteps(undefined, "es").map((step) => step.name)).toEqual(["Abierto", "Próximo", "Inminente", "Archivo"]);
    expect(pricesFinePrint(undefined, "fr")).toContain("(×1,25 et ×1,5, comme un équinoxe ou le 14 février) coûtent plus cher.");
    expect(pricesFinePrint(undefined, "es")).toContain("(×1,25 y ×1,5, como un equinoccio o el 14 de febrero) cuestan más.");
  });

  it("give a minute's reason in each language", () => {
    const quote = price("2027-02-14", 660, "2027-02-10");
    expect(priceReasonParts(quote, "fr").reason).toMatch(/^Date d'exception ×1,5, /);
    expect(priceReasonParts(quote, "es").reason).toMatch(/^Fecha excepcional ×1,5, /);
  });
});

describe("the command bar, in French and Spanish", () => {
  const range = claimableRange("2026-09-16");
  const context = (language: "fr" | "es") => ({ shownDate: "2027-12-25", today: "2026-09-16", range, language });

  it("reads a date written in either, accents or not", () => {
    expect(commandsFor("14 mars 2027", context("fr"))[0]).toMatchObject({ kind: "day", date: "2027-03-14", label: "14 mars 2027" });
    expect(commandsFor("1er mars 2027", context("fr"))[0]).toMatchObject({ date: "2027-03-01", label: "1er mars 2027" });
    expect(commandsFor("14 fevrier 2027", context("fr"))[0]).toMatchObject({ date: "2027-02-14" });
    expect(commandsFor("14 de marzo de 2027", context("es"))[0]).toMatchObject({ date: "2027-03-14", label: "14 de marzo de 2027" });
  });

  it("finds an occasion by its French or Spanish name, with or without accents", () => {
    expect(commandsFor("Noël", context("fr"))[0]).toMatchObject({ occasionId: "christmas", label: "Noël" });
    expect(commandsFor("noel", context("fr"))[0]).toMatchObject({ occasionId: "christmas" });
    expect(commandsFor("navidad", context("es"))[0]).toMatchObject({ occasionId: "christmas", label: "Navidad" });
  });
});

describe("occasions and countries, in French and Spanish", () => {
  it("are named in each, a national day by what it is and its country", () => {
    expect(occasionById("wedding")?.names).toMatchObject({ fr: "Un mariage", es: "Una boda" });
    expect(showcaseName({ theme: "national-sa-saudi-national-day" }, "fr")).toBe("Fête nationale · Arabie saoudite");
    expect(showcaseName({ theme: "national-sa-saudi-national-day" }, "es")).toBe("Día nacional · Arabia Saudí");
  });

  // Batch 4: each national day named in French and Spanish on the site.
  it("name each national day in each on the site, the certificate keeping what it is", () => {
    const day = occasionById("national-sa-saudi-national-day") as DatedOccasion;
    expect(nationalDayName(day, "fr")).toBe("Fête nationale saoudienne");
    expect(nationalDayName(day, "es")).toBe("Día Nacional de Arabia Saudí");
    expect(day.names).toMatchObject({ fr: "Fête nationale", es: "Día nacional" });
  });
});

// Batch 3: the certificate, the claim, its payment and its receipt.
describe("the certificate, in French and Spanish", () => {
  const model = {
    kind: "entry" as const,
    date: "2027-03-01",
    minuteIndex: 581,
    registryNumber: "MS-000342",
    displayName: "Élodie",
    stampedAt: "2026-09-01T10:15:42.000Z",
    isFirstOnDate: true,
    occasion: "wedding",
  };
  const words = (text: ReturnType<typeof certificateText>) =>
    [text.label, text.date, text.ordinal, text.stamp, text.registryLabel, text.firstEntry ?? "", text.disclosure, ...text.body.map((span) => span.text)].join(" ");

  it("says what the entry records in each, the minute's place in its own form", () => {
    const french = certificateText({ ...model, language: "fr" });
    expect(french.label).toBe("MINUTESTAMP · UN MARIAGE");
    expect(french.date).toBe("1er MARS 2027");
    expect(french.ordinal).toBe("#582 sur 1440");
    expect(french.body.map((span) => span.text).join("")).toBe(
      "Cette inscription atteste que Élodie a enregistré la minute 09:41 du 1er mars 2027, la 582e des 1440 minutes de ce jour-là.",
    );
    const spanish = certificateText({ ...model, language: "es", displayName: null });
    expect(spanish.label).toBe("MINUTESTAMP · UNA BODA");
    expect(spanish.body[0]?.text).toBe(
      "Esta inscripción hace constar que el minuto 09:41 del 1 de marzo de 2027 fue registrado, el 582.º de los 1440 minutos de aquel día.",
    );
    expect(spanish.disclosure).toBe("Una inscripción simbólica. No confiere ningún derecho legal.");
    expect(bannedWordsIn("fr", words(french))).toEqual([]);
    expect(bannedWordsIn("es", words(spanish))).toEqual([]);
  });

  it("names a national day by what it is and its country, and marks a preview in its words", () => {
    const national = certificateText({ ...model, occasion: "national-sa-saudi-national-day", language: "fr" });
    expect(national.label).toBe("MINUTESTAMP · FÊTE NATIONALE · ARABIE SAOUDITE");
    expect(previewMarkWord("fr")).toBe("APERÇU");
    expect(previewMarkWord("es")).toBe("VISTA PREVIA");
  });
});

describe("a claim, in French and Spanish", () => {
  const today = "2026-09-27";
  const body = { date: "2027-03-14", minute_index: 581, display_name: "Lucía", message: "¡Bienvenida!", name_public: false, certificate_language: "es", site_language: "es" };

  it("carries the site's language and the certificate's, lets a line be written in its writer's, and is refused in the page's", () => {
    const parsed = parseClaimInput(body, today);
    expect(parsed).toMatchObject({ ok: true, claim: { siteLanguage: "es", certificateLanguage: "es", message: "¡Bienvenida!" } });
    expect(parseClaimInput({ ...body, message: "¿Te acuerdas?" }, today)).toMatchObject({ ok: true });
    expect(parseClaimInput({ ...body, display_name: "" }, today)).toMatchObject({ ok: false, field: "display_name", message: "Añade el nombre que se inscribirá." });
    expect(parseClaimInput({ ...body, site_language: "fr", display_name: "" }, today)).toMatchObject({ message: "Ajoutez le nom à inscrire." });
  });

  it("is reviewed with the disclosures and the refund rule in the page's language", () => {
    const parsed = parseClaimInput({ ...body, site_language: "fr", certificate_language: "fr", is_gift: true, gift_from: "Papa et Maman" }, today);
    if (!parsed.ok) throw new Error(parsed.message);
    const review = claimReview({ claim: parsed.claim, quote: price("2027-03-14", 581, today), occasionTitle: null, language: "fr" });
    expect(review).toMatchObject({ language: "français", gift: "De la part de Papa et Maman. Une carte l'accompagne, à imprimer ou à envoyer." });
    expect(refundLine("fr")).toBe("Remboursement intégral si nous refusons le nom, ou sur demande dans les 48 heures suivant le paiement.");
    expect(refundLine("es")).toBe("Reembolso íntegro si rechazamos el nombre, o a petición dentro de las 48 horas siguientes al pago.");
    for (const language of ["fr", "es"] as const) {
      const text = [...claimDisclosures(language), ...whatYouReceive({ isGift: true, language })].join("\n");
      expect(bannedWordsIn(language, text), language).toEqual([]);
    }
  });

  it("draws the gift card in each", () => {
    const gift = { claimId: "0b6f9e0a-3c1d-4f7e-9a51-2d8c4b7e6f10", registryNumber: "MS-000342", date: "2027-03-14", minuteIndex: 581 };
    const claim = { ...gift, displayName: "Lucía", message: "¡Bienvenida!", occasion: "birth", isGift: true, giftFrom: "Papá y mamá" };
    const site = new URL("https://minutestamp.com");
    expect(giftCardText(giftCardFor({ ...claim, certificateLanguage: "es" }, site))).toMatchObject({
      label: "MINUTESTAMP · UN NACIMIENTO",
      heading: "Un minuto, para ti",
      message: "«¡Bienvenida!»",
      from: "De Papá y mamá",
      registry: "Inscripción MS-000342",
    });
    expect(giftCardText(giftCardFor({ ...claim, certificateLanguage: "fr" }, site))).toMatchObject({
      heading: "Une minute, pour toi",
      message: "« ¡Bienvenida! »",
      from: "De la part de Papá y mamá",
    });
  });
});

describe("a receipt, in French and Spanish", () => {
  const site = new URL("https://minutestamp.example");
  const entry = {
    registryNumber: "MS-000342",
    date: "2027-03-14",
    minuteIndex: 581,
    displayName: "Élodie",
    namePublic: true,
    priceCents: 1100,
    currency: "USD",
    manageToken: "7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6",
    stampedAt: "2026-09-20T10:15:42.000Z",
    isGift: false,
  };

  it("says what was entered in the language claimed in, and links to its pages", () => {
    const french = receipt({ ...entry, siteLanguage: "fr" }, site);
    expect(french.direction).toBe("ltr");
    expect(french.subject).toBe("Inscription MS-000342 : 2027-03-14 · 09:41 · #582");
    expect(french.text).toContain("La minute 09:41 du 14 mars 2027 est inscrite au registre.");
    expect(french.text).toContain("Payé : $11 USD");
    expect(french.text).toContain("https://minutestamp.example/fr/minute/2027-03-14/09:41");
    expect(managePath(entry.manageToken, "es")).toBe(`/es/manage/${entry.manageToken}`);
    const spanish = receipt({ ...entry, siteLanguage: "es" }, site);
    expect(spanish.text).toContain("Inscrito: el 20 de septiembre de 2026 a las 10:15 UTC");
    expect(bannedWordsIn("fr", french.text)).toEqual([]);
    expect(bannedWordsIn("es", spanish.text)).toEqual([]);
  });
});
