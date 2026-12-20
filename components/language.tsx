"use client";

import Link from "next/link";
import { createContext, use, useCallback, type ComponentProps, type ReactNode } from "react";

import { DEFAULT_SITE_LANGUAGE, type SiteLanguage } from "@/lib/i18n/languages";
import { linkPath } from "@/lib/i18n/paths";

// The page's language for client components, set once by the root layout, and the
// links that keep a visitor in it.

const LanguageContext = createContext<SiteLanguage>(DEFAULT_SITE_LANGUAGE);

export function LanguageProvider({ language, children }: { language: SiteLanguage; children: ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage(): SiteLanguage {
  return use(LanguageContext);
}

/** A path on this site as a link on this page gives it: in the page's language, where the page is written in it. */
export function useLocalPath(): (path: string) => string {
  const language = useLanguage();
  return useCallback((path: string) => linkPath(language, path), [language]);
}

/**
 * A link to a page of this site, in the language of the page it is on. `href` is the
 * English path, `/about`; on an Arabic page it leads to `/ar/about`. The owner's own pages
 * are in English alone, and a link to one leads there from any page.
 */
export function LocalLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const language = useLanguage();
  return <Link {...props} href={linkPath(language, href)} />;
}
