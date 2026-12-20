import { database } from "@/db/client";
import { certificateVersion, parsePrivateCertificateFile, registrantCertificateFor, registrantCertificateIsPublic } from "@/lib/certificate/model";
import { renderCertificate } from "@/lib/certificate/render";
import { claimById, heldEntryOf } from "@/lib/claims/lookup";

// GET /api/private-certificate/<claim id>.<version>.png, and .instagram.png:
// the certificate that carries a withheld name, for its registrant alone.
// Its address is the claim's id, the key the registrant's pages
// hold and nothing public shows, since it draws a name its registrant chose to keep off the
// registry's pages. So it is kept by their browser alone, never by a shared cache or a search
// engine, as a gift's card is. An entry whose name and message are both shown and approved has only the public certificate.

const CURRENT = "private, max-age=31536000, immutable";
const BRIEF = "private, max-age=300";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const requested = parsePrivateCertificateFile((await params).file);
  const claim = requested === null ? null : await claimById(database(), requested.claimId);
  if (requested === null || claim === null || claim.status !== "active" || registrantCertificateIsPublic(heldEntryOf(claim))) {
    return new Response("No certificate at this address.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }

  const model = registrantCertificateFor(heldEntryOf(claim));
  const image = await renderCertificate(model, requested.format);
  const filename = requested.format === "instagram" ? `${claim.registryNumber}-instagram` : claim.registryNumber;
  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": requested.version === certificateVersion(model) ? CURRENT : BRIEF,
      "Content-Disposition": `inline; filename="${filename}.png"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
