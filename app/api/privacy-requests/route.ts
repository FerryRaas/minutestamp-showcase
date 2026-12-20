import { database } from "@/db/client";
import { PRIVACY_FORM } from "@/lib/i18n/copy/legal";
import { DEFAULT_SITE_LANGUAGE, isSiteLanguage } from "@/lib/i18n/languages";
import { localePath } from "@/lib/i18n/paths";
import { mailerFromEnv } from "@/lib/mail/mailer";
import { notifyOwner } from "@/lib/privacy/notify";
import { parsePrivacyRequest } from "@/lib/privacy/request";
import { privacyRequestStore } from "@/lib/privacy/store";
import { callerFingerprint, defaultRateLimits, takeFromBudget } from "@/lib/rate-limit/limit";
import { claimsSourceKind } from "@/lib/registry/source";

// POST /api/privacy-requests: a request from the privacy page,
// kept for the owner to review, and a notice sent to their inbox once a mailer is set. The page sends JSON; without scripts the form posts itself
// and is sent back to the page. A field no person fills catches the simplest bots, which
// are answered as if kept. One caller may write only so often, so the inbox cannot
// be filled by a script. The page's language comes with the request, as a
// claim's does (`site_language`): what is refused is said in it, and a form posted without
// scripts goes back to the page in that language. The owner's notice stays in English.

/** Hidden from people; a bot that fills every field fills this one too. */
const TRAP = "website";

function fields(input: unknown): Record<string, string> | null {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return null;
  return Object.fromEntries(Object.entries(input).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

export async function POST(request: Request): Promise<Response> {
  const isForm = (request.headers.get("content-type") ?? "").includes("form");
  const input = isForm ? fields(Object.fromEntries(await request.formData())) : fields(await request.json().catch(() => null));
  if (input === null) return Response.json({ error: "Send the form’s fields." }, { status: 400 });

  const language = isSiteLanguage(input.site_language) ? input.site_language : DEFAULT_SITE_LANGUAGE;
  const back = (outcome: "sent" | "invalid" | "busy") =>
    Response.redirect(new URL(localePath(language, `/privacy?request=${outcome}#request`), request.url), 303);

  if ((input[TRAP] ?? "") !== "") return isForm ? back("sent") : Response.json({ ok: true }, { status: 201 });

  // A deployment on generated claims has no database to count in; nothing is kept there either.
  if (claimsSourceKind(process.env) !== "fake") {
    const budget = await takeFromBudget(database(), { key: `privacy:${callerFingerprint(request.headers)}`, budget: defaultRateLimits.privacyRequests });
    if (!budget.ok) {
      const message = PRIVACY_FORM[language].failed.busy;
      return isForm
        ? back("busy")
        : Response.json({ message }, { status: 429, headers: { "retry-after": String(budget.retryAfterSeconds) } });
    }
  }

  const parsed = parsePrivacyRequest(input, language);
  if (!parsed.ok) return isForm ? back("invalid") : Response.json({ field: parsed.field, message: parsed.message }, { status: 400 });

  await privacyRequestStore().keep(parsed.request);
  // The request is kept whether or not the notice goes: a mail service down loses nothing.
  try {
    await notifyOwner(parsed.request, { mailer: mailerFromEnv(), inbox: process.env.PRIVACY_INBOX });
  } catch (error) {
    // No personal data in the log: the error carries the service's status only.
    console.error("The privacy notice could not be sent.", error instanceof Error ? error.message : "");
  }
  return isForm ? back("sent") : Response.json({ ok: true }, { status: 201 });
}
