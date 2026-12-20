import { Undo2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { TranslatedNote } from "@/components/legal/translated-note";
import { RichText } from "@/components/rich-text";
import { fill } from "@/lib/i18n/copy";
import { LEGAL } from "@/lib/i18n/copy/legal";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { refundRules, refundWindow } from "@/lib/legal/policy";

// `/refunds`, the owner's decision written down: in full whenever
// a name is refused, on request within 48 hours, and none after that. In Arabic too since
// M7.22, where the English prevails.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = LEGAL[language].refunds.meta;
  return {
    title,
    description: fill(description, { hours: refundWindow(language) }),
    alternates: alternatesOf(language, "/refunds"),
  };
}

export default async function RefundsPage() {
  const language = await siteLanguage();
  const words = LEGAL[language].refunds;
  return (
    <main className="doc-page">
      <header className="doc-page__head">
        <p className="eyebrow">
          <Undo2 aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede">{words.lede}</p>
        <TranslatedNote language={language} path="/refunds" />
      </header>

      <ul className="doc-rules">
        {refundRules(language).map(({ title, text }) => (
          <li key={title} className="doc-rule">
            <h2 className="doc-rule__title">{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>

      <section className="doc-section" aria-labelledby="asking-title">
        <h2 id="asking-title" className="doc-section__title">
          {words.asking.title}
        </h2>
        <p className="doc-section__text">
          <RichText
            text={words.asking.reply}
            parts={{ privacy: (text) => <Link href={linkPath(language, "/privacy#request")}>{text}</Link> }}
          />
        </p>
        <p className="doc-section__text">{words.asking.bank}</p>
      </section>
    </main>
  );
}
