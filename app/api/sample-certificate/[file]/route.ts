import { certificateVersion } from "@/lib/certificate/model";
import { renderCertificate } from "@/lib/certificate/render";
import { parseSampleFile, sampleModel } from "@/lib/certificate/sample";

// GET /api/sample-certificate/wedding.en.3f9a1c2b7d.png: an unnamed
// sample for the home page and, for each occasion's page, in any theme
// the site offers and nothing else. The version is in the file name, since the pages show it
// through next/image; the current one is cached forever, any other only briefly, as
// certificates are.

const IMMUTABLE = "public, max-age=31536000, immutable";
const BRIEF = "public, max-age=300";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const requested = parseSampleFile((await params).file);
  if (requested === null) return new Response("No sample at this address.", { status: 404 });

  const model = sampleModel(requested.item);
  const image = await renderCertificate(model, requested.format, { theme: requested.item.theme });
  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": requested.version === certificateVersion(model) ? IMMUTABLE : BRIEF,
    },
  });
}
