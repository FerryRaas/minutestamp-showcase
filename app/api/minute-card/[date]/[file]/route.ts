import { connection } from "next/server";

import { registryToday } from "@/lib/clock";
import { minuteCardVersion, parseMinuteCardFile } from "@/lib/certificate/model";
import { renderMinuteCard } from "@/lib/certificate/render";
import { parseDateParam } from "@/lib/registry/params";

// GET /api/minute-card/2027-02-14/0941.png: the link preview of a minute with no entry
// (settled), under its date's default occasion; `0941.ar.png` in Arabic.
// It draws nothing that changes with claims, so the current version can be cached
// forever.

export async function GET(
  request: Request,
  { params }: { params: Promise<{ date: string; file: string }> },
): Promise<Response> {
  const raw = await params;
  await connection();
  const date = parseDateParam(raw.date, registryToday());
  const file = parseMinuteCardFile(raw.file);
  if (!date.ok || file === null) {
    return new Response("No card at this address.", { status: 404 });
  }

  const model = { date: date.value, minuteIndex: file.minuteIndex, language: file.language };
  const current = new URL(request.url).searchParams.get("v") === minuteCardVersion(model);
  const image = await renderMinuteCard(model);

  return new Response(image, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": current ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
