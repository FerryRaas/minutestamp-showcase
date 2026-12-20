import { revalidateTag } from "next/cache";

import { database } from "@/db/client";
import { expirePendingClaims } from "@/lib/claims/create";
import { logEvent } from "@/lib/events/log";
import { applyRetention } from "@/lib/privacy/retention";
import { tagsForClaimOn } from "@/lib/registry/tags";

// GET /api/cron/expire-claims: the sweep that
// releases every hold whose fifteen minutes have run out. Taking a claim already releases
// the one minute it wants, so this is the backstop for every other minute, and for the grid,
// which would otherwise keep showing an abandoned checkout as "being claimed".
//
// It is also the daily sweep of what the privacy page says is not kept: what was
// typed into a claim never paid for, answered privacy requests, and the records that limit
// repeated attempts, each after its period (`lib/privacy/retention.ts`). After the expiry, so
// a hold that ran out today starts its thirty days today.
//
// Vercel calls it on the schedule in vercel.json, carrying CRON_SECRET; nothing else may.

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("This is not yours to call.", { status: 401 });
  }

  const released = await expirePendingClaims(database());
  if (released.length > 0) {
    await logEvent(database(), { kind: "claim.expired", payload: { released: released.length } });
  }
  for (const date of new Set(released.map((claim) => claim.claimDate))) {
    for (const tag of tagsForClaimOn(date)) revalidateTag(tag, { expire: 0 });
  }

  const retained = await applyRetention(database());

  return Response.json({ released: released.length, ...retained });
}
