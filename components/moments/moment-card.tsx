import { ArrowUpRight, Clock } from "lucide-react";
import { connection } from "next/server";

import { LocalLink } from "@/components/language";
import { registryToday } from "@/lib/clock";
import { formatDollars } from "@/lib/day/header";
import { MOMENTS_PAGE } from "@/lib/i18n/copy/moments";
import { siteLanguage } from "@/lib/i18n/server";
import { statusLabel } from "@/lib/minute/copy";
import { availableMoments } from "@/lib/moments/available";
import { momentMinute, momentWords, type Moment } from "@/lib/moments/moments";
import { entryPath, formatNotation } from "@/lib/notation";
import { price } from "@/lib/pricing/price";

// One moment, as the home page and `/moments` show it: its minute in
// the notation, what it is known for, whose clock it is on, and its price. Only moments still
// free are listed (2026-10-04), so a card says so and needs no word on whether it is taken.

export type PricedMoment = { readonly moment: Moment; readonly amount: string };

/** The moments still free, each with the price it has today. Reads the registry, and so waits for the request. */
export async function pricedAvailable(pick: (available: readonly Moment[]) => readonly Moment[] = (all) => all): Promise<PricedMoment[]> {
  await connection();
  const today = registryToday();
  const moments = pick(await availableMoments());
  return moments.map((moment) => ({ moment, amount: formatDollars(price(moment.date, momentMinute(moment), today).cents) }));
}

export async function MomentCard({ moment, amount, showSource = false }: PricedMoment & { showSource?: boolean }) {
  const minuteIndex = momentMinute(moment);
  const language = await siteLanguage();
  const words = momentWords(moment, language);
  return (
    <li className="moment">
      <LocalLink href={entryPath(moment.date, minuteIndex)} className="moment__link">
        <span className="moment__notation tabular" dir="ltr">
          {formatNotation(moment.date, minuteIndex)}
        </span>
        <span className="moment__title">
          {words.title}
          <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.75} className="moment__arrow" />
        </span>
        <span className="moment__line">{words.line}</span>
        {words.clockNote !== null && (
          <span className="moment__clock">
            <Clock aria-hidden="true" size={13} strokeWidth={1.75} />
            {words.clockNote}
          </span>
        )}
        <span className="moment__status">
          <span className="status-dot" data-status="available" aria-hidden="true" />
          {statusLabel("available", language)}
          <b className="tabular" dir="ltr">
            {amount}
          </b>
        </span>
      </LocalLink>
      {showSource && moment.source !== null && (
        <a className="moment__source" href={moment.source} rel="noreferrer" target="_blank">
          {MOMENTS_PAGE[language].source}
        </a>
      )}
    </li>
  );
}
