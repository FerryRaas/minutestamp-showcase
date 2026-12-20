import { connection } from "next/server";

import { registryToday } from "@/lib/clock";
import { getDay } from "@/lib/registry/cached";
import { dayCardModel, dayCardVersion, parseDayCardFile, renderDayCard } from "@/lib/share/day-card";

// GET /api/day-card/2027-03-14.png?v=...: a day's link preview, drawn from its grid
// as it stands; `2027-03-14.ar.png` in Arabic. The version names what is drawn, so
// an address carrying the current one can be cached for good; a claim moves the day's
// preview to a new address.

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const { file } = await params;
  await connection();
  const parsed = parseDayCardFile(file, registryToday());
  if (parsed === null) return new Response("No preview at this address.", { status: 404 });

  const model = dayCardModel(parsed.date, await getDay(parsed.date), registryToday(), parsed.language);
  const current = new URL(request.url).searchParams.get("v") === dayCardVersion(model);
  return new Response(await renderDayCard(model), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": current ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
