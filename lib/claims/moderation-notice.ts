import type { ClaimLookup } from "@/lib/claims/lookup";
import { MODERATION_KEY_LENGTH } from "@/lib/claims/moderation";
import { LANGUAGE_NAMES_IN_ENGLISH } from "@/lib/i18n/languages";
import type { Mailer } from "@/lib/mail/mailer";
import { entryPath, formatNotation } from "@/lib/notation";

// The owner's notice of a name waiting to be read. A paid name
// stays in the queue until a person reads it (invariant 9), and until then its entry and
// its certificate read without it; nothing said it was there. So the webhook that makes an
// entry active sends this the same moment, to the inbox privacy requests already go to
// (`PRIVACY_INBOX`), with the queue's own address. Plain text, like the privacy notice.

export type NameToReview = Pick<
  ClaimLookup,
  "registryNumber" | "date" | "minuteIndex" | "displayName" | "message" | "namePublic" | "moderation" | "status" | "providerRef" | "siteLanguage"
>;

/** Exactly what the queue lists (`moderationQueue`): active, unread, and to be shown. */
export function needsReview(entry: NameToReview): boolean {
  return entry.status === "active" && entry.moderation === "pending" && entry.namePublic;
}

export function moderationNotice(
  entry: NameToReview,
  { site, key }: { site: URL; key: string | undefined },
): { subject: string; text: string } {
  const where = new URL(entryPath(entry.date, entry.minuteIndex), site).href;
  // Only a key the queue would open for makes a link; anything shorter opens nothing.
  const review =
    key !== undefined && key.length >= MODERATION_KEY_LENGTH
      ? `Review it: ${new URL(`/moderation/${key}`, site).href}`
      : "Review it on the moderation page. MODERATION_KEY is not set on this deployment, so there is no link to give.";
  const lines = [
    "A name is waiting to be read before it appears on its entry.",
    "",
    `Entry: ${entry.registryNumber} · ${formatNotation(entry.date, entry.minuteIndex)} (${where})`,
    `Name: ${entry.displayName}`,
    `Message: ${entry.message ?? "none."}`,
    // A name typed on a French or a Spanish page may be in that language.
    `Typed on the ${LANGUAGE_NAMES_IN_ENGLISH[entry.siteLanguage]} page.`,
    "",
    review,
    "",
    "Until it is approved, the entry and its certificate read without the name. Refusing it takes the entry out of the registry, and its payment" +
      (entry.providerRef === null ? "" : `, ${entry.providerRef},`) +
      " is then refunded by hand in Paddle.",
  ];
  return { subject: `A name to review: ${entry.registryNumber}`, text: lines.join("\n") };
}

/** Tells the owner a name is waiting, or does nothing: for an entry no reader waits on, or until mail is configured. */
export async function notifyNameToReview(
  entry: NameToReview,
  { mailer, inbox, site, key }: { mailer: Mailer | null; inbox: string | undefined; site: URL; key: string | undefined },
): Promise<"sent" | "skipped"> {
  if (!needsReview(entry) || mailer === null || !inbox) return "skipped";
  const { subject, text } = moderationNotice(entry, { site, key });
  await mailer.send({ to: inbox, subject, text });
  return "sent";
}
