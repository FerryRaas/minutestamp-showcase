import { fill, plural } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { LEGAL } from "@/lib/i18n/copy/legal";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { defaultPricingConfig } from "@/lib/pricing/config";

// The terms and the refund rule, in the site's own voice, and since
// M7.22 in each of its languages; the words are in lib/i18n/copy/legal.ts, and the English
// prevails.
//
// The refund rule is the owner's decision, recorded in the payments spec: in full
// whenever moderation refuses a name, on request within 48 hours of paying for any reason,
// and none after that. It is written once here because it is said in three places — the
// Review step, the receipt and /refunds — and three copies of a promise drift apart.
//
// Both pages say plainly that a lawyer has not read them yet (open question 7). Nothing
// here is a substitute for that reading; it is what the product already does, written down.

export const REFUND_WINDOW_HOURS = 48;

export type Rule = { readonly title: string; readonly text: string };

type LegalWords = (typeof LEGAL)["en"];
type Unit = keyof LegalWords["units"];

/** `48 hours`, `48 ساعة`: a period as the legal pages say it, the count's own form. */
export function period(language: SiteLanguage, unit: Unit, count: number): string {
  return plural(language, count, LEGAL[language].units[unit]);
}

/**
 * A page's rules in `language`, `pick`ed from its words, in the order English gives them and
 * with `values` in place. The order is English's, so no translation can reorder a promise.
 */
export function rulesIn<Key extends string>(
  language: SiteLanguage,
  pick: (words: LegalWords) => Readonly<Record<Key, Rule>>,
  values: Readonly<Record<string, string | number>> = {},
): readonly Rule[] {
  const rules = pick(LEGAL[language]);
  return (Object.keys(pick(LEGAL.en)) as Key[]).map((key) => {
    const { title, text } = rules[key];
    return { title: fill(title, values), text: fill(text, values) };
  });
}

/** The refund window, `48 hours`, as the refund rules and the page's description say it. */
export function refundWindow(language: SiteLanguage = "en"): string {
  return period(language, "hours", REFUND_WINDOW_HOURS);
}

export function refundRules(language: SiteLanguage = "en"): readonly Rule[] {
  return rulesIn(language, (words) => words.refunds.rules, { hours: refundWindow(language) });
}

/** The rule in one line, for a page that has room for one; in Arabic too. */
export function refundLine(language: SiteLanguage = "en"): string {
  return fill(CLAIM[language].refund, { hours: REFUND_WINDOW_HOURS });
}

const FIRST_YEAR = defaultPricingConfig.claimable_range.start.slice(0, 4);

export function terms(language: SiteLanguage = "en"): readonly Rule[] {
  return rulesIn(language, (words) => words.terms.rules, { firstYear: FIRST_YEAR });
}
