import { certificateFor, certificateVersion, parseCertificateFile } from "@/lib/certificate/model";
import { renderCertificate } from "@/lib/certificate/render";
import { getEntryByRegistryNumber } from "@/lib/registry/cached";

// GET /api/certificate/MS-000342.png, plus .og.png and .instagram.png,
// in the entry's own language, or in another the file names: MS-000342.en.png.
// A request carrying the current ?v= is cached forever; anything else only briefly, so a
// certificate that changes, such as when its name is approved, is never stuck.

const IMMUTABLE = "public, max-age=31536000, immutable";
const BRIEF = "public, max-age=300";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
): Promise<Response> {
  const requested = parseCertificateFile((await params).file);
  const entry = requested === null ? null : await getEntryByRegistryNumber(requested.registryNumber);
  if (requested === null || entry === null) {
    return new Response("No certificate at this address.", { status: 404 });
  }

  const model = certificateFor(entry, requested.language ?? undefined);
  const current = new URL(request.url).searchParams.get("v") === certificateVersion(model);
  const image = await renderCertificate(model, requested.format);
  const filename = requested.language === null ? requested.registryNumber : `${requested.registryNumber}-${requested.language}`;

  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": current ? IMMUTABLE : BRIEF,
      "Content-Disposition": `inline; filename="${filename}.png"`,
    },
  });
}
