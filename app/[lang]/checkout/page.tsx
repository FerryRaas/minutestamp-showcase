import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";

// Paddle's default payment link. Paddle will not create a
// transaction at all until an account has one, and it builds every payment link it makes by
// appending `?_ptxn=` to it. Our own flow opens the overlay from `/checkout/:ref` and never
// needs a link, but a payment link Paddle sends — from an invoice, or a recovery email —
// arrives here, and it should land somewhere real rather than on a page that shrugs.

export async function generateMetadata(): Promise<Metadata> {
  return { title: CLAIM[await siteLanguage()].meta.checkout, robots: { index: false, follow: false } };
}

type PaymentLinkProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PaymentLinkRoute({ searchParams }: PaymentLinkProps) {
  return (
    <Suspense fallback={<main className="checkout"><div className="claim-skeleton" aria-hidden="true" /></main>}>
      <PaymentLink searchParams={searchParams} />
    </Suspense>
  );
}

// Both ways out of this throw, so it renders nothing and says so.
async function PaymentLink({ searchParams }: PaymentLinkProps): Promise<null> {
  // Which payment this is arrives in the request, so nothing here can be prerendered.
  const transaction = (await searchParams)._ptxn;
  if (typeof transaction !== "string" || !transaction.startsWith("txn_")) notFound();
  redirect(localePath(await siteLanguage(), `/checkout/${transaction}`));
}
