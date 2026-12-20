import { loadSharePalette } from "@/lib/share/palette";
import { parseSiteCardFile, renderSiteCard, siteCardVersion } from "@/lib/share/site-card";

// GET /api/site-card/home.png?v=...: the home page's link preview, which pages
// without one of their own inherit; `home.ar.png` in Arabic. It changes only with
// its drawing.

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const language = parseSiteCardFile((await params).file);
  if (language === null) return new Response("No preview at this address.", { status: 404 });

  const current = new URL(request.url).searchParams.get("v") === siteCardVersion(await loadSharePalette());
  return new Response(await renderSiteCard(language), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": current ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
