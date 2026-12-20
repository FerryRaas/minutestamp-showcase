import { Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { FlagDots } from "@/components/occasions/occasion-parts";
import { fill } from "@/lib/i18n/copy";
import { OCCASIONS } from "@/lib/i18n/copy/occasions";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { flagColours } from "@/lib/occasions/cached";
import { nationalDayName } from "@/lib/occasions/national-day-names";
import { countriesInWords } from "@/lib/occasions/page-copy";
import { countryPages, NATIONAL_DAYS_PATH, nationalDaysByMonth } from "@/lib/occasions/pages";

// `/national-days`: every national day of
// every country, by month and then by day, each opening its country's page. Built once,
// in each of the site's languages; a month's anchor is the same in all of them.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = OCCASIONS[language].national.meta;
  return { title, description, alternates: alternatesOf(language, NATIONAL_DAYS_PATH) };
}

/** `Jan`: a month on the chips above the list. Arabic's month names are short enough whole. */
function monthChip(name: string, language: SiteLanguage): string {
  return language === "en" ? name.slice(0, 3) : name;
}

export default async function NationalDaysPage() {
  const language = await siteLanguage();
  const words = OCCASIONS[language].national;
  const months = nationalDaysByMonth(language);
  const pages = countryPages();
  const colours = await flagColours(pages.map((page) => page.country));

  return (
    <main className="occasion-page">
      <header className="occasion-head">
        <p className="eyebrow">
          <Flag aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede occasion-head__lede">{fill(words.lede, { countries: countriesInWords(pages.length, language) })}</p>
        <nav className="national-months" aria-label={words.months}>
          {months.map((month) => (
            <a key={month.month} href={`#${month.anchor}`} className="chip chip--link">
              {monthChip(month.name, language)}
            </a>
          ))}
        </nav>
      </header>

      {months.map((month) => (
        <section key={month.month} id={month.anchor} className="occasion-section national-month" aria-labelledby={`${month.anchor}-title`}>
          <h2 id={`${month.anchor}-title`} className="doc-section__title">
            {month.name}
          </h2>
          <ul className="national-rows">
            {month.rows.map((row) => (
              <li key={row.occasion.id}>
                <Link href={linkPath(language, row.page.path)} className="national-row">
                  <span className="national-row__day tabular">{row.day}</span>
                  <span className="national-row__mark">
                    <FlagDots colours={colours[row.page.country] ?? []} />
                  </span>
                  <span className="national-row__country">{row.page.name[language]}</span>
                  <span className="national-row__name">{nationalDayName(row.occasion, language)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
