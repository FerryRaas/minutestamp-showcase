import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, ViewTransition } from "react";

import { DayBody, DaySkeleton } from "@/components/day/day-view";
import { registryToday } from "@/lib/clock";
import { dayMetadata } from "@/lib/day/metadata";
import { OPEN_GRAPH_LOCALE } from "@/lib/i18n/languages";
import { alternatesOf } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { isClaimableDate } from "@/lib/pricing/price";
import { getDay } from "@/lib/registry/cached";
import { DAY_CARD_SIZE, dayCardModel, dayCardPath } from "@/lib/share/day-card";

type DayRouteProps = { params: Promise<{ date: string }> };

// `/day/2027-03-14`. Dates outside the claimable range never reach this page: proxy.ts
// answers them with a 404 first.

/** The date in the tab, and its grid as the link preview. */
export async function generateMetadata({ params }: DayRouteProps): Promise<Metadata> {
  const { date } = await params;
  // The count depends on today, as the header's does, and so does whether the
  // date is open at all; the page streams anyway.
  await connection();
  const today = registryToday();
  if (!isClaimableDate(date, today)) return {};
  const language = await siteLanguage();
  const day = await getDay(date);
  const copy = dayMetadata({ date, today, claimedCount: day.claimed_count, language });
  const card = dayCardModel(date, day, today, language);
  const image = { url: dayCardPath(card), alt: card.alt };

  return {
    title: copy.title,
    description: copy.description,
    alternates: alternatesOf(language, `/day/${date}`),
    openGraph: {
      type: "website",
      siteName: "MinuteStamp",
      locale: OPEN_GRAPH_LOCALE[language],
      url: copy.path,
      title: copy.title,
      description: copy.description,
      images: [{ ...image, ...DAY_CARD_SIZE, type: "image/png" }],
    },
    twitter: { card: "summary_large_image", title: copy.title, description: copy.description, images: [image] },
  };
}

export default function DayRoute({ params }: DayRouteProps) {
  return (
    <Suspense fallback={<DaySkeleton />}>
      <DateDay params={params} />
    </Suspense>
  );
}

async function DateDay({ params }: DayRouteProps) {
  const { date } = await params;
  await connection();
  // A different day cross-fades in the same place; the navigator above it stays still.
  return (
    <ViewTransition key={date} name="day-content" share="auto" enter="auto" default="none">
      <DayBody date={date} today={registryToday()} />
    </ViewTransition>
  );
}
