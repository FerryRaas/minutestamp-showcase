import { revalidateTag } from "next/cache";

import { database } from "@/db/client";
import { activateClaim } from "@/lib/claims/activate";
import { claimById } from "@/lib/claims/lookup";
import { logEvent } from "@/lib/events/log";
import { notifyNameToReview } from "@/lib/claims/moderation-notice";
import { sendReceipt } from "@/lib/claims/receipt";
import { mailerFromEnv } from "@/lib/mail/mailer";
import { paymentProviderFromEnv } from "@/lib/payments/config";
import { entryTag, tagsForClaimOn } from "@/lib/registry/tags";
import { siteUrl } from "@/lib/site";

// POST /api/webhooks/payments. The only thing that makes a
// claim active (invariant 5): a browser redirect can be missed, a webhook is retried.
// Handling is idempotent on the provider's reference, so a repeated delivery changes
// nothing. A delivery this deployment cannot verify is refused; one it does not recognise
// is answered plainly, so the provider stops retrying something we never took.

export async function POST(request: Request): Promise<Response> {
  const body = await request.text();
  const headers = Object.fromEntries([...request.headers].map(([name, value]) => [name.toLowerCase(), value]));

  let provider;
  try {
    provider = paymentProviderFromEnv();
  } catch (error) {
    console.error("payments are not configured:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Payments are not set up on this deployment yet." }, { status: 503 });
  }

  let event;
  try {
    event = await provider.readEvent({ body, headers });
  } catch (error) {
    console.error("a payment delivery could not be verified:", error instanceof Error ? error.message : error);
    return Response.json({ error: "This delivery could not be verified." }, { status: 400 });
  }
  if (event === null) return new Response(null, { status: 204 });

  const result = await activateClaim(database(), event);
  if (!result.ok) {
    if (result.reason === "minute-taken") {
      // Money was taken for a minute that went to someone else while the payment was in
      // flight. Nothing here can undo that; it is logged loudly so a person can refund it.
      console.error(`REFUND NEEDED: payment ${event.providerRef} paid for a minute that is no longer free`);
      return Response.json({ outcome: "minute-taken" });
    }
    return Response.json({ outcome: "ignored" });
  }

  // Every cached read this claim changes, so the grid and the entry page show it at once.
  // Nothing stale is served for a minute whose state just changed.
  if (result.outcome !== "already") {
    for (const tag of tagsForClaimOn(result.date)) revalidateTag(tag, { expire: 0 });
    revalidateTag(entryTag(result.registryNumber), { expire: 0 });
  }
  if (result.outcome === "activated" || result.outcome === "refunded") {
    const entry = await claimById(database(), result.claimId);
    await logEvent(database(), {
      kind: result.outcome === "activated" ? "claim.paid" : "claim.refunded",
      minuteIndex: result.minuteIndex,
      payload: { date: result.date, priceCents: entry?.priceCents ?? null },
    });
  }

  // The receipt, with the private link from which a name can be hidden again,
  // and the owner's notice when the name now waits on a reader.
  if (result.outcome === "activated") {
    const entry = await claimById(database(), result.claimId);
    if (entry !== null && entry.stampedAt !== null) {
      try {
        await sendReceipt({ ...entry, stampedAt: entry.stampedAt }, { mailer: mailerFromEnv(), to: entry.buyerEmail, site: siteUrl() });
      } catch (error) {
        // An entry is recorded whether or not its receipt goes out; the failure is not the buyer's.
        console.error("the receipt could not be sent:", error instanceof Error ? error.message : error);
      }
    }
    if (entry !== null) {
      try {
        await notifyNameToReview(entry, {
          mailer: mailerFromEnv(),
          inbox: process.env.PRIVACY_INBOX,
          site: siteUrl(),
          key: process.env.MODERATION_KEY,
        });
      } catch (error) {
        // The name still waits in the queue; only the reminder of it was lost.
        console.error("the owner could not be told a name is waiting:", error instanceof Error ? error.message : error);
      }
    }
  }

  return Response.json({ outcome: result.outcome, registry_number: result.registryNumber });
}
