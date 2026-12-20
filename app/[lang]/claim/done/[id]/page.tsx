import { ArrowRight, Download, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { GiftCardPanel } from "@/components/claim/gift-card-panel";
import { WaitingForPayment } from "@/components/claim/waiting-for-payment";
import { CopyLink } from "@/components/minute/copy-link";
import { ShareButton } from "@/components/minute/share-button";
import { database } from "@/db/client";
import { CERTIFICATE_SIZES, registrantCertificatePaths } from "@/lib/certificate/model";
import { claimById, heldEntryOf } from "@/lib/claims/lookup";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { entryPath, formatNotation } from "@/lib/notation";

// Where a buyer lands when they come back from the checkout.
// The claim may still be pending here: the payment lands on the webhook, not on this
// return, so the page waits for it rather than pretending either way (invariant 5).

export async function generateMetadata(): Promise<Metadata> {
  return { title: CLAIM[await siteLanguage()].meta.done, robots: { index: false, follow: false } };
}

type DoneProps = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function DoneRoute({ params }: DoneProps) {
  return (
    <main className="claim-page">
      <Suspense fallback={<div className="claim-skeleton" aria-hidden="true" />}>
        <Done params={params} />
      </Suspense>
    </main>
  );
}

async function Done({ params }: DoneProps) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  await connection();
  const claim = await claimById(database(), id);
  if (claim === null) notFound();

  const language = await siteLanguage();
  const words = CLAIM[language].done;
  const notation = formatNotation(claim.date, claim.minuteIndex);
  const minute = entryPath(claim.date, claim.minuteIndex);
  const minutePage = localePath(language, minute);

  if (claim.status === "pending") {
    return (
      <div className="done">
        <h1 className="claim__title">{words.recording}</h1>
        <p className="claim__lede tabular">{notation}</p>
        <WaitingForPayment />
      </div>
    );
  }

  if (claim.status !== "active") {
    const gone = claim.status === "refunded";
    return (
      <div className="done">
        <h1 className="claim__title">{gone ? words.refunded : words.expired}</h1>
        <p className="claim__lede">{gone ? words.refundedText : words.expiredText}</p>
        <div className="claim__actions">
          <a href={minutePage} className="btn-primary">
            {words.seeMinute}
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
          </a>
        </div>
      </div>
    );
  }

  // The registrant's own certificate: a withheld name is on it, for them alone.
  const { portrait, instagram } = registrantCertificatePaths(claim.claimId, heldEntryOf(claim));

  return (
    <div className="done">
      <p className="eyebrow">
        <Sparkles aria-hidden="true" size={16} strokeWidth={1.75} />
        {fill(words.eyebrow, { number: claim.registryNumber })}
      </p>
      <h1 className="claim__title">{words.entered}</h1>
      <p className="claim__lede">
        {fill(words.lede, { time: notation.split(" · ")[1], date: formatLongDate(claim.date, language) })}{" "}
        {claim.namePublic ? words.publicNote : words.privateNote}
      </p>

      <div className="paper paper--flat done__paper">
        {/* eslint-disable-next-line @next/next/no-img-element -- versioned by query string, which next/image would need configured for */}
        <img
          src={portrait}
          alt={fill(words.certificateAlt, { number: claim.registryNumber })}
          width={CERTIFICATE_SIZES.portrait.width}
          height={CERTIFICATE_SIZES.portrait.height}
          className="paper__image"
        />
      </div>

      <div className="claim__actions">
        <a href={portrait} download={`${claim.registryNumber}.png`} className="btn-primary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.download}
        </a>
        <a href={instagram} download={`${claim.registryNumber}-instagram.png`} className="btn-secondary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.instagram}
        </a>
        <CopyLink path={minute} />
        <ShareButton path={minute} title={notation} />
      </div>

      <a href={minutePage} className="link-arrow done__entry">
        {words.seePage}
        <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
      </a>

      {/* A gift's card, for the person it is for. */}
      {claim.isGift && <GiftCardPanel claim={claim} />}
    </div>
  );
}
