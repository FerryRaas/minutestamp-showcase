import { ArrowRight } from "lucide-react";

import { Shortcut } from "@/components/command-bar";
import { LocalLink } from "@/components/language";
import { RichText } from "@/components/rich-text";
import { TodayLink } from "@/components/today-link";
import { FRAME } from "@/lib/i18n/copy/frame";
import { siteLanguage } from "@/lib/i18n/server";

// Also what a date outside the claimable range renders. In the site's
// look from M2c.5: the same words, a way to find a minute, and today's grid on the
// visitor's clock. In the address's language.
export default async function NotFound() {
  const words = FRAME[await siteLanguage()].notFound;
  return (
    <main className="lost">
      <p className="lost__code tabular">404</p>
      <h1 className="lost__title">{words.title}</h1>
      <p className="lost__text">{words.text}</p>
      <div className="lost__actions">
        <LocalLink href="/#find" className="btn-primary">
          {words.find}
          <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </LocalLink>
        <TodayLink className="btn-secondary">{words.grid}</TodayLink>
      </div>
      <p className="lost__hint">
        <RichText text={words.hint} parts={{ key: () => <Shortcut /> }} />
      </p>
    </main>
  );
}
