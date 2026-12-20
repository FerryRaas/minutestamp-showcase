import { Check, ShieldCheck, X } from "lucide-react";
import type { Metadata } from "next";
import { revalidateTag } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { database } from "@/db/client";
import { decideOnName, moderationKeyMatches, moderationQueue } from "@/lib/claims/moderation";
import { logEvent } from "@/lib/events/log";
import { isSiteLanguage, LANGUAGE_NAMES_IN_ENGLISH } from "@/lib/i18n/languages";
import { entryTag, tagsForClaimOn } from "@/lib/registry/tags";

// The queue of names waiting to be read. There are no
// accounts until M4, so the address is the key: /moderation/<MODERATION_KEY>. Without that
// set, the page does not exist. It is never indexed and never linked to.

export const metadata: Metadata = {
  title: "Names waiting",
  robots: { index: false, follow: false },
};

type ModerationProps = { params: Promise<{ key: string }> };

/** `French`: a language as the owner reads it, from its code; an unknown code as it is. */
function inEnglish(code: string): string {
  return isSiteLanguage(code) ? LANGUAGE_NAMES_IN_ENGLISH[code] : code;
}

export default function ModerationRoute({ params }: ModerationProps) {
  return (
    <main className="doc-page">
      <Suspense fallback={<div className="claim-skeleton" aria-hidden="true" />}>
        <Queue params={params} />
      </Suspense>
    </main>
  );
}

async function Queue({ params }: ModerationProps) {
  const { key } = await params;
  await connection();
  if (!moderationKeyMatches(key)) notFound();

  const waiting = await moderationQueue(database());

  async function decide(form: FormData): Promise<void> {
    "use server";
    const claimId = String(form.get("claim"));
    const decision = form.get("decision") === "refuse" ? "refuse" : "approve";
    const result = await decideOnName(database(), { claimId, decision });
    if (!result.ok) return;

    await logEvent(database(), { kind: decision === "approve" ? "name.approved" : "name.refused", minuteIndex: result.minuteIndex, payload: { date: result.date } });

    // The entry page, the grid and the certificate all read the decision.
    for (const tag of tagsForClaimOn(result.date)) revalidateTag(tag, { expire: 0 });
    revalidateTag(entryTag(result.registryNumber), { expire: 0 });
  }

  return (
    <>
      <header className="doc-page__head">
        <p className="eyebrow">
          <ShieldCheck aria-hidden="true" size={16} strokeWidth={1.75} />
          Moderation
        </p>
        <h1 className="doc-page__title">{waiting.length === 0 ? "Nothing is waiting." : `${waiting.length} waiting to be read`}</h1>
        <p className="doc-page__lede">
          A name shows on its entry only once it is approved. Refusing one takes the entry back out of the registry,
          which frees its minute; the charge has to be returned in the provider&apos;s own dashboard.
        </p>
      </header>

      <ul className="queue">
        {waiting.map((item) => (
          <li key={item.claimId} className="queue__item">
            <div className="queue__what">
              <a href={item.path} className="queue__notation tabular">
                {item.notation}
              </a>
              <p className="queue__name" dir="auto">
                {item.displayName}
              </p>
              {item.message !== null && (
                <p className="queue__message" dir="auto">
                  “{item.message}”
                </p>
              )}
              <p className="queue__meta tabular">
                {item.registryNumber} · certificate {inEnglish(item.certificateLanguage)} · typed on the {inEnglish(item.siteLanguage)} page
                {item.stampedAt === null ? "" : ` · ${item.stampedAt.slice(0, 16).replace("T", " ")} UTC`}
              </p>
              {/* Refusing owes this buyer their money back, and the refund is made by hand
                  in the provider's dashboard. This is how it is found there. */}
              {item.paymentRef !== null && <p className="queue__meta tabular">{item.paymentRef}</p>}
            </div>
            <div className="queue__decide">
              <form action={decide}>
                <input type="hidden" name="claim" value={item.claimId} />
                <input type="hidden" name="decision" value="approve" />
                <button type="submit" className="btn-primary">
                  <Check aria-hidden="true" size={16} strokeWidth={1.75} />
                  Approve
                </button>
              </form>
              <form action={decide}>
                <input type="hidden" name="claim" value={item.claimId} />
                <input type="hidden" name="decision" value="refuse" />
                <button type="submit" className="btn-secondary">
                  <X aria-hidden="true" size={16} strokeWidth={1.75} />
                  Refuse, and refund
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
