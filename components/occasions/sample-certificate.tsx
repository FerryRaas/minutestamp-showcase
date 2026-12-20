"use client";

import Image from "next/image";
import { useState } from "react";

import { useLanguage } from "@/components/language";
import {
  CERTIFICATE_LANGUAGE_NAMES,
  certificateLanguageFor,
  languageName,
  type CertificateLanguage,
  offeredCertificateLanguages,
} from "@/lib/certificate/languages";
import { fill } from "@/lib/i18n/copy";
import { HOME } from "@/lib/i18n/copy/home";
import { LANGUAGE_TAG } from "@/lib/i18n/languages";

// An occasion's certificate on its page: the unnamed sample the
// site's own renderer draws, in each configured language, as the home page shows it. It
// opens in the page's own language where a certificate is issued in it.

export function SampleCertificate({
  name,
  samples,
  size,
}: {
  name: string;
  samples: Readonly<Record<CertificateLanguage, string>>;
  /** The portrait's size in pixels, which the server knows. */
  size: { readonly width: number; readonly height: number };
}) {
  const siteLanguage = useLanguage();
  const words = HOME[siteLanguage].showcase;
  const [language, setLanguage] = useState<CertificateLanguage>(certificateLanguageFor(siteLanguage));
  const shownIn = languageName(language, siteLanguage);

  return (
    <figure className="occasion-sample">
      <div className="paper-stage">
        <div className="paper">
          <Image
            key={language}
            src={samples[language]}
            alt={fill(words.alt, { name, language: shownIn })}
            width={size.width}
            height={size.height}
            sizes="(min-width: 64rem) 400px, 80vw"
            className="paper__image"
            preload
          />
        </div>

        <div className="language-switch" role="group" aria-label={words.language}>
          {offeredCertificateLanguages(siteLanguage).map((code) => {
            const names = CERTIFICATE_LANGUAGE_NAMES[code];
            return (
              <button
                key={code}
                type="button"
                className="language-switch__option"
                aria-pressed={code === language}
                aria-label={languageName(code, siteLanguage)}
                onClick={() => setLanguage(code)}
              >
                <span lang={LANGUAGE_TAG[code]} dir={names.direction}>
                  {names.native}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <figcaption className="showcase__caption">{fill(words.caption, { name, language: shownIn })}</figcaption>
    </figure>
  );
}
