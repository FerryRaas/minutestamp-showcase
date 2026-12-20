// What the visit counter is told. Vercel Web Analytics records the
// address of every page viewed, and on this site some addresses are keys: the owner's queue
// and numbers pages are opened by theirs, and a registrant's receipt carries a private link.
// So the counter gets the page and never the key, nothing after `?` or `#`, and the owner's
// own pages not at all. Pure, so it can be tested; the browser calls it before each send.
// A page may also be in Arabic, under `/ar`: the same rules read its path without
// the language, and the language stays in what is counted.

import { localePath, splitLanguage } from "@/lib/i18n/paths";

/** Pages that are nobody's visit to count: the owner's, opened by a key in the address. */
const NOT_COUNTED = [/^\/moderation(\/|$)/, /^\/numbers(\/|$)/, /^\/dev(\/|$)/];

/** Pages whose last segment is a reference or a key: counted as the kind of page they are. */
const NAMED_BY_KIND: readonly (readonly [RegExp, string])[] = [
  [/^\/manage\/[^/]+$/, "/manage/[token]"],
  [/^\/checkout\/[^/]+$/, "/checkout/[transaction]"],
  [/^\/claim\/done\/[^/]+$/, "/claim/done/[claim]"],
];

/** The address to count a view under, or null when the view is not to be counted. */
export function analyticsUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const { language, path } = splitLanguage(url.pathname);
  if (NOT_COUNTED.some((page) => page.test(path))) return null;
  const named = NAMED_BY_KIND.find(([page]) => page.test(path));
  return `${url.origin}${localePath(language, named === undefined ? path : named[1])}`;
}
