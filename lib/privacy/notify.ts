import { formatLongDate } from "@/lib/day/header";
import type { Mailer } from "@/lib/mail/mailer";
import { REVIEW_DAYS, type PrivacyRequest } from "@/lib/privacy/request";

// The owner's notice of a privacy request: sent to their own
// inbox (`PRIVACY_INBOX`), which lives in the server's configuration and is shown to nobody.
// Plain text: what is asked, about which entry, how to answer, and when it is due. A reply
// goes to the sender's address when they gave one.

const ENTRY_MINUTE = /^(\d{4}-\d{2}-\d{2}) · (\d{2}:\d{2})$/;

function aboutLine(request: PrivacyRequest): string {
  if (request.kind === "other") return "Something else about their data.";
  return request.relation === "mine" ? "A name on an entry, the sender's." : "A name on an entry, someone else's.";
}

function entryLine(entry: string): string {
  const minute = ENTRY_MINUTE.exec(entry);
  return minute === null ? `Entry: ${entry}` : `Entry: ${entry} (/minute/${minute[1]}/${minute[2]})`;
}

export function privacyNotice(request: PrivacyRequest, receivedAt: Date): { subject: string; text: string } {
  const subject =
    request.kind === "name" ? `Privacy request: a name on ${request.entry ?? "an entry"}` : "Privacy request: about their data";
  const stamp = receivedAt.toISOString();
  const lines = [
    aboutLine(request),
    ...(request.entry === null ? [] : [entryLine(request.entry)]),
    "",
    request.details ?? "(No details given.)",
    "",
    request.reply === null ? "No address was given, so no answer can be sent." : `Answer to: ${request.reply}`,
    `Received ${formatLongDate(stamp.slice(0, 10))} at ${stamp.slice(11, 16)} UTC. Due within ${REVIEW_DAYS} days.`,
  ];
  return { subject, text: lines.join("\n") };
}

/** Tells the owner, or does nothing until a mailer and an inbox are configured. */
export async function notifyOwner(
  request: PrivacyRequest,
  { mailer, inbox, now = new Date() }: { mailer: Mailer | null; inbox: string | undefined; now?: Date },
): Promise<"sent" | "skipped"> {
  if (mailer === null || !inbox) return "skipped";
  const { subject, text } = privacyNotice(request, now);
  await mailer.send({ to: inbox, subject, text, replyTo: request.reply });
  return "sent";
}
