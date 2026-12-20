import { Archive, EyeOff, Link2, MailQuestion, Server, ShieldCheck, Undo2 } from "lucide-react";
import type { Metadata } from "next";

import { TranslatedNote } from "@/components/legal/translated-note";
import { PrivacyRequestForm } from "@/components/privacy/request-form";
import { fill } from "@/lib/i18n/copy";
import { LEGAL } from "@/lib/i18n/copy/legal";
import { alternatesOf } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { handledBy, privacyRules, reviewPeriod, whatIsKept, whereItIsHeld } from "@/lib/legal/privacy";

// `/privacy`: what of a name the registry
// shows, that it shows nothing unless chosen, how a name is hidden, what cannot be
// recalled, and a form for requests. What else the registry keeps, for how long,
// and who handles it, which the page had promised before opening; the periods are the ones
// the daily sweep enforces (`lib/legal/privacy.ts`). A lawyer's review is still to come. In
// Arabic too, where the English prevails.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = LEGAL[language].privacy.meta;
  return { title, description, alternates: alternatesOf(language, "/privacy") };
}

/** Each rule's icon, in the order the rules are given. */
const ICONS = [ShieldCheck, EyeOff, Undo2, Link2] as const;

export default async function PrivacyPage() {
  const language = await siteLanguage();
  const words = LEGAL[language].privacy;
  const review = reviewPeriod(language);
  return (
    <main className="doc-page">
      <header className="doc-page__head">
        <p className="eyebrow">
          <ShieldCheck aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede">{words.lede}</p>
        <TranslatedNote language={language} path="/privacy" />
      </header>

      <ul className="doc-rules">
        {privacyRules(language).map(({ title, text }, index) => {
          const Icon = ICONS[index];
          return (
            <li key={title} className="doc-rule">
              <h2 className="doc-rule__title">
                <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
                {title}
              </h2>
              <p>{text}</p>
            </li>
          );
        })}
      </ul>

      <section id="request" className="doc-section" aria-labelledby="request-title">
        <h2 id="request-title" className="doc-section__title">
          <MailQuestion aria-hidden="true" size={18} strokeWidth={1.75} />
          {words.ask.title}
        </h2>
        <p className="doc-section__text">{fill(words.ask.text, { days: review })}</p>
        <PrivacyRequestForm reviewPeriod={review} />
      </section>

      <section id="kept" className="doc-section" aria-labelledby="kept-title">
        <h2 id="kept-title" className="doc-section__title">
          <Archive aria-hidden="true" size={18} strokeWidth={1.75} />
          {words.kept.title}
        </h2>
        <ul className="doc-rules">
          {whatIsKept(language).map(({ title, text }) => (
            <li key={title} className="doc-rule">
              <h3 className="doc-rule__title">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="handled-by" className="doc-section" aria-labelledby="handled-by-title">
        <h2 id="handled-by-title" className="doc-section__title">
          <Server aria-hidden="true" size={18} strokeWidth={1.75} />
          {words.handled.title}
        </h2>
        <ul className="doc-rules">
          {handledBy(language).map(({ title, text }) => (
            <li key={title} className="doc-rule">
              <h3 className="doc-rule__title">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <p className="doc-section__text">{whereItIsHeld(language)}</p>
      </section>
    </main>
  );
}
