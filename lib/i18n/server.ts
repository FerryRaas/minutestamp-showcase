import { notFound } from "next/navigation";
import { lang } from "next/root-params";

import { isSiteLanguage, type SiteLanguage } from "@/lib/i18n/languages";

// The language of the page being rendered, for any server component or page. Every
// page sits under `app/[lang]`, which the proxy fills in: English addresses are routed to
// `en` unseen, Arabic ones are `/ar/…` already. Client components read it from
// LanguageProvider instead, which the root layout sets.

export async function siteLanguage(): Promise<SiteLanguage> {
  const value = await lang();
  if (!isSiteLanguage(value)) notFound();
  return value;
}
