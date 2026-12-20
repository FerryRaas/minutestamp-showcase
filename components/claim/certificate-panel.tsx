import { Award, Download } from "lucide-react";

import { CERTIFICATE_SIZES, registrantCertificatePaths } from "@/lib/certificate/model";
import { heldEntryOf, type ClaimLookup } from "@/lib/claims/lookup";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { siteLanguage } from "@/lib/i18n/server";

// The registrant's certificate on their private page:
// the one the receipt points to, carrying a withheld name for them alone, and the public
// one while the name is shown. It follows the switch above it, so hiding the name puts it back
// on the certificate here, and showing it hands the certificate to moderation.

export async function CertificatePanel({ claim }: { claim: ClaimLookup }) {
  const language = await siteLanguage();
  const words = CLAIM[language];
  const { portrait, instagram } = registrantCertificatePaths(claim.claimId, heldEntryOf(claim));
  return (
    <section className="gift-card-panel" aria-labelledby="certificate-title">
      <h2 id="certificate-title" className="gift-card-panel__title">
        <Award aria-hidden="true" size={18} strokeWidth={1.75} />
        {words.manage.certificate}
      </h2>
      <div className="paper paper--flat">
        {/* eslint-disable-next-line @next/next/no-img-element -- versioned in its own address, and private when it carries a withheld name */}
        <img
          src={portrait}
          alt={fill(words.done.certificateAlt, { number: claim.registryNumber })}
          width={CERTIFICATE_SIZES.portrait.width}
          height={CERTIFICATE_SIZES.portrait.height}
          className="paper__image"
        />
      </div>
      <div className="claim__actions">
        <a href={portrait} download={`${claim.registryNumber}.png`} className="btn-primary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.done.download}
        </a>
        <a href={instagram} download={`${claim.registryNumber}-instagram.png`} className="btn-secondary">
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.done.instagram}
        </a>
      </div>
    </section>
  );
}
