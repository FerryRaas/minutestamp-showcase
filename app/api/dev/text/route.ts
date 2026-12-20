import { connection } from "next/server";

import { renderTextSample } from "@/lib/certificate/text/sample";
import { devSurfacesAllowed } from "@/lib/dev";

// GET /api/dev/text: the text setter's proof sheet, development and Preview only. Proves
// on a deployment that HarfBuzz's WebAssembly and the fonts arrived.
// Production answers 404.

export async function GET(): Promise<Response> {
  // Decide per request, never at build time, so the environment is the deployment's.
  await connection();
  if (!devSurfacesAllowed(process.env)) {
    return new Response("Not found.", { status: 404 });
  }

  return new Response(await renderTextSample(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
  });
}
