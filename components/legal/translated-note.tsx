import { Languages } from "lucide-react";

import { RichText } from "@/components/rich-text";
import { LEGAL } from "@/lib/i18n/copy/legal";
import { DEFAULT_SITE_LANGUAGE, type SiteLanguage } from "@/lib/i18n/languages";

// The line at the top of a legal page in any language but English:
// the page is a translation, and where it differs from the English
// text, the English prevails. It links to that text, which is the page at `path`.

export function TranslatedNote({ language, path }: { language: SiteLanguage; path: string }) {
  if (language === DEFAULT_SITE_LANGUAGE) return null;
  return (
    <p className="doc-page__translated">
      <Languages aria-hidden="true" size={16} strokeWidth={1.75} />
      <span>
        <RichText
          text={LEGAL[language].translated}
          parts={{
            // Another root layout: a plain link, and a whole page load, as the switch makes.
            english: (text) => (
              <a href={path} hrefLang={DEFAULT_SITE_LANGUAGE}>
                {text}
              </a>
            ),
          }}
        />
      </span>
    </p>
  );
}
