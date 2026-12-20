import { appIconVersion, manifestIconShape, parseAppIconFile, renderAppIcon } from "@/lib/share/icon";
import { loadSharePalette } from "@/lib/share/palette";

// GET /api/app-icon/512.maskable.png?v=...: the icons app/manifest.ts lists. An
// address carrying the current drawing's version is cached for good.

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const icon = parseAppIconFile((await params).file);
  if (icon === null) return new Response("No icon at this address.", { status: 404 });

  const current = new URL(request.url).searchParams.get("v") === appIconVersion(await loadSharePalette());
  return new Response(await renderAppIcon(icon.size, manifestIconShape(icon)), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": current ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
