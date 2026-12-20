import { TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { database } from "@/db/client";
import { moderationKeyMatches } from "@/lib/claims/moderation";
import { formatDollars } from "@/lib/day/header";
import { funnelSince } from "@/lib/events/log";

// The one number that decides this product's future:
// paid claims against claims started. Counted on our own server, shown on the owner's page
// behind the same key as the queue. Never indexed, never linked to.

export const metadata: Metadata = {
  title: "Numbers",
  robots: { index: false, follow: false },
};

type NumbersProps = { params: Promise<{ key: string }> };

const WINDOWS = [1, 7, 30];

export default function NumbersRoute({ params }: NumbersProps) {
  return (
    <main className="doc-page">
      <Suspense fallback={<div className="claim-skeleton" aria-hidden="true" />}>
        <Numbers params={params} />
      </Suspense>
    </main>
  );
}

async function Numbers({ params }: NumbersProps) {
  const { key } = await params;
  await connection();
  if (!moderationKeyMatches(key)) notFound();

  const db = database();
  const windows = await Promise.all(WINDOWS.map((days) => funnelSince(db, { days })));
  const week = windows[1];

  return (
    <>
      <header className="doc-page__head">
        <p className="eyebrow">
          <TrendingUp aria-hidden="true" size={16} strokeWidth={1.75} />
          Numbers
        </p>
        <h1 className="doc-page__title">Claims started, and claims paid.</h1>
        <p className="doc-page__lede">
          Counted here, on this server, from the claim flow itself: no third party, no script in anyone&apos;s browser,
          and nothing about who. What is missing is how many people looked without starting; that needs a visitor
          counter, which is a decision of its own.
        </p>
      </header>

      <div className="schedule">
        <table>
          <thead>
            <tr>
              <th scope="col">Window</th>
              <th scope="col" className="schedule__number">Started</th>
              <th scope="col" className="schedule__number">Paid</th>
              <th scope="col" className="schedule__number">Of those started</th>
              <th scope="col" className="schedule__number">Taken</th>
            </tr>
          </thead>
          <tbody>
            {windows.map((funnel) => (
              <tr key={funnel.days}>
                <th scope="row">{funnel.days === 1 ? "Last 24 hours" : `Last ${funnel.days} days`}</th>
                <td className="schedule__number">{funnel.started}</td>
                <td className="schedule__number">{funnel.paid}</td>
                <td className="schedule__number">{funnel.started === 0 ? "—" : `${Math.round(funnel.conversion * 100)}%`}</td>
                <td className="schedule__number">{formatDollars(funnel.centsPaid)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="schedule__title">Where they came from, these seven days</h3>
      <div className="schedule">
        <table>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col" className="schedule__number">Claims started</th>
            </tr>
          </thead>
          <tbody>
            {week.sources.length === 0 ? (
              <tr>
                <th scope="row">Nothing yet</th>
                <td className="schedule__number">0</td>
              </tr>
            ) : (
              week.sources.map((source) => (
                <tr key={source.from}>
                  <th scope="row">{source.from === "none" ? "Typed in, or no referrer" : source.from}</th>
                  <td className="schedule__number">{source.started}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
