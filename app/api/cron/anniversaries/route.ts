import { database } from "@/db/client";
import { sendAnniversaries } from "@/lib/anniversary/anniversary";
import { logEvent } from "@/lib/events/log";
import { mailerFromEnv } from "@/lib/mail/mailer";
import { siteUrl } from "@/lib/site";

// GET /api/cron/anniversaries: the short email to
// each buyer who asked for one, on the date of their minute. Vercel calls it once a day at
// 09:00 UTC, carrying CRON_SECRET; nothing else may. A second run the same day sends nothing
// twice, and a note whose send failed is tried again by it. The date is the UTC one: at
// 09:00 UTC it is already the day itself in Europe, Asia and Africa, and not yet over in the Americas.

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("This is not yours to call.", { status: 401 });
  }

  const outcome = await sendAnniversaries(database(), { mailer: mailerFromEnv(), site: siteUrl(), today: new Date().toISOString().slice(0, 10) });
  // Counted, never whose: the log holds no address.
  if (outcome.sent > 0 || outcome.failed > 0) await logEvent(database(), { kind: "anniversary.sent", payload: { ...outcome } });
  return Response.json(outcome);
}
