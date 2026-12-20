import { CreditCard, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { database } from "@/db/client";
import { claimByProviderRef } from "@/lib/claims/lookup";
import { formatDollars, formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { entryPath, formatNotation } from "@/lib/notation";
import { PaddleCheckout } from "@/components/checkout/paddle-checkout";
import { LocalLink } from "@/components/language";
import { fakePaymentSecret, paddleBrowserConfig } from "@/lib/payments/config";
import { FAKE_SIGNATURE_HEADER, signFakeDelivery } from "@/lib/payments/fake";
import { siteUrl } from "@/lib/site";

// Where a minute is paid for. One page, two providers.
//
// With Paddle it holds the overlay Paddle.js opens: Paddle hosts no page of its own, so
// this is the checkout, on a domain Paddle has approved.
//
// With the stand-in it plays the provider itself — its two buttons sign a delivery and post
// it to the same webhook a real provider posts to, so the path that makes a claim active is
// the real one whichever provider is serving. No money moves there, and it is never
// reachable in production.

export async function generateMetadata(): Promise<Metadata> {
  return { title: CLAIM[await siteLanguage()].meta.checkout, robots: { index: false, follow: false } };
}

type CheckoutProps = { params: Promise<{ ref: string }> };

/** Plays the provider: signs the delivery and posts it to our webhook, as one would. */
async function deliver(
  kind: "paid" | "failed",
  providerRef: string,
  claimId: string,
  amountCents: number,
  buyerEmail: string | null = null,
): Promise<void> {
  "use server";
  const secret = fakePaymentSecret();
  if (secret === null) throw new Error("the stand-in checkout has no secret to sign with");

  const body = JSON.stringify({ kind, provider_ref: providerRef, reference: claimId, amount_cents: amountCents, currency: "USD", buyer_email: buyerEmail });
  const response = await fetch(new URL("/api/webhooks/payments", siteUrl()), {
    method: "POST",
    headers: { "content-type": "application/json", [FAKE_SIGNATURE_HEADER]: signFakeDelivery(body, secret) },
    body,
  });
  if (!response.ok) throw new Error(`the webhook refused the delivery with status ${response.status}`);
}

export default function CheckoutRoute({ params }: CheckoutProps) {
  return (
    <Suspense fallback={<main className="checkout"><div className="claim-skeleton" aria-hidden="true" /></main>}>
      <Checkout params={params} />
    </Suspense>
  );
}

async function Checkout({ params }: CheckoutProps) {
  const { ref } = await params;
  // Nothing here can be prerendered: it is about one payment, in motion.
  await connection();
  const paddle = paddleBrowserConfig();
  const standIn = fakePaymentSecret() !== null;
  // Neither provider can pay for anything here, so there is nothing to show.
  if (paddle === null && !standIn) notFound();

  const claim = await claimByProviderRef(database(), ref);
  if (claim === null) notFound();

  const language = await siteLanguage();
  const words = CLAIM[language].checkout;
  const done = localePath(language, `/claim/done/${claim.claimId}`);
  // A payment already settled has nothing to do here.
  if (claim.paymentStatus !== "created") redirect(done);

  async function pay(form: FormData): Promise<void> {
    "use server";
    if (claim === null) return;
    // A real checkout asks for this; the receipt goes wherever it is given.
    const email = form.get("email");
    await deliver("paid", ref, claim.claimId, claim.priceCents, typeof email === "string" && email.includes("@") ? email.trim() : null);
    redirect(done);
  }

  async function cancel(): Promise<void> {
    "use server";
    if (claim === null) return;
    await deliver("failed", ref, claim.claimId, claim.priceCents);
    redirect(localePath(language, entryPath(claim.date, claim.minuteIndex)));
  }

  return (
    <main className="checkout">
      {paddle === null ? (
        <p className="checkout__warning">
          <TriangleAlert aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.standIn}
        </p>
      ) : paddle.environment === "sandbox" ? (
        <p className="checkout__warning">
          <TriangleAlert aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.sandbox}
        </p>
      ) : null}

      <h1 className="claim__title tabular">{formatDollars(claim.priceCents)}</h1>
      <dl className="claim__facts">
        <div>
          <dt>{words.for}</dt>
          <dd className="tabular">{formatNotation(claim.date, claim.minuteIndex)}</dd>
        </div>
        <div>
          <dt>{words.day}</dt>
          <dd>{formatLongDate(claim.date, language)}</dd>
        </div>
        <div>
          <dt>{words.name}</dt>
          <dd dir="auto">{claim.displayName}</dd>
        </div>
        <div>
          <dt>{words.entry}</dt>
          <dd className="tabular">{claim.registryNumber}</dd>
        </div>
      </dl>

      <div className="claim__actions">
        {paddle !== null ? (
          // Paddle collects the address with the card, and the receipt goes wherever it
          // lands there. Nothing on this page asks for it twice.
          <PaddleCheckout
            token={paddle.token}
            environment={paddle.environment}
            transactionId={ref}
            successUrl={new URL(done, siteUrl()).href}
            amount={formatDollars(claim.priceCents)}
          />
        ) : (
        <form action={pay} className="checkout__pay">
          <div className="field">
            <label htmlFor="checkout-email" className="field__label">
              {words.email}
            </label>
            <input id="checkout-email" name="email" type="email" autoComplete="email" className="field__input" placeholder="you@example.com" dir="ltr" />
            <p className="field__hint">{words.emailHint}</p>
          </div>
          <button type="submit" className="btn-primary claim__go">
            <CreditCard aria-hidden="true" size={16} strokeWidth={1.75} />
            {fill(words.pay, { price: formatDollars(claim.priceCents) })}
          </button>
        </form>
        )}
        {paddle !== null ? (
          // Nothing to tell Paddle: an unpaid transaction is simply never paid. The hold
          // runs out on its own and the minute goes back, which is what the buyer is told.
          <LocalLink href={entryPath(claim.date, claim.minuteIndex)} className="btn-secondary">
            {words.notNow}
          </LocalLink>
        ) : (
          <form action={cancel}>
            <button type="submit" className="btn-secondary">
              {words.cancel}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
