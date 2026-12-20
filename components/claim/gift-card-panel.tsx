import { Download, Gift } from "lucide-react";

import { GIFT_CARD_SIZE, giftCardFor, giftCardPath, giftCardVersion, type GiftClaim } from "@/lib/certificate/gift-card";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { siteLanguage } from "@/lib/i18n/server";
import { siteUrl } from "@/lib/site";

// The gift card, where the buyer finds it: the page they land on
// after paying, and the private page their receipt names. Both are theirs alone, as the
// card's address is, since it prints what no one else has read.

export async function GiftCardPanel({ claim }: { claim: GiftClaim & { readonly claimId: string } }) {
  const words = CLAIM[await siteLanguage()].gift;
  const model = giftCardFor(claim, siteUrl());
  const path = giftCardPath(claim.claimId, giftCardVersion(model));
  return (
    <section className="gift-card-panel" aria-labelledby="gift-card-title">
      <h2 id="gift-card-title" className="gift-card-panel__title">
        <Gift aria-hidden="true" size={18} strokeWidth={1.75} />
        {fill(words.title, { name: claim.displayName })}
      </h2>
      <p className="claim__note">{words.note}</p>
      <div className="paper paper--flat paper--card">
        {/* eslint-disable-next-line @next/next/no-img-element -- a private image, versioned in its own address */}
        <img src={path} alt={fill(words.alt, { name: claim.displayName })} width={GIFT_CARD_SIZE.width} height={GIFT_CARD_SIZE.height} className="paper__image" />
      </div>
      <div className="claim__actions">
        <a href={path} download={`${claim.registryNumber}-gift-card.png`} className="btn-secondary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.download}
        </a>
      </div>
    </section>
  );
}
