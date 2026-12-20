import { connection } from "next/server";

import { registryToday } from "@/lib/clock";
import { getHeldClaim } from "@/lib/registry/cached";
import { parseDateParam, parseMinuteIndexParam } from "@/lib/registry/params";
import { composeMinuteView } from "@/lib/registry/read";

/** GET /api/minute/:date/:index */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ date: string; index: string }> },
): Promise<Response> {
  const raw = await params;
  // The price depends on today, and so does whether the date is open.
  await connection();
  const today = registryToday();
  const date = parseDateParam(raw.date, today);
  if (!date.ok) {
    return Response.json({ error: date.error }, { status: date.status });
  }
  const minuteIndex = parseMinuteIndexParam(raw.index);
  if (!minuteIndex.ok) {
    return Response.json({ error: minuteIndex.error }, { status: minuteIndex.status });
  }

  const claim = await getHeldClaim(date.value, minuteIndex.value);
  return Response.json(composeMinuteView(date.value, minuteIndex.value, claim, today));
}
