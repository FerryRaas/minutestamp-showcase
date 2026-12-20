"use client";

import { Flag, Grid2x2, Link2, Printer, Stamp } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";

import { useLanguage } from "@/components/language";
import {
  CERTIFICATE_LANGUAGE_NAMES,
  languageName,
  languagesInWords,
  type CertificateLanguage,
  offeredCertificateLanguages,
} from "@/lib/certificate/languages";
import { fill } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import { LANGUAGE_TAG } from "@/lib/i18n/languages";

// The certificate section: a list of occasions,
// each with its coin, switching an unnamed sample drawn by the site's own renderer. Since
// M2c.5 a switch shows the sample in each configured language, read from the list, so a
// language that joins it shows here too. At the owner's word, every sample opens
// in the page's language, and a line beneath says the buyer chooses the certificate's.

export type ShowcaseEntry = {
  readonly key: string;
  readonly name: string;
  readonly note: string | null;
  /** The occasion's coin image, or null for the classic certificate. */
  readonly coin: string | null;
  readonly national: boolean;
  /** The language the sample opens in: the page's, where the certificate is issued in it. */
  readonly language: CertificateLanguage;
  /** The portrait sample in each configured language. */
  readonly samples: Readonly<Record<CertificateLanguage, string>>;
};

export function CertificateShowcase({
  entries,
  first,
  size,
  children,
}: {
  entries: readonly ShowcaseEntry[];
  first: number;
  /** The portrait's size in pixels, which the server knows. */
  size: { readonly width: number; readonly height: number };
  /** What follows the list: the occasions not listed. */
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(first);
  // Once a visitor picks a language, every occasion shows in it; until then, the page's.
  const [chosenLanguage, setChosenLanguage] = useState<CertificateLanguage | null>(null);
  const siteLanguage = useLanguage();
  const words = HOME[siteLanguage].showcase;
  const entry = entries[selected] ?? entries[0];
  const language = chosenLanguage ?? entry.language;
  const named = languageName(language, siteLanguage);

  return (
    <div className="showcase">
      <div className="paper-stage">
        <div className="paper">
          <Image
            key={`${entry.key}.${language}`}
            src={entry.samples[language]}
            alt={fill(words.alt, { name: entry.name, language: named })}
            width={size.width}
            height={size.height}
            sizes="(min-width: 64rem) 400px, 80vw"
            className="paper__image"
          />
        </div>

        <div className="language-switch" role="group" aria-label={words.language}>
          {offeredCertificateLanguages(siteLanguage).map((code) => {
            const name = CERTIFICATE_LANGUAGE_NAMES[code];
            return (
              <button
                key={code}
                type="button"
                className="language-switch__option"
                aria-pressed={code === language}
                aria-label={languageName(code, siteLanguage)}
                onClick={() => setChosenLanguage(code)}
              >
                <span lang={LANGUAGE_TAG[code]} dir={name.direction}>
                  {name.native}
                </span>
              </button>
            );
          })}
        </div>

        <ul className="showcase__formats" aria-label={words.formats}>
          <li className="chip">
            <Printer aria-hidden="true" size={13} strokeWidth={1.75} />
            {words.portrait}
          </li>
          <li className="chip">
            <Grid2x2 aria-hidden="true" size={13} strokeWidth={1.75} />
            {words.square}
          </li>
          <li className="chip">
            <Link2 aria-hidden="true" size={13} strokeWidth={1.75} />
            {words.preview}
          </li>
        </ul>
        <p className="showcase__caption">{fill(words.caption, { name: entry.name, language: named })}</p>
        <p className="showcase__choice">{fill(words.choose, { languages: languagesInWords(undefined, siteLanguage) })}</p>
      </div>

      <div className="showcase__side">
        <ul className="showcase__list" aria-label={words.occasions}>
          {entries.map((item, index) => (
            <li key={item.key}>
              <button type="button" className="occasion-choice" aria-pressed={index === selected} onClick={() => setSelected(index)}>
                {item.coin !== null ? (
                  <Image src={item.coin} alt="" width={30} height={30} unoptimized className="occasion-choice__coin" />
                ) : (
                  <span className="occasion-choice__coin occasion-choice__coin--plain" aria-hidden="true">
                    {item.national ? <Flag size={14} strokeWidth={1.75} /> : <Stamp size={14} strokeWidth={1.75} />}
                  </span>
                )}
                <span className="occasion-choice__text">
                  {item.name}
                  {item.note !== null && <small>{item.note}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </div>
  );
}
