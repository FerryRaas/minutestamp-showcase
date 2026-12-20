import { brandMarkSvg } from "@/lib/share/icon";
import { loadSharePalette } from "@/lib/share/palette";

// The browser tab's icon: the header's stamp mark, drawn as SVG so
// it stays sharp at every screen density. /favicon.ico serves it as a PNG to browsers that
// cannot read SVG.

export const contentType = "image/svg+xml";

export default async function Icon(): Promise<Response> {
  const svg = brandMarkSvg({ size: 32, palette: await loadSharePalette(), shape: "rounded" });
  return new Response(svg, { headers: { "Content-Type": contentType } });
}
