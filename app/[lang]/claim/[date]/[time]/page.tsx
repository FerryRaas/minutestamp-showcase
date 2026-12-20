import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ClaimFlow, ClaimSkeleton, type ClaimOccasion } from "@/components/claim/claim-flow";
import { occasionCoinPath } from "@/lib/certificate/emblem";
import { CERTIFICATE_LANGUAGE_NAMES, certificateLanguageFor, languageName, offeredCertificateLanguages } from "@/lib/certificate/languages";
import { isOccasionOffered } from "@/lib/certificate/themes/offered";
import { registryToday } from "@/lib/clock";
import { formatLongDate } from "@/lib/day/header";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { entryPath, formatNotation } from "@/lib/notation";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { chooserOccasions, defaultOccasionOn, occasionTitle } from "@/lib/occasions/resolve";
import { isClaimableDate } from "@/lib/pricing/price";
import { getHeldClaim } from "@/lib/registry/cached";
import { parseClockParam } from "@/lib/registry/params";

type ClaimRouteProps = { params: Promise<{ date: string; time: string }> };

// `/claim/2027-03-14/09:41`:
// steps 2 and 3 of the four, Personalize and Review, with no account asked for. Step 4 is
// the provider's checkout, which the Review step sends the buyer to. A minute that is taken
// or being claimed never reaches the form: its entry page has the answer.

export async function generateMetadata(): Promise<Metadata> {
  return { title: CLAIM[await siteLanguage()].meta.title, robots: { index: false, follow: false } };
}

export default function ClaimRoute({ params }: ClaimRouteProps) {
  return (
    <main className="claim-page">
      <Suspense fallback={<ClaimSkeleton />}>
        <Claim params={params} />
      </Suspense>
    </main>
  );
}

async function Claim({ params }: ClaimRouteProps) {
  const { date, time } = await params;
  const minuteIndex = parseClockParam(time);
  await connection();
  const today = registryToday();
  if (minuteIndex === null || !isClaimableDate(date, today)) notFound();

  const language = await siteLanguage();
  const held = await getHeldClaim(date, minuteIndex);
  if (held !== null) redirect(localePath(language, entryPath(date, minuteIndex)));

  const defaultOccasion = defaultOccasionOn(date);
  const occasions: ClaimOccasion[] = await Promise.all(
    // Only the occasions with a design; the claim refuses the rest too.
    chooserOccasions(date, defaultOccasionsConfig, isOccasionOffered).map(async (occasion) => ({
      id: occasion.id,
      name: occasionTitle(occasion, language),
      coin: await occasionCoinPath(occasion.id),
      isDefault: occasion.id === defaultOccasion?.id,
    })),
  );

  return (
    <ClaimFlow
      // A new minute is a new form, so a taken one's refusal never carries over.
      key={`${date}/${minuteIndex}`}
      date={date}
      minuteIndex={minuteIndex}
      today={today}
      notation={formatNotation(date, minuteIndex)}
      longDate={formatLongDate(date, language)}
      occasions={occasions}
      languages={offeredCertificateLanguages(language).map((id) => ({
        id,
        name: languageName(id, language),
        native: CERTIFICATE_LANGUAGE_NAMES[id].native,
      }))}
      // An Arabic page offers its certificate in Arabic first, still the buyer's to change.
      defaultLanguage={certificateLanguageFor(language)}
    />
  );
}
