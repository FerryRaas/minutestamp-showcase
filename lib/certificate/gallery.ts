import { CERTIFICATE_LANGUAGES, type CertificateLanguage } from "@/lib/certificate/languages";
import type { CertificateFormat, CertificateModel, MinuteCardModel } from "@/lib/certificate/model";
import { CLASSIC_THEME, NATIONAL_PREFIX, themeIds } from "@/lib/certificate/themes";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";

// The development gallery: every theme, in every language and
// format, on sample entries that stretch the layout. Buyer-chosen themes cannot appear on
// fake claims before M3, so this is where designs are judged.

export const GALLERY_SAMPLES = ["named", "unnamed", "long", "occasion", "card"] as const;
export type GallerySample = (typeof GALLERY_SAMPLES)[number];

const FORMATS: readonly CertificateFormat[] = ["portrait", "instagram", "og"];

export type GalleryItem = {
  readonly theme: string;
  readonly language: CertificateLanguage;
  readonly format: CertificateFormat;
  readonly sample: GallerySample;
};

const NAMES: Readonly<Record<CertificateLanguage, { readonly named: string; readonly long: string }>> = {
  en: { named: "M. Okafor", long: "Maximilian Alexander von Hohenzollern-Sigmaringen und Veringen" },
  ar: { named: "عائلة الحداد", long: "عبد الرحمن بن عبد العزيز آل الحداد وأبناؤه وبناته" },
  fr: { named: "Élodie Marchand", long: "Marie-Hélène Françoise de La Rochefoucauld-Montmorency et ses enfants" },
  es: { named: "Lucía Fernández", long: "María de los Ángeles Fernández de Córdoba y Álvarez de Toledo" },
  zh: { named: "李娜", long: "欧阳明月与司马清风，以及他们的孩子欧阳小雨、司马小雪和欧阳慕容" },
  ja: { named: "山田はなこ", long: "𠮷田花子と山田太郎、そして子どもたちの陽菜と蓮と結衣と湊" },
};

/** The longest labels in each language, to see that they fit. */
const LONG_LABEL_OCCASION: Readonly<Record<CertificateLanguage, string>> = {
  en: "national-sk-day-of-the-establishment-of-the-slovak-republic",
  ar: "national-sa-saudi-national-day",
  fr: "international-womens-day",
  es: "international-workers-day",
  zh: "national-vc-independence-day",
  ja: "national-vc-independence-day",
};

/**
 * National days all draw one template, so the gallery shows a few: flags of two, three and
 * four colours, light and dark, and one of the United Kingdom's nations.
 */
const NATIONAL_SAMPLES = ["sa", "ca", "jp", "br", "za", "gb-eng"];

function nationalThemes(): string[] {
  return NATIONAL_SAMPLES.map((country) => {
    const occasion = defaultOccasionsConfig.dated.find(({ id }) => id.startsWith(`${NATIONAL_PREFIX}${country}-`));
    if (occasion === undefined) throw new Error(`the catalogue has no national day for ${country}`);
    return occasion.id;
  });
}

/** Every theme the gallery draws: the registered designs, and the national day samples. */
export function galleryThemes(): string[] {
  return [...themeIds(), ...nationalThemes()];
}

/**
 * The classic theme in every sample, to test the layout; each occasion's design in its
 * portrait and link preview in both languages, to judge the design.
 */
export function galleryItems(): GalleryItem[] {
  return galleryThemes().flatMap((theme) =>
    CERTIFICATE_LANGUAGES.flatMap((language): GalleryItem[] =>
      theme === CLASSIC_THEME
        ? [
            ...FORMATS.map((format) => ({ theme, language, format, sample: "named" as const })),
            { theme, language, format: "portrait", sample: "unnamed" },
            { theme, language, format: "portrait", sample: "long" },
            { theme, language, format: "og", sample: "long" },
            { theme, language, format: "portrait", sample: "occasion" },
            ...(language === "en" ? [{ theme, language, format: "og" as const, sample: "card" as const }] : []),
          ]
        : [
            { theme, language, format: "portrait", sample: "named" },
            { theme, language, format: "og", sample: "named" },
          ],
    ),
  );
}

export function galleryPath({ theme, language, format, sample }: GalleryItem): string {
  return `/api/dev/certificate?${new URLSearchParams({ theme, language, format, sample })}`;
}

export function parseGalleryItem(params: URLSearchParams): GalleryItem | null {
  const theme = params.get("theme");
  const language = CERTIFICATE_LANGUAGES.find((candidate) => candidate === params.get("language"));
  const format = FORMATS.find((candidate) => candidate === params.get("format"));
  const sample = GALLERY_SAMPLES.find((candidate) => candidate === params.get("sample"));
  if (theme === null || !galleryThemes().includes(theme) || language === undefined || format === undefined || sample === undefined) {
    return null;
  }
  return { theme, language, format, sample };
}

/** The sample an item draws: a certificate model, or a minute card. */
export function gallerySubject({ theme, language, sample }: GalleryItem): { kind: "certificate"; model: CertificateModel } | { kind: "card"; model: MinuteCardModel } {
  const ownOccasion = theme === CLASSIC_THEME ? null : theme;
  if (sample === "card") return { kind: "card", model: { date: "2027-03-14", minuteIndex: 581 } };
  return {
    kind: "certificate",
    model: {
      kind: "entry",
      date: "2027-03-14",
      minuteIndex: 581,
      registryNumber: "MS-000342",
      displayName: sample === "unnamed" ? null : sample === "long" ? NAMES[language].long : NAMES[language].named,
      stampedAt: "2026-09-01T10:15:42.000Z",
      isFirstOnDate: sample !== "unnamed",
      occasion: sample === "occasion" ? LONG_LABEL_OCCASION[language] : ownOccasion,
      language,
    },
  };
}
