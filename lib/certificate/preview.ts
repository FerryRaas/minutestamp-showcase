import type { CertificateLanguage } from "@/lib/certificate/languages";
import type { CertificateModel } from "@/lib/certificate/model";
import type { ClaimInput } from "@/lib/claims/input";

// The buyer's own certificate, before they pay. What it draws is
// the claim as the certificate will: the date, the minute, the occasion, the language and
// the name and the message. Two things are not known yet and the preview says so rather than invent them:
// the registry number, which the database allocates when the claim is taken, and the moment
// of the entry, which is the payment's. The drawing is the certificate's own; the mark
// across it is `composeCertificatePreview`'s. Pure.

/** Where the number goes, until there is one: the notation's own dot, in its place. */
export const PREVIEW_REGISTRY_NUMBER = "MS-······";

const PREVIEW_WORDS: Readonly<Record<CertificateLanguage, string>> = { en: "PREVIEW", ar: "معاينة", fr: "APERÇU", es: "VISTA PREVIA", zh: "仅供预览", ja: "プレビュー" };

/** The word across a preview, in the certificate's language. */
export function previewMarkWord(language: CertificateLanguage): string {
  return PREVIEW_WORDS[language];
}

/**
 * The claim as its certificate will draw it. The name is drawn whichever way the buyer chose:
 * their own certificate carries it either way, and only the entry page withholds it.
 */
export function previewModel(claim: ClaimInput, now: Date = new Date()): CertificateModel {
  return {
    kind: "entry",
    date: claim.date,
    minuteIndex: claim.minuteIndex,
    registryNumber: PREVIEW_REGISTRY_NUMBER,
    displayName: claim.displayName,
    message: claim.message,
    stampedAt: now.toISOString(),
    isFirstOnDate: false,
    occasion: claim.occasion,
    language: claim.certificateLanguage,
  };
}
