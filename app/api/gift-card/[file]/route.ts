import { database } from "@/db/client";
import { giftCardFor, giftCardVersion, parseGiftCardFile } from "@/lib/certificate/gift-card";
import { renderGiftCard } from "@/lib/certificate/render";
import { claimById } from "@/lib/claims/lookup";
import { siteUrl } from "@/lib/site";

// GET /api/gift-card/<claim id>.<version>.png:
// the card that comes with a gifted minute, drawn once its payment has landed. Its address
// is the claim's id, the key the buyer's own pages hold and nothing public shows, since the
// card prints what moderation never read: who it is from, and the line with it. So it is
// kept by the buyer's browser alone, and never by a shared cache or a search engine.

const CURRENT = "private, max-age=31536000, immutable";
const BRIEF = "private, max-age=300";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const requested = parseGiftCardFile((await params).file);
  const claim = requested === null ? null : await claimById(database(), requested.claimId);
  if (requested === null || claim === null || claim.status !== "active" || !claim.isGift) {
    return new Response("No card at this address.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }

  const model = giftCardFor(claim, siteUrl());
  const image = await renderGiftCard(model);
  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": requested.version === giftCardVersion(model) ? CURRENT : BRIEF,
      "Content-Disposition": `inline; filename="${claim.registryNumber}-gift-card.png"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
