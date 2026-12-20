import { database } from "@/db/client";
import { previewModel } from "@/lib/certificate/preview";
import { renderCertificatePreview } from "@/lib/certificate/render";
import { parseClaimInput } from "@/lib/claims/input";
import { registryToday } from "@/lib/clock";
import { callerFingerprint, defaultRateLimits, takeFromBudget } from "@/lib/rate-limit/limit";
import { claimsSourceKind } from "@/lib/registry/source";

// POST /api/certificate-preview: the buyer's own certificate at the
// Review step, drawn with what they typed, before they pay.
//
// POST, and never a GET with the name in its address: an image anyone could link to, drawn
// under the registry's name with whatever words were put in the URL, is a tool for making
// fakes. So it answers only the one asking, is kept by no cache, is drawn only for what could
// be claimed (the claim's own checks run first, the refused words among them), and carries a
// mark across it that says it is a preview.

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = parseClaimInput(body, registryToday());
  if (!parsed.ok) return Response.json({ error: parsed.message, field: parsed.field }, { status: 400 });

  // A deployment on generated claims has no database to count in.
  if (claimsSourceKind(process.env) !== "fake") {
    const budget = await takeFromBudget(database(), {
      key: `preview:${callerFingerprint(request.headers)}`,
      budget: defaultRateLimits.certificatePreviews,
    });
    if (!budget.ok) {
      return Response.json(
        { error: "That is many previews in a short time. Try again shortly." },
        { status: 429, headers: { "retry-after": String(budget.retryAfterSeconds) } },
      );
    }
  }

  const image = await renderCertificatePreview(previewModel(parsed.claim));
  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
