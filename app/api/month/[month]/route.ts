import { connection } from "next/server";

import { registryToday } from "@/lib/clock";
import { getMonth } from "@/lib/registry/cached";
import { parseMonthParam } from "@/lib/registry/params";

/** GET /api/month/:yyyy-mm, for the date navigator heat strip. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ month: string }> },
): Promise<Response> {
  const { month: raw } = await params;
  await connection();
  const month = parseMonthParam(raw, registryToday());
  if (!month.ok) {
    return Response.json({ error: month.error }, { status: month.status });
  }
  return Response.json(await getMonth(month.value));
}
