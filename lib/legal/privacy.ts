import { LEGAL } from "@/lib/i18n/copy/legal";
import type { SiteLanguage } from "@/lib/i18n/languages";
import { period, rulesIn, type Rule } from "@/lib/legal/policy";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { REVIEW_DAYS } from "@/lib/privacy/request";
import { defaultRetention } from "@/lib/privacy/retention";

// What the registry keeps, for how long, and who handles it on its behalf,
// and in each of the site's languages. The privacy page promised this
// before the registry opened. Every period is read from the configuration the daily sweep
// enforces (`lib/privacy/retention.ts`), so the page cannot promise a period the sweep does
// not keep. Not yet read by a lawyer; that review is on the build plan with the rest of the
// policy pages, and reads the English.

const { unpaidClaimDays, privacyRequestMonths, rateLimitHours } = defaultRetention;
const HOLD = defaultPricingConfig.lock.hold_minutes;

/** What the privacy page promises about names, before anything else. */
export function privacyRules(language: SiteLanguage = "en"): readonly Rule[] {
  return rulesIn(language, (words) => words.privacy.rules);
}

export function whatIsKept(language: SiteLanguage = "en"): readonly Rule[] {
  return rulesIn(language, (words) => words.privacy.kept.rules, {
    hold: period(language, "minutes", HOLD),
    unpaid: period(language, "days", unpaidClaimDays),
    months: period(language, "months", privacyRequestMonths),
    window: period(language, "hours", rateLimitHours),
  });
}

export function handledBy(language: SiteLanguage = "en"): readonly Rule[] {
  return rulesIn(language, (words) => words.privacy.handled.rules);
}

/** Law 25 asks that a transfer outside Quebec be said; each of these may hold data abroad. */
export function whereItIsHeld(language: SiteLanguage = "en"): string {
  return LEGAL[language].privacy.handled.held;
}

/** Within how long a request is acted on, `2 days`, as the page and its form say it. */
export function reviewPeriod(language: SiteLanguage = "en"): string {
  return period(language, "days", REVIEW_DAYS);
}
