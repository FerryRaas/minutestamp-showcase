import { COIN_SIZE, coinVersion, occasionCoinSvg, parseCoinFile } from "@/lib/certificate/emblem";
import { toPng } from "@/lib/certificate/render";

// GET /api/occasion-coin/wedding.3f9a1c2b7d.png: an occasion's emblem as
// a small coin image for the home page. As inline SVG some coins weigh 245 KB; as
// a PNG a few. Versioned by its drawing, and cached as certificates are.

const IMMUTABLE = "public, max-age=31536000, immutable";
const BRIEF = "public, max-age=300";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const requested = parseCoinFile((await params).file);
  const svg = requested === null ? null : await occasionCoinSvg(requested.occasion);
  if (requested === null || svg === null) return new Response("No coin at this address.", { status: 404 });

  const image = await toPng({
    width: COIN_SIZE,
    height: COIN_SIZE,
    background: "transparent",
    layers: [{ id: "coin", svg, x: 0, y: 0, width: COIN_SIZE, height: COIN_SIZE }],
    missingGlyphs: 0,
  });
  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": requested.version === coinVersion(svg) ? IMMUTABLE : BRIEF,
    },
  });
}
