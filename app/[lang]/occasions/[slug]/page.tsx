import { CalendarDays, Heart, MoonStar } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ChooseTheDate, NextOccurrence, OccasionHead, OccasionList, OccasionSection, OccasionYears } from "@/components/occasions/occasion-parts";
import { SampleCertificate } from "@/components/occasions/sample-certificate";
import { certificateLanguageFor } from "@/lib/certificate/languages";
import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { sampleCertificatePath, samplesInEveryLanguage } from "@/lib/certificate/sample";
import { fill } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import { OPEN_GRAPH_LOCALE } from "@/lib/i18n/languages";
import { alternatesOf, linkPath, localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { coinPaths } from "@/lib/occasions/cached";
import { occasionPageCopy } from "@/lib/occasions/page-copy";
import { NATIONAL_DAYS_PATH, nearbyOccasionPages, occasionPageBySlug, occasionPages, OCCASIONS_PATH, shortWhen } from "@/lib/occasions/pages";

type OccasionRouteProps = { params: Promise<{ slug: string }> };

// `/occasions/valentines-day`: one page for
// each occasion that has a design, built once. Its next date, a minute's price and the years
// open stream in, since they depend on today. proxy.ts answers an address with no occasion
// with a 404 before this renders. In each of the site's languages, its link
// preview the sample certificate in the page's own.

export function generateStaticParams(): { slug: string }[] {
  return occasionPages().map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: OccasionRouteProps): Promise<Metadata> {
  const page = occasionPageBySlug((await params).slug);
  if (page === null) return {};
  const language = await siteLanguage();
  const copy = occasionPageCopy(page, language);
  const path = localePath(language, page.path);
  const image = {
    url: sampleCertificatePath({ theme: page.occasion.id, language: certificateLanguageFor(language) }, "og"),
    alt: fill(OCCASIONS[language].page.sampleAlt, { name: copy.heading }),
  };
  return {
    title: copy.title,
    description: copy.description,
    alternates: alternatesOf(language, page.path),
    openGraph: {
      type: "website",
      siteName: "MinuteStamp",
      locale: OPEN_GRAPH_LOCALE[language],
      url: path,
      title: copy.title,
      description: copy.description,
      images: [{ ...image, ...CERTIFICATE_SIZES.og, type: "image/png" }],
    },
    twitter: { card: "summary_large_image", title: copy.title, description: copy.description, images: [image] },
  };
}

const NEARBY_ICONS = { year: CalendarDays, calendar: MoonStar, life: Heart } as const;

export default function OccasionRoute({ params }: OccasionRouteProps) {
  return (
    <main className="occasion-page">
      <Suspense fallback={null}>
        <OccasionContent params={params} />
      </Suspense>
    </main>
  );
}

async function OccasionContent({ params }: OccasionRouteProps) {
  const page = occasionPageBySlug((await params).slug);
  if (page === null) notFound();
  const language = await siteLanguage();
  const words = OCCASIONS[language];
  const { occasion } = page;
  const copy = occasionPageCopy(page, language);
  const nearby = nearbyOccasionPages(page);
  const coins = await coinPaths([occasion.id, ...nearby.map((other) => other.occasion.id)]);
  const title = words.page.nearby[page.group];
  const Icon = NEARBY_ICONS[page.group];

  return (
    <>
      <OccasionHead copy={copy} mark={{ coin: coins[occasion.id] ?? null }} />

      <div className="occasion-body">
        <div className="occasion-body__next">
          {occasion.kind === "dated" ? (
            <NextOccurrence occasion={occasion} />
          ) : (
            <ChooseTheDate note={words.page.chooseNote[occasion.kind === "personal" ? "personal" : "calendar"]} language={language} />
          )}
        </div>
        <SampleCertificate name={occasion.names[language]} samples={samplesInEveryLanguage(occasion.id)} size={CERTIFICATE_SIZES.portrait} />
        {occasion.kind === "dated" && (
          <div className="occasion-body__more">
            <OccasionYears occasion={occasion} language={language} />
          </div>
        )}
      </div>

      <OccasionSection id="nearby-title" title={title} icon={<Icon aria-hidden="true" size={18} strokeWidth={1.75} />}>
        <OccasionList
          label={title}
          links={nearby.map((other) => ({
            path: linkPath(language, other.path),
            name: other.occasion.names[language],
            detail:
              other.occasion.kind === "dated"
                ? shortWhen(other.occasion, language)
                : other.group === "calendar"
                  ? words.detail.youChoose
                  : words.detail.anyDate,
            mark: { coin: coins[other.occasion.id] ?? null },
          }))}
        />
      </OccasionSection>

      <p className="doc-page__note">
        {words.page.free} <Link href={linkPath(language, OCCASIONS_PATH)}>{words.page.everyOccasion}</Link>
        {" · "}
        <Link href={linkPath(language, NATIONAL_DAYS_PATH)}>{words.page.nationalDays}</Link>
      </p>
    </>
  );
}
