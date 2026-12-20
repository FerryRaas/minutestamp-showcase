import { createHash } from "node:crypto";

import { CERTIFICATE_LANGUAGES, DEFAULT_CERTIFICATE_LANGUAGE, type CertificateLanguage } from "@/lib/certificate/languages";
import { themeFor } from "@/lib/certificate/themes";
import { defaultOccasionOn } from "@/lib/occasions/resolve";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import type { CalendarDate } from "@/lib/pricing/types";
import { parseClockParam } from "@/lib/registry/params";
import { publicName, type HeldEntry } from "@/lib/registry/source";
import type { MinuteView } from "@/lib/registry/types";

// What a certificate draws, its sizes, versions and URLs.
// Pure.

export type CertificateFormat = "portrait" | "og" | "instagram";

export const CERTIFICATE_SIZES: Record<CertificateFormat, { width: number; height: number }> = {
  portrait: { width: 1200, height: 1500 },
  og: { width: 1200, height: 630 },
  instagram: { width: 1080, height: 1350 },
};

/** Bump when the drawing changes, so every cached image URL moves to a new version. */
export const CERTIFICATE_LAYOUT_VERSION = 9;

export type CertificateModel = {
  readonly kind: "entry";
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly registryNumber: string;
  /** Only once moderation has approved it (invariant 9). */
  readonly displayName: string | null;
  /**
   * The line chosen for the minute, set under the name. On the public certificate only
   * where its registrant chose to show it and a person approved it; on theirs, always.
   * Absent is the same as null: a sample, a preview without one, a minute with no line.
   */
  readonly message?: string | null;
  /** When the entry was recorded, which the certificate states. */
  readonly stampedAt: string;
  readonly isFirstOnDate: boolean;
  /** The occasion chosen for the entry, or null for the classic certificate. */
  readonly occasion: string | null;
  readonly language: CertificateLanguage;
};

export type MinuteCardModel = {
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  /** The language it is drawn in; English unless an Arabic page asks. */
  readonly language?: CertificateLanguage;
};

/**
 * The public certificate of an active entry, the one its page and link previews show, in
 * its own language unless another is asked for. It carries a name only when moderation
 * approved it and its registrant chose to show it.
 */
export function certificateFor({ date, minuteIndex, claim }: HeldEntry, language?: CertificateLanguage): CertificateModel {
  return {
    kind: "entry",
    date,
    minuteIndex,
    registryNumber: claim.registryNumber,
    displayName: publicName(claim).name,
    message: publicName(claim).message,
    stampedAt: claim.stampedAt,
    isFirstOnDate: claim.isFirstOnDate,
    occasion: claim.occasion,
    language: language ?? claim.certificateLanguage,
  };
}

/**
 * The registrant's own certificate, the one the page
 * after paying and the private page show. It carries the name and the message as they typed
 * them, at once, whatever they chose for the entry page: it goes to them alone, at an address
 * only their pages hold, and is never shown in public, which is what invariant 9 guards. A
 * certificate is a file its registrant keeps, not a public page, and moderation protects what
 * is public. The name passed the blocklist when it was claimed, and a gift's card prints it
 * the same way.
 */
export function registrantCertificateFor(entry: HeldEntry): CertificateModel {
  return { ...certificateFor(entry), displayName: entry.claim.displayName, message: entry.claim.message };
}

/**
 * Whether the registrant's certificate is the public one, drawing nothing more: a name and a
 * message shown and approved. Then it needs no private address.
 */
export function registrantCertificateIsPublic(entry: HeldEntry): boolean {
  return certificateVersion(registrantCertificateFor(entry)) === certificateVersion(certificateFor(entry));
}

/** The same model, built by the entry page from what it already rendered. */
export function certificateFromEntryView(
  view: Extract<MinuteView, { status: "claimed" }>,
  language?: CertificateLanguage,
): CertificateModel {
  return {
    kind: "entry",
    date: view.date,
    minuteIndex: view.minute_index,
    registryNumber: view.entry.registry_number,
    displayName: view.entry.display_name,
    message: view.entry.message,
    stampedAt: view.entry.stamped_at,
    isFirstOnDate: view.entry.is_first_on_date,
    occasion: view.entry.occasion,
    language: language ?? view.entry.certificate_language,
  };
}

/** A short hash of everything drawn, so a certificate URL can be cached forever. */
export function certificateVersion(model: CertificateModel): string {
  const drawn = [
    CERTIFICATE_LAYOUT_VERSION,
    model.date,
    model.minuteIndex,
    model.registryNumber,
    model.displayName,
    model.message ?? null,
    model.stampedAt,
    model.isFirstOnDate,
    model.occasion,
    themeFor(model.occasion),
    model.language,
  ];
  return createHash("sha256").update(JSON.stringify(drawn)).digest("hex").slice(0, 10);
}

const FORMAT_SUFFIX: Record<CertificateFormat, string> = { portrait: "", og: ".og", instagram: ".instagram" };
const CERTIFICATE_FILE = new RegExp(
  `^([A-Z0-9]+(?:-[A-Z0-9]+)*)(?:\\.(${CERTIFICATE_LANGUAGES.join("|")}))?(?:\\.(og|instagram))?\\.png$`,
);
const MINUTE_CARD_FILE = new RegExp(`^(\\d{2})(\\d{2})(?:\\.(${CERTIFICATE_LANGUAGES.join("|")}))?\\.png$`);

