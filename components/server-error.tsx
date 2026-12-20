"use client";

import { ArrowRight, RotateCw } from "lucide-react";

import { useLanguage } from "@/components/language";
import { TodayLink } from "@/components/today-link";
import { FRAME } from "@/lib/i18n/copy/frame";

// A page that failed while it was being prepared, in the look of the
// 404 page: what happened, that nothing was recorded or changed, a way to try again and a way
// on. The reference is the digest the server logged the error under, so a visitor who writes
// in can be matched to it; the error's own words never reach the page.
export function ServerError({ digest, retry }: { digest: string | undefined; retry: () => void }) {
  const words = FRAME[useLanguage()].serverError;
  return (
    <main className="lost">
      <p className="lost__code tabular">500</p>
      <h1 className="lost__title">{words.title}</h1>
      <p className="lost__text">{words.text}</p>
      <div className="lost__actions">
        <button type="button" className="btn-primary" onClick={retry}>
          <RotateCw aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.retry}
        </button>
        <TodayLink className="btn-secondary">
          {words.grid}
          <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </TodayLink>
      </div>
      {digest === undefined ? null : (
        <p className="lost__reference">
          {words.reference} <code>{digest}</code>
        </p>
      )}
    </main>
  );
}
