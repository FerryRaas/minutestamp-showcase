import { Stamp } from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";

import { RelativeTime } from "@/components/home/relative-time";
import { LocalLink } from "@/components/language";
import { occasionCoinPath } from "@/lib/certificate/emblem";
import { STRIP_COUNT, STRIP_MINIMUM } from "@/lib/home/recent";
import { HOME } from "@/lib/i18n/copy/home";
import { siteLanguage } from "@/lib/i18n/server";
import { entryPath, formatNotation } from "@/lib/notation";
import { occasionById, occasionTitle } from "@/lib/occasions/resolve";
import { getRecentEntries } from "@/lib/registry/cached";
import type { RecentEntry } from "@/lib/registry/source";

/**
 * The strip of recent entries: the latest
 * entries drifting slowly sideways, each with its occasion, how long ago it was stamped, and
 * its name where the registrant chose to show it and a person approved it (invariant 9), the
 * minute alone otherwise. Review says so before anyone pays. It waits until the registry holds
 * `STRIP_MINIMUM` entries, and it shows no count of any kind (invariant 6). Still, it is
 * scrolled by hand under reduced motion, and stops while it is pointed at or focused.
 */
export async function RecentStrip() {
  await connection();
  const language = await siteLanguage();
  const words = HOME[language];
  const entries = await getRecentEntries(STRIP_COUNT);
  if (entries.length < STRIP_MINIMUM) return null;

  const occasions = [...new Set(entries.flatMap((entry) => (entry.occasion === null ? [] : [entry.occasion])))];
  const coins = new Map(await Promise.all(occasions.map(async (occasion) => [occasion, await occasionCoinPath(occasion)] as const)));

  function item(entry: RecentEntry, copy: boolean) {
    const occasion = entry.occasion === null ? null : occasionById(entry.occasion);
    const coin = entry.occasion === null ? null : (coins.get(entry.occasion) ?? null);
    return (
      <li key={`${copy ? "b" : "a"}|${entry.date}|${entry.minuteIndex}`} className="strip__entry">
        {coin !== null ? (
          <Image src={coin} alt="" width={22} height={22} unoptimized className="strip__coin" />
        ) : (
          <Stamp aria-hidden="true" size={15} strokeWidth={1.75} className="strip__stamp" />
        )}
        <LocalLink href={entryPath(entry.date, entry.minuteIndex)} className="strip__notation tabular" dir="ltr" tabIndex={copy ? -1 : undefined}>
          {formatNotation(entry.date, entry.minuteIndex)}
        </LocalLink>
        <span className="strip__what">{occasion === null ? words.showcase.classic : occasionTitle(occasion, language)}</span>
        {entry.name !== null && (
          <span className="strip__name" dir="auto">
            {entry.name}
          </span>
        )}
        <RelativeTime iso={entry.stampedAt} />
      </li>
    );
  }

  return (
    <section className="strip" aria-labelledby="strip-title">
      <h2 id="strip-title" className="strip__title">
        <span className="live-dot" aria-hidden="true" />
        {words.recent.title}
      </h2>
      <div className="strip__track">
        <ol className="strip__list">{entries.map((entry) => item(entry, false))}</ol>
        {/* The same entries again, so that the drift never shows a gap; hidden from a screen reader. */}
        <ol className="strip__list" aria-hidden="true">
          {entries.map((entry) => item(entry, true))}
        </ol>
      </div>
    </section>
  );
}
