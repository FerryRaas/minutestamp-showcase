import { ArrowRight, Eye, EyeOff, KeyRound, Link2, Mail, MailX } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";

import { CertificatePanel } from "@/components/claim/certificate-panel";
import { GiftCardPanel } from "@/components/claim/gift-card-panel";
import { database } from "@/db/client";
import { claims } from "@/db/schema";
import { claimByManageToken } from "@/lib/claims/lookup";
import { RichText } from "@/components/rich-text";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { ANNIVERSARY } from "@/lib/i18n/copy/anniversary";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { entryPath, formatNotation } from "@/lib/notation";
import { entryTag, tagsForClaimOn } from "@/lib/registry/tags";
import { eq } from "drizzle-orm";

// The private page of one entry, named only in its receipt: the
// promise of M2d, that a registrant can hide their name, or show it, at any time and at
// once. The link is the key, so the page is never indexed and never linked to from the site.

export async function generateMetadata(): Promise<Metadata> {
  return { title: CLAIM[await siteLanguage()].meta.manage, robots: { index: false, follow: false } };
}

type ManageProps = { params: Promise<{ token: string }> };

const TOKEN = /^[0-9a-f]{32}$/;

export default function ManageRoute({ params }: ManageProps) {
  return (
    <main className="claim-page">
      <Suspense fallback={<div className="claim-skeleton" aria-hidden="true" />}>
        <Manage params={params} />
      </Suspense>
    </main>
  );
}

async function Manage({ params }: ManageProps) {
  const { token } = await params;
  await connection();
  if (!TOKEN.test(token)) notFound();

  const entry = await claimByManageToken(database(), token);
  if (entry === null || entry.status !== "active") notFound();

  async function setNamePublic(form: FormData): Promise<void> {
    "use server";
    if (entry === null) return;
    const shown = form.get("shown") === "yes";
    await database().update(claims).set({ namePublic: shown }).where(eq(claims.id, entry.claimId));
    // The entry page, the grid's popover and the certificate all change with it.
    for (const tag of tagsForClaimOn(entry.date)) revalidateTag(tag, { expire: 0 });
    revalidateTag(entryTag(entry.registryNumber), { expire: 0 });
  }

  // The line beside the name, its own choice, which only a shown name can have. The
  // certificate carries it whatever this says.
  async function setMessagePublic(form: FormData): Promise<void> {
    "use server";
    if (entry === null || !entry.namePublic) return;
    await database()
      .update(claims)
      .set({ messagePublic: form.get("shown") === "yes" })
      .where(eq(claims.id, entry.claimId));
    for (const tag of tagsForClaimOn(entry.date)) revalidateTag(tag, { expire: 0 });
    revalidateTag(entryTag(entry.registryNumber), { expire: 0 });
  }

  // The yearly note, off at once from here, and on again if wanted. Nothing is public in it.
  async function setAnniversary(form: FormData): Promise<void> {
    "use server";
    if (entry === null) return;
    await database()
      .update(claims)
      .set({ anniversaryOptIn: form.get("send") === "yes" })
      .where(eq(claims.id, entry.claimId));
  }

  const language = await siteLanguage();
  const words = CLAIM[language].manage;
  const note = ANNIVERSARY[language].manage;
  const minute = localePath(language, entryPath(entry.date, entry.minuteIndex));
  const notation = formatNotation(entry.date, entry.minuteIndex);

  return (
    <div className="done">
      <p className="eyebrow">
        <KeyRound aria-hidden="true" size={16} strokeWidth={1.75} />
        {fill(CLAIM[language].done.eyebrow, { number: entry.registryNumber })}
      </p>
      <h1 className="claim__title">{words.title}</h1>
      <p className="claim__lede tabular">{notation}</p>
      <p className="claim__note">
        {fill(words.note, { time: notation.split(" · ")[1], date: formatLongDate(entry.date, language), name: entry.displayName })}
      </p>

      <form action={setNamePublic} className="manage__choice">
        <p className="manage__state">
          {entry.namePublic ? (
            <>
              <Eye aria-hidden="true" size={16} strokeWidth={1.75} />
              {words.shown}
            </>
          ) : (
            <>
              <EyeOff aria-hidden="true" size={16} strokeWidth={1.75} />
              <span>
                <RichText text={words.withheld} parts={{ b: (text) => <b>{text}</b> }} />
              </span>
            </>
          )}
        </p>
        <input type="hidden" name="shown" value={entry.namePublic ? "no" : "yes"} />
        <button type="submit" className={entry.namePublic ? "btn-secondary" : "btn-primary"}>
          {entry.namePublic ? words.hide : words.show}
        </button>
      </form>

      {entry.namePublic && entry.message !== null && (
        <form action={setMessagePublic} className="manage__choice">
          <p className="manage__state">
            {entry.messagePublic ? <Eye aria-hidden="true" size={16} strokeWidth={1.75} /> : <EyeOff aria-hidden="true" size={16} strokeWidth={1.75} />}
            {entry.messagePublic ? words.messageShown : words.messageHidden}
          </p>
          <input type="hidden" name="shown" value={entry.messagePublic ? "no" : "yes"} />
          <button type="submit" className={entry.messagePublic ? "btn-secondary" : "btn-primary"}>
            {entry.messagePublic ? words.hideMessage : words.showMessageButton}
          </button>
        </form>
      )}

      <form action={setAnniversary} className="manage__choice">
        <p className="manage__state">
          {entry.anniversary ? <Mail aria-hidden="true" size={16} strokeWidth={1.75} /> : <MailX aria-hidden="true" size={16} strokeWidth={1.75} />}
          {entry.anniversary ? note.on : note.off}
        </p>
        <input type="hidden" name="send" value={entry.anniversary ? "no" : "yes"} />
        <button type="submit" className="btn-secondary">
          {entry.anniversary ? note.stop : note.start}
        </button>
      </form>

      <p className="claim__note">{words.reach}</p>

      <div className="claim__actions">
        <a href={minute} className="btn-secondary">
          {words.seePage}
          <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </a>
      </div>

      {/* The certificate the receipt points to, which carries a withheld name. */}
      <CertificatePanel claim={entry} />

      {/* A gift's card waits here too, for as long as the link is kept. */}
      {entry.isGift && <GiftCardPanel claim={entry} />}

      <p className="claim__note manage__keep">
        <Link2 aria-hidden="true" size={15} strokeWidth={1.75} />
        {words.keep}
      </p>
    </div>
  );
}
