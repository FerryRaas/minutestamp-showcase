import { connection } from "next/server";

import { registryToday } from "@/lib/clock";
import { getDay } from "@/lib/registry/cached";
import { parseDateParam } from "@/lib/registry/params";

/** GET /api/day/:date */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ date: string }> },
): Promise<Response> {
  const { date: raw } = await params;
  await connection();
  const date = parseDateParam(raw, registryToday());
  if (!date.ok) {
    return Response.json({ error: date.error }, { status: date.status });
  }
  return Response.json(await getDay(date.value));
}
