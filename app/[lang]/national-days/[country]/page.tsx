import { Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AlsoMarked, NextOccurrence, OccasionHead, OccasionList, OccasionSection, OccasionYears } from "@/components/occasions/occasion-parts";
import { SampleCertificate } from "@/components/occasions/sample-certificate";
import { certificateLanguageFor } from "@/lib/certificate/languages";
import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { sampleCertificatePath, samplesInEveryLanguage } from "@/lib/certificate/sample";
import { fill, listComma } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import { MONTH_NAMES } from "@/lib/i18n/dates";
import { OPEN_GRAPH_LOCALE } from "@/lib/i18n/languages";
import { alternatesOf, linkPath, localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { flagColours } from "@/lib/occasions/cached";
import { nationalDayName } from "@/lib/occasions/national-day-names";
import { countryPageCopy } from "@/lib/occasions/page-copy";
import {
  countryPageBySlug,
  countryPages,
  monthOfOccasion,
  NATIONAL_DAYS_PATH,
  OCCASIONS_PATH,
  sameMonthCountries,
  shortWhen,
} from "@/lib/occasions/pages";

type CountryRouteProps = { params: Promise<{ country: string }> };

// `/national-days/saudi-arabia`: one page for
// each country, its national day first and the other days it marks after, the certificate in
// the colours of its flag with no flag drawn. proxy.ts answers an address
// with no country with a 404 before this renders. In each of the site's
// languages, at the same address in each.

export function generateStaticParams(): { country: string }[] {
  return countryPages().map((page) => ({ country: page.slug }));
}

export async function generateMetadata({ params }: CountryRouteProps): Promise<Metadata> {
  const page = countryPageBySlug((await params).country);
  if (page === null) return {};
  const language = await siteLanguage();
  const copy = countryPageCopy(page, language);
  const [day] = page.days;
  const path = localePath(language, page.path);
  const image = {
    url: sampleCertificatePath({ theme: day.id, language: certificateLanguageFor(language) }, "og"),
    alt: fill(OCCASIONS[language].page.sampleAlt, { name: `${nationalDayName(day, language)}${listComma(language)}${copy.heading}` }),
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

export default function CountryRoute({ params }: CountryRouteProps) {
  return (
    <main className="occasion-page">
      <Suspense fallback={null}>
        <CountryContent params={params} />
      </Suspense>
    </main>
  );
}

async function CountryContent({ params }: CountryRouteProps) {
  const page = countryPageBySlug((await params).country);
  if (page === null) notFound();
  const language = await siteLanguage();
  const words = OCCASIONS[language].page;
  const comma = listComma(language);
  const [day, ...also] = page.days;
  const dayName = nationalDayName(day, language);
  const copy = countryPageCopy(page, language);
  const neighbours = sameMonthCountries(page);
  const colours = await flagColours([page.country, ...neighbours.map((other) => other.country)]);
  const month = MONTH_NAMES[language][monthOfOccasion(day) - 1];

  return (
    <>
      <OccasionHead copy={copy} mark={{ colours: colours[page.country] ?? [] }} />

      <div className="occasion-body">
        <div className="occasion-body__next">
          <NextOccurrence occasion={day} />
        </div>
        <SampleCertificate name={`${dayName}${comma}${copy.heading}`} samples={samplesInEveryLanguage(day.id)} size={CERTIFICATE_SIZES.portrait} />
        <div className="occasion-body__more">
          {also.length > 0 && <AlsoMarked days={also} language={language} />}
          <OccasionYears occasion={day} name={also.length > 0 ? dayName : undefined} language={language} />
        </div>
      </div>

      {neighbours.length > 0 && (
        <OccasionSection id="neighbours-title" title={fill(words.alsoIn, { month })} icon={<Flag aria-hidden="true" size={18} strokeWidth={1.75} />}>
          <OccasionList
            label={fill(words.inMonth, { month })}
            links={neighbours.map((other) => ({
              path: linkPath(language, other.path),
              name: other.name[language],
              detail: `${nationalDayName(other.days[0], language)}${comma}${shortWhen(other.days[0], language)}`,
              mark: { colours: colours[other.country] ?? [] },
            }))}
          />
        </OccasionSection>
      )}

      <p className="doc-page__note">
        {words.free} <Link href={linkPath(language, NATIONAL_DAYS_PATH)}>{words.everyNationalDay}</Link>
        {" · "}
        <Link href={linkPath(language, OCCASIONS_PATH)}>{words.occasions}</Link>
      </p>
    </>
  );
}
