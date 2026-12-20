import { revalidateTag } from "next/cache";

import { database } from "@/db/client";
import { takeClaim } from "@/lib/claims/create";
import { parseClaimInput } from "@/lib/claims/input";
import { registryToday } from "@/lib/clock";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { DEFAULT_SITE_LANGUAGE, isSiteLanguage } from "@/lib/i18n/languages";
import { logEvent, refererHost } from "@/lib/events/log";
import { paymentProviderFromEnv } from "@/lib/payments/config";
import { callerFingerprint, defaultRateLimits, takeFromBudget } from "@/lib/rate-limit/limit";
import { createDatabaseClaimsSource } from "@/lib/registry/database-source";
import { nearestAvailableMinute } from "@/lib/registry/nearest";
import { readDay } from "@/lib/registry/read";
import { claimsSourceKind } from "@/lib/registry/source";
import { tagsForClaimOn } from "@/lib/registry/tags";
import { siteUrl } from "@/lib/site";

// POST /api/claims: takes the minute in a pending claim and
// opens a checkout for it, in one transaction. The claim goes active only when the payment
// webhook says so (invariant 5), so nothing here is an entry yet. Its refusals are in the
// language of the page that asked.

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const asked = typeof body === "object" && body !== null ? (body as Record<string, unknown>).site_language : undefined;
  const words = CLAIM[isSiteLanguage(asked) ? asked : DEFAULT_SITE_LANGUAGE].failed;
  const parsed = parseClaimInput(body, registryToday());
  if (!parsed.ok) {
    return Response.json({ error: parsed.message, field: parsed.field }, { status: 400 });
  }

  // A deployment showing generated claims has no registry to write to.
  if (claimsSourceKind(process.env) === "fake") {
    return Response.json({ error: words.fake }, { status: 503 });
  }

  // A deployment with no provider configured says so, rather than failing bare.
  let provider;
  try {
    provider = paymentProviderFromEnv();
  } catch (error) {
    console.error("payments are not configured:", error instanceof Error ? error.message : error);
    return Response.json({ error: words.noPayments }, { status: 503 });
  }

  // One caller cannot hold a day's minutes in pending claims.
  const budget = await takeFromBudget(database(), { key: `claims:${callerFingerprint(request.headers)}`, budget: defaultRateLimits.claims });
  if (!budget.ok) {
    return Response.json(
      { error: words.tooMany },
      { status: 429, headers: { "retry-after": String(budget.retryAfterSeconds) } },
    );
  }

  // Anything that fails in here rolls the whole thing back, so the minute is still free and
  // nothing was charged. The buyer is told that much; the reason goes to the log, where the
  // provider's own words about what it refused are waiting.
  let result;
  try {
    result = await takeClaim(database(), parsed.claim, {
      provider,
      today: registryToday(),
      site: siteUrl(),
    });
  } catch (error) {
    console.error("the claim could not be taken:", error instanceof Error ? error.message : error);
    return Response.json(
      { error: words.notHeld },
      { status: 503 },
    );
  }

  // The day read fresh, past the cache, which has not heard of the claim that just won, so
  // the buyer is offered the nearest minute still free (2026-10-02, the owner's review). A
  // failure here only costs the offer.
  if (!result.ok) {
    const nearest = await readDay(createDatabaseClaimsSource(database()), parsed.claim.date)
      .then((day) => nearestAvailableMinute(day.cells.map((cell) => cell.status), parsed.claim.minuteIndex))
      .catch(() => null);
    return Response.json({ error: words.taken, reason: result.reason, nearest }, { status: 409 });
  }

  // Counted where it happens: what the claim was, never who made it.
  await logEvent(database(), {
    kind: "claim.created",
    minuteIndex: parsed.claim.minuteIndex,
    payload: {
      date: parsed.claim.date,
      priceCents: result.claim.priceCents,
      occasion: parsed.claim.occasion,
      language: parsed.claim.certificateLanguage,
      siteLanguage: parsed.claim.siteLanguage,
      namePublic: parsed.claim.namePublic,
      from: refererHost(request.headers.get("referer")),
    },
  });

  // The minute is held from this moment, so the grid and its own page must say so. Nothing
  // stale is served for it: a visitor told it is free would only meet a refusal.
  for (const tag of tagsForClaimOn(parsed.claim.date)) revalidateTag(tag, { expire: 0 });

  const { claimId, registryNumber, priceCents, currency, heldUntil, checkoutUrl } = result.claim;
  return Response.json(
    {
      claim_id: claimId,
      registry_number: registryNumber,
      price_cents: priceCents,
      currency,
      held_until: heldUntil.toISOString(),
      checkout_url: checkoutUrl,
    },
    { status: 201 },
  );
}
