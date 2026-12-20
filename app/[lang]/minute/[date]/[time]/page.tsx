import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { EntrySkeleton, EntryView, type EntryOccasion } from "@/components/minute/entry-view";
import { occasionCoinPath } from "@/lib/certificate/emblem";
import { certificateLanguageFor } from "@/lib/certificate/languages";
import {
  CERTIFICATE_SIZES,
  certificateFor,
  certificatePath,
  certificateVersion,
  minuteCardPath,
} from "@/lib/certificate/model";
import { registryToday } from "@/lib/clock";
import { dateBandLabel } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { ENTRY } from "@/lib/i18n/copy/entry";
import { OPEN_GRAPH_LOCALE } from "@/lib/i18n/languages";
import { alternatesOf, pagePathOf } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { firstEntryHook, minuteMetadata } from "@/lib/minute/copy";
import { momentAt } from "@/lib/moments/moments";
import { pagePathFor } from "@/lib/occasions/pages";
import { defaultOccasionOn, occasionById, occasionTitle } from "@/lib/occasions/resolve";
import { daysBetween } from "@/lib/pricing/date";
import { isClaimableDate } from "@/lib/pricing/price";
import { getDay, getHeldClaim } from "@/lib/registry/cached";
import { parseClockParam } from "@/lib/registry/params";
import { composeMinuteView } from "@/lib/registry/read";

type EntryRouteProps = { params: Promise<{ date: string; time: string }> };

// `/minute/2027-03-14/09:41`, the canonical shareable page.
// proxy.ts answers impossible dates and times with a 404 before this renders.

export async function generateMetadata({ params }: EntryRouteProps): Promise<Metadata> {
  const { date, time } = await params;
  const minuteIndex = parseClockParam(time);
  // Whether the date is open depends on today.
  await connection();
  if (minuteIndex === null || !isClaimableDate(date, registryToday())) return {};

  const language = await siteLanguage();
  const words = ENTRY[language].meta;
  const claim = await getHeldClaim(date, minuteIndex);
  const copy = minuteMetadata(date, minuteIndex, claim, language);

  // An entry previews as its certificate, in its own language; a minute with no entry as its
  // card, in the page's.
  const image =
    claim !== null && claim.status === "active"
      ? {
          url: certificatePath(
            claim.registryNumber,
            "og",
            certificateVersion(certificateFor({ date, minuteIndex, claim })),
          ),
          alt: fill(words.certificateAlt, { number: claim.registryNumber, title: copy.title }),
        }
      : { url: minuteCardPath(date, minuteIndex, certificateLanguageFor(language)), alt: fill(words.cardAlt, { title: copy.title }) };

  return {
    title: copy.title,
    description: copy.description,
    alternates: alternatesOf(language, pagePathOf(copy.path)),
    // Settled: only a claimed entry is indexed. Previews work either way.
    robots: copy.indexable ? undefined : { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: "MinuteStamp",
      locale: OPEN_GRAPH_LOCALE[language],
      url: copy.path,
      title: copy.title,
      description: copy.description,
      images: [{ ...image, ...CERTIFICATE_SIZES.og, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: copy.title,
      description: copy.description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export default function EntryRoute({ params }: EntryRouteProps) {
  return (
    <main className="entry-page">
      <Suspense fallback={<EntrySkeleton />}>
        <Entry params={params} />
      </Suspense>
    </main>
  );
}

async function Entry({ params }: EntryRouteProps) {
  const { date, time } = await params;
  const minuteIndex = parseClockParam(time);
  await connection();
  const today = registryToday();
  if (minuteIndex === null || !isClaimableDate(date, today)) notFound();

  const language = await siteLanguage();
  const [claim, day] = await Promise.all([getHeldClaim(date, minuteIndex), getDay(date)]);
  const view = composeMinuteView(date, minuteIndex, claim, today);
  // Only a past date's free minute can be its first entry.
  const past = view.status === "available" && daysBetween(today, date) < 0;
  const hook = past ? firstEntryHook({ date, claimedCount: day.claimed_count, today, language }) : null;

  // The entry's own occasion; a minute with no entry shows its date's default, as its card does.
  const occasionId = view.status === "claimed" ? view.entry.occasion : (defaultOccasionOn(date)?.id ?? null);
  const known = occasionId === null ? null : occasionById(occasionId);
  const occasion: EntryOccasion | null =
    occasionId === null || known === null
      ? null
      : { name: occasionTitle(known, language), coin: await occasionCoinPath(occasionId), path: pagePathFor(occasionId) };

  return (
    <EntryView
      view={view}
      hook={hook}
      statuses={day.cells.map((cell) => cell.status)}
      occasion={occasion}
      bandLabel={dateBandLabel(date, language)}
      moment={momentAt(date, minuteIndex)}
      language={language}
      today={today}
    />
  );
}
