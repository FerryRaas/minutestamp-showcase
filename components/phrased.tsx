import { Fragment, type ReactNode } from "react";

import { hanFormsOfLanguage, lineBreaks } from "@/lib/certificate/text/han";
import type { SiteLanguage } from "@/lib/i18n/languages";

// A heading in Chinese or Japanese, broken only between its words. Neither spaces its
// words apart, so a browser breaks a heading wherever a line fills, inside a word as readily as
// between two: `登记那件事发 / 生的那一分钟`. Here the heading offers a break only at the
// boundaries of its words, found on the server as the certificate finds them, never before a
// closing mark nor after an opening one, and keeps every other pair of characters together; a
// word too wide for its line still breaks. Any other language is left as it is.

export function Phrased({ text, language }: { text: string; language: SiteLanguage }): ReactNode {
  const forms = hanFormsOfLanguage(language);
  if (forms === undefined) return text;
  const offsets = [...lineBreaks(text, forms)].filter(([, kind]) => kind === "word").map(([offset]) => offset);
  if (offsets.length === 0) return text;
  const words = [0, ...offsets].map((start, index) => text.slice(start, offsets[index] ?? text.length));
  return (
    <span className="phrased">
      {words.map((word, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {word}
        </Fragment>
      ))}
    </span>
  );
}
