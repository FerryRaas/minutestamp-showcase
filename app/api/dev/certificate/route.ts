import { gallerySubject, parseGalleryItem } from "@/lib/certificate/gallery";
import { renderCertificate, renderMinuteCard } from "@/lib/certificate/render";
import { devSurfacesAllowed } from "@/lib/dev";

// GET /api/dev/certificate?theme=classic&language=ar&format=portrait&sample=named: one image
// of the development gallery (/dev/certificates). Development and Preview only; production
// answers 404.

export async function GET(request: Request): Promise<Response> {
  const item = parseGalleryItem(new URL(request.url).searchParams);
  if (!devSurfacesAllowed(process.env) || item === null) {
    return new Response("Not found.", { status: 404 });
  }

  const subject = gallerySubject(item);
  const image =
    subject.kind === "card"
      ? await renderMinuteCard(subject.model, { theme: item.theme })
      : await renderCertificate(subject.model, item.format, { theme: item.theme });
  return new Response(image, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
}
