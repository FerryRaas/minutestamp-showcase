import { ArrowRight, CalendarDays, Flag, Heart, MoonStar, Stamp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { OccasionList, OccasionSection } from "@/components/occasions/occasion-parts";
import { fill } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { coinPaths } from "@/lib/occasions/cached";
import { countriesInWords } from "@/lib/occasions/page-copy";
import { countryPages, NATIONAL_DAYS_PATH, occasionPages, OCCASIONS_PATH, shortWhen, type OccasionGroup, type OccasionPage } from "@/lib/occasions/pages";

// `/occasions`: every occasion with a design,
// each opening its own page, and the way to the national days. Built once in
// each of the site's languages.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = OCCASIONS[language].index.meta;
  return { title, description, alternates: alternatesOf(language, OCCASIONS_PATH) };
}

const GROUPS: readonly { group: OccasionGroup; icon: typeof CalendarDays }[] = [
  { group: "year", icon: CalendarDays },
  { group: "calendar", icon: MoonStar },
  { group: "life", icon: Heart },
];

/** What a list shows beside an occasion: when it falls, or that its date is the visitor's. */
function detailOf(page: OccasionPage, language: SiteLanguage): string {
  if (page.occasion.kind === "dated") return shortWhen(page.occasion, language);
  const { detail } = OCCASIONS[language];
  return page.group === "calendar" ? detail.youChoose : detail.anyDate;
}

export default async function OccasionsPage() {
  const language = await siteLanguage();
  const words = OCCASIONS[language].index;
  const pages = occasionPages();
  const coins = await coinPaths(pages.map((page) => page.occasion.id));

  return (
    <main className="occasion-page">
      <header className="occasion-head">
        <p className="eyebrow">
          <Stamp aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede occasion-head__lede">{words.lede}</p>
      </header>

      {GROUPS.map(({ group, icon: Icon }) => {
        const { title, text } = words.groups[group];
        return (
          <OccasionSection key={group} id={`${group}-title`} title={title} text={text} icon={<Icon aria-hidden="true" size={18} strokeWidth={1.75} />}>
            <OccasionList
              label={title}
              links={pages
                .filter((page) => page.group === group)
                .map((page) => ({
                  path: linkPath(language, page.path),
                  name: page.occasion.names[language],
                  detail: detailOf(page, language),
                  mark: { coin: coins[page.occasion.id] ?? null },
                }))}
            />
          </OccasionSection>
        );
      })}

      <OccasionSection
        id="national-title"
        title={words.national.title}
        text={fill(words.national.text, { countries: countriesInWords(countryPages().length, language) })}
        icon={<Flag aria-hidden="true" size={18} strokeWidth={1.75} />}
      >
        <Link href={linkPath(language, NATIONAL_DAYS_PATH)} className="link-arrow occasion-section__more">
          {words.national.more}
          <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
        </Link>
      </OccasionSection>
    </main>
  );
}
