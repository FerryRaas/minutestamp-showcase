import { CalendarDays, Clapperboard, Flag, FlaskConical, Rocket, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { MomentCard, pricedAvailable } from "@/components/moments/moment-card";
import { RichText } from "@/components/rich-text";
import { MOMENTS_PAGE } from "@/lib/i18n/copy/moments";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { MOMENT_GROUPS, type MomentGroup } from "@/lib/moments/moments";

// `/moments`: minutes worth exploring, in five
// groups since 2026-10-04 (space, firsts, science, sport and culture, the calendar). Each links
// to its minute, which is a minute like any other in the registry: free until someone claims
// it, and then entered under their name. A moment being claimed or entered leaves the page.
// The header prerenders; the lists wait for the registry.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = MOMENTS_PAGE[language].meta;
  return { title, description, alternates: alternatesOf(language, "/moments") };
}

const ICONS = { space: Rocket, firsts: Flag, science: FlaskConical, culture: Clapperboard, calendar: CalendarDays } as const;

export default async function MomentsPage() {
  const language = await siteLanguage();
  const words = MOMENTS_PAGE[language];
  return (
    <main className="moments-page">
      <header className="doc-page__head">
        <p className="eyebrow">
          <Sparkles aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede">
          <RichText text={words.lede} parts={{ find: (text) => <Link href={linkPath(language, "/#find")}>{text}</Link> }} />
        </p>
        <p className="doc-page__lede">
          {words.history.text} {words.calendar.text}
        </p>
      </header>

      <Suspense fallback={<div className="claim-skeleton" aria-hidden="true" />}>
        <Groups />
      </Suspense>
    </main>
  );
}

async function Groups() {
  const language = await siteLanguage();
  const words = MOMENTS_PAGE[language];
  const free = await pricedAvailable();
  if (free.length === 0) {
    return (
      <p className="doc-section__text">
        <RichText text={words.allTaken} parts={{ find: (text) => <Link href={linkPath(language, "/#find")}>{text}</Link> }} />
      </p>
    );
  }
  return (
    <>
      {MOMENT_GROUPS.map((group) => {
        const items = free.filter(({ moment }) => moment.group === group).sort((a, b) => a.moment.date.localeCompare(b.moment.date) || a.moment.clock.localeCompare(b.moment.clock));
        if (items.length === 0) return null;
        const Icon = ICONS[group];
        return (
          <section key={group} className="moments-group" aria-labelledby={`${group}-title`}>
            <h2 id={`${group}-title`} className="doc-section__title">
              <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
              {groupTitle(words, group)}
            </h2>
            <ul className="moments">
              {items.map((item) => (
                <MomentCard key={item.moment.id} {...item} showSource />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function groupTitle(words: (typeof MOMENTS_PAGE)["en"], group: MomentGroup): string {
  return group === "calendar" ? words.calendar.title : words.groups[group];
}
