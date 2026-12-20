import { eq, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { claims, payments } from "@/db/schema";
import { CERTIFICATE_LANGUAGES, DEFAULT_CERTIFICATE_LANGUAGE, type CertificateLanguage } from "@/lib/certificate/languages";
import { DEFAULT_SITE_LANGUAGE, isSiteLanguage, type SiteLanguage } from "@/lib/i18n/languages";
import type { CalendarDate } from "@/lib/pricing/types";
import type { HeldEntry } from "@/lib/registry/source";

// One claim, read by the pages that follow a payment: the checkout stand-in, which
// knows only the provider's reference, and the page a buyer lands on afterwards, which
// knows the claim's id. Neither is cached: both are about a claim in motion.

export type ClaimLookup = {
  readonly claimId: string;
  readonly registryNumber: string;
  readonly date: CalendarDate;
  readonly minuteIndex: number;
  readonly displayName: string;
  readonly message: string | null;
  readonly namePublic: boolean;
  /** The message is shown with the name. */
  readonly messagePublic: boolean;
  /** A short note is sent each year on the date. */
  readonly anniversary: boolean;
  readonly occasion: string | null;
  readonly certificateLanguage: CertificateLanguage;
  /** The site's language the claim was taken in, which its receipt speaks. */
  readonly siteLanguage: SiteLanguage;
  /** A gift, with a card for the person it is for, and who it is from. */
  readonly isGift: boolean;
  readonly giftFrom: string | null;
  readonly moderation: string;
  readonly isFirstOnDate: boolean;
  readonly status: string;
  readonly priceCents: number;
  readonly currency: string;
  /** Null until the payment lands; then the moment the entry was recorded. */
  readonly stampedAt: string | null;
  readonly manageToken: string;
  readonly providerRef: string | null;
  readonly paymentStatus: string | null;
  readonly buyerEmail: string | null;
};

async function findOne<T extends PgQueryResultHKT>(db: PgDatabase<T>, where: SQL): Promise<ClaimLookup | null> {
  const [row] = await db
    .select({
      claimId: claims.id,
      registryNumber: claims.registryNumber,
      date: claims.claimDate,
      minuteIndex: claims.minuteIndex,
      displayName: claims.displayName,
      message: claims.message,
      namePublic: claims.namePublic,
      messagePublic: claims.messagePublic,
      anniversary: claims.anniversaryOptIn,
      occasion: claims.occasion,
      certificateLanguage: claims.certificateLanguage,
      siteLanguage: claims.siteLanguage,
      isGift: claims.isGift,
      giftFrom: claims.giftFrom,
      moderation: claims.moderation,
      isFirstOnDate: claims.isFirstOnDate,
      status: claims.status,
      priceCents: claims.priceCents,
      currency: claims.currency,
      activatedAt: claims.activatedAt,
      manageToken: claims.manageToken,
      providerRef: payments.providerRef,
      paymentStatus: payments.status,
      buyerEmail: payments.buyerEmail,
    })
    .from(claims)
    .leftJoin(payments, eq(payments.id, claims.paymentId))
    .where(where)
    .limit(1);
  if (row === undefined) return null;

  const { activatedAt, certificateLanguage, siteLanguage, ...rest } = row;
  return {
    ...rest,
    certificateLanguage: CERTIFICATE_LANGUAGES.find((candidate) => candidate === certificateLanguage) ?? DEFAULT_CERTIFICATE_LANGUAGE,
    siteLanguage: isSiteLanguage(siteLanguage) ? siteLanguage : DEFAULT_SITE_LANGUAGE,
    stampedAt: activatedAt === null ? null : activatedAt.toISOString(),
  };
}

export async function claimById<T extends PgQueryResultHKT>(db: PgDatabase<T>, claimId: string): Promise<ClaimLookup | null> {
  return findOne(db, eq(claims.id, claimId));
}

export async function claimByProviderRef<T extends PgQueryResultHKT>(db: PgDatabase<T>, providerRef: string): Promise<ClaimLookup | null> {
  return findOne(db, eq(payments.providerRef, providerRef));
}

/** The registrant's own key, which only their receipt carries. */
export async function claimByManageToken<T extends PgQueryResultHKT>(db: PgDatabase<T>, token: string): Promise<ClaimLookup | null> {
  return findOne(db, eq(claims.manageToken, token));
}

/**
 * An active claim as the certificate reads an entry: where it sits, and what its certificate
 * draws. The pages that follow a payment hold the claim itself, not the registry's cached
 * read, so the certificate they show is current the moment the payment lands.
 */
export function heldEntryOf(claim: ClaimLookup): HeldEntry {
  return {
    date: claim.date,
    minuteIndex: claim.minuteIndex,
    claim: {
      status: "active",
      registryNumber: claim.registryNumber,
      displayName: claim.displayName,
      message: claim.message,
      moderation: claim.moderation,
      isFirstOnDate: claim.isFirstOnDate,
      certificateUrl: null,
      stampedAt: claim.stampedAt ?? new Date().toISOString(),
      occasion: claim.occasion,
      certificateLanguage: claim.certificateLanguage,
      namePublic: claim.namePublic,
      messagePublic: claim.messagePublic,
    },
  };
}
