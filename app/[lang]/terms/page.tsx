import { ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { TranslatedNote } from "@/components/legal/translated-note";
import { RichText } from "@/components/rich-text";
import { LEGAL } from "@/lib/i18n/copy/legal";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { terms } from "@/lib/legal/policy";

// `/terms`: what the registry
// does, written down. Plain words, the site's own voice, and no clause that promises
// something the product cannot keep. In Arabic too, where the English prevails.

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = LEGAL[language].terms.meta;
  return { title, description, alternates: alternatesOf(language, "/terms") };
}

export default async function TermsPage() {
  const language = await siteLanguage();
  const words = LEGAL[language].terms;
  return (
    <main className="doc-page">
      <header className="doc-page__head">
        <p className="eyebrow">
          <ScrollText aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede">
          <RichText
            text={words.lede}
            parts={{
              about: (text) => <Link href={linkPath(language, "/about")}>{text}</Link>,
              refunds: (text) => <Link href={linkPath(language, "/refunds")}>{text}</Link>,
              privacy: (text) => <Link href={linkPath(language, "/privacy")}>{text}</Link>,
            }}
          />
        </p>
        <TranslatedNote language={language} path="/terms" />
      </header>

      <ul className="doc-rules">
        {terms(language).map(({ title, text }) => (
          <li key={title} className="doc-rule">
            <h2 className="doc-rule__title">{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