/**
 * `/api/certificate/MS-000342.og.png?v=...`, the registry number path of the data model spec.
 * A language is named in the file only when it is not the entry's own: `MS-000342.en.png`.
 */
export function certificatePath(
  registryNumber: string,
  format: CertificateFormat,
  version: string,
  language?: CertificateLanguage,
): string {
  const languageSuffix = language === undefined ? "" : `.${language}`;
  return `/api/certificate/${registryNumber}${languageSuffix}${FORMAT_SUFFIX[format]}.png?v=${version}`;
}

export function parseCertificateFile(
  file: string,
): { registryNumber: string; format: CertificateFormat; language: CertificateLanguage | null } | null {
  const match = CERTIFICATE_FILE.exec(file);
  if (match === null) return null;
  const format: CertificateFormat = match[3] === "og" ? "og" : match[3] === "instagram" ? "instagram" : "portrait";
  const language = CERTIFICATE_LANGUAGES.find((candidate) => candidate === match[2]) ?? null;
  return { registryNumber: match[1], format, language };
}

/** The two a registrant downloads; the link preview is the public certificate's alone. */
export type RegistrantFormat = Exclude<CertificateFormat, "og">;

/**
 * `/api/private-certificate/<claim id>.<version>.png`, and `.instagram.png`:
 * the certificate that carries a withheld name, in the entry's language. Its key is the claim's
 * id, which only the registrant's pages hold, as a gift's card's is; never the registry number.
 */
export function privateCertificatePath(claimId: string, format: RegistrantFormat, version: string): string {
  return `/api/private-certificate/${claimId}.${version}${FORMAT_SUFFIX[format]}.png`;
}

const PRIVATE_CERTIFICATE_FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{10})(\.instagram)?\.png$/;

export function parsePrivateCertificateFile(file: string): { claimId: string; version: string; format: RegistrantFormat } | null {
  const match = PRIVATE_CERTIFICATE_FILE.exec(file);
  return match === null ? null : { claimId: match[1], version: match[2], format: match[3] === undefined ? "portrait" : "instagram" };
}

/**
 * Where the registrant's pages find their certificate: the public one while it is the same
 * drawing, and the private one when it carries a withheld name.
 */
export function registrantCertificatePaths(claimId: string, entry: HeldEntry): Readonly<Record<RegistrantFormat, string>> {
  const version = certificateVersion(registrantCertificateFor(entry));
  if (registrantCertificateIsPublic(entry)) {
    const { registryNumber } = entry.claim;
    return { portrait: certificatePath(registryNumber, "portrait", version), instagram: certificatePath(registryNumber, "instagram", version) };
  }
  return { portrait: privateCertificatePath(claimId, "portrait", version), instagram: privateCertificatePath(claimId, "instagram", version) };
}

/**
 * The occasion a minute with no entry previews under: its date's default from the
 * catalogue, named in the label whether or not its design is finished.
 */
export function minuteCardOccasion(date: CalendarDate): string | null {
  return defaultOccasionOn(date)?.id ?? null;
}

/**
 * A short hash of everything the card draws beyond its date and minute. An English card's
 * is as it was before M7.22 drew them in Arabic too, so no English card moved.
 */
export function minuteCardVersion({ date, language = DEFAULT_CERTIFICATE_LANGUAGE }: MinuteCardModel): string {
  const occasion = minuteCardOccasion(date);
  const drawn = [CERTIFICATE_LAYOUT_VERSION, occasion, themeFor(occasion), ...(language === DEFAULT_CERTIFICATE_LANGUAGE ? [] : [language])];
  return createHash("sha256").update(JSON.stringify(drawn)).digest("hex").slice(0, 10);
}

/** The link preview of a minute with no entry (settled); `0941.ar.png` in Arabic. */
export function minuteCardPath(date: CalendarDate, minuteIndex: number, language: CertificateLanguage = DEFAULT_CERTIFICATE_LANGUAGE): string {
  const file = minuteIndexToClock(minuteIndex).replace(":", "");
  const suffix = language === DEFAULT_CERTIFICATE_LANGUAGE ? "" : `.${language}`;
  return `/api/minute-card/${date}/${file}${suffix}.png?v=${minuteCardVersion({ date, minuteIndex, language })}`;
}

/** The minute and language a file of this address draws, or null for no such file. */
export function parseMinuteCardFile(file: string): { minuteIndex: number; language: CertificateLanguage } | null {
  const match = MINUTE_CARD_FILE.exec(file);
  if (match === null) return null;
  // English is the file with no language named; `0941.en.png` is not an address.
  const language = CERTIFICATE_LANGUAGES.find((known) => known === match[3]) ?? null;
  if (language === DEFAULT_CERTIFICATE_LANGUAGE) return null;
  const minuteIndex = parseClockParam(`${match[1]}:${match[2]}`);
  return minuteIndex === null ? null : { minuteIndex, language: language ?? DEFAULT_CERTIFICATE_LANGUAGE };
}
