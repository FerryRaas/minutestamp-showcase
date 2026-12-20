import { gallerySubject } from "@/lib/certificate/gallery";
import { CERTIFICATE_LANGUAGES, type CertificateLanguage } from "@/lib/certificate/languages";
import { certificateVersion, type CertificateModel } from "@/lib/certificate/model";
import { CLASSIC_THEME, isOccasionOffered } from "@/lib/certificate/themes";
import { nextOccurrence, occasionById } from "@/lib/occasions/resolve";
import type { CalendarDate } from "@/lib/pricing/types";

// Unnamed samples drawn by the site's own renderer, so what a visitor sees is what an entry
// receives: the home page's certificates and, each occasion's page.
// Any theme the site offers can be drawn, in every configured language, and a dated
// occasion's sample falls on its own day.

export type SampleFormat = "portrait" | "og";

export type SampleItem = {
  readonly theme: string;
  readonly language: CertificateLanguage;
};

/**
 * A sample of a dated occasion is dated its first day from here: Valentine's Day on
 * 14 February 2027, Leap Day on 29 February 2028. Fixed, so a sample stays the same drawing
 * from one day to the next; others keep the gallery's date.
 */
const SAMPLE_FROM: CalendarDate = "2027-01-01";

/** Whether a theme is one the site offers: the classic design, or an occasion with its own. */
export function isSampleTheme(theme: string): boolean {
  return theme === CLASSIC_THEME || (occasionById(theme) !== null && isOccasionOffered(theme));
}

/** The development gallery's unnamed sample, in this theme and language, on its occasion's day. */
export function sampleModel({ theme, language }: SampleItem): CertificateModel {
  const subject = gallerySubject({ theme, language, format: "portrait", sample: "unnamed" });
  if (subject.kind !== "certificate") throw new Error("an unnamed sample is a certificate");
  const occasion = occasionById(theme);
  const own = occasion?.kind === "dated" ? nextOccurrence(occasion, SAMPLE_FROM) : null;
  return own === null ? subject.model : { ...subject.model, date: own };
}

/** `/api/sample-certificate/wedding.en.og.3f9a1c2b7d.png`. */
export function sampleCertificatePath(item: SampleItem, format: SampleFormat): string {
  const suffix = format === "og" ? ".og" : "";
  return `/api/sample-certificate/${item.theme}.${item.language}${suffix}.${certificateVersion(sampleModel(item))}.png`;
}

/** The sample in every configured language, portrait: what a page's language switch shows. */
export function samplesInEveryLanguage(theme: string): Readonly<Record<CertificateLanguage, string>> {
  return Object.fromEntries(
    CERTIFICATE_LANGUAGES.map((language) => [language, sampleCertificatePath({ theme, language }, "portrait")]),
  ) as Record<CertificateLanguage, string>;
}

const SAMPLE_FILE = new RegExp(`^([a-z0-9]+(?:-[a-z0-9]+)*)\.(${CERTIFICATE_LANGUAGES.join("|")})(\.og)?\.([0-9a-f]{10})\.png$`);

export function parseSampleFile(file: string): { item: SampleItem; format: SampleFormat; version: string } | null {
  const match = SAMPLE_FILE.exec(file);
  if (match === null || !isSampleTheme(match[1])) return null;
  const language = CERTIFICATE_LANGUAGES.find((candidate) => candidate === match[2]);
  if (language === undefined) return null;
  return { item: { theme: match[1], language }, format: match[3] === undefined ? "portrait" : "og", version: match[4] };
}
