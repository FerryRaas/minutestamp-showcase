import { Suspense } from "react";

import { LocalLink } from "@/components/language";
import { LanguageMenu, SiteLanguageMenu } from "@/components/language-switch";
import { ThemeChoice } from "@/components/theme-switch";
import { FRAME } from "@/lib/i18n/copy/frame";
import { siteLanguage } from "@/lib/i18n/server";

// The footer of every page: the
// disclosure, the pages that exist (Privacy from M2d.2, About from M2e.2, Terms and Refunds
// from M7.4), the theme switch, which on a phone is the only one, and on a row of its own the
// languages as a menu.
export async function SiteFooter() {
  const words = FRAME[await siteLanguage()].footer;
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>{words.disclosure}</p>
        <nav aria-label={words.label} className="site-footer__links">
          <LocalLink href="/about">{words.about}</LocalLink>
          <LocalLink href="/terms">{words.terms}</LocalLink>
          <LocalLink href="/refunds">{words.refunds}</LocalLink>
          <LocalLink href="/privacy">{words.privacy}</LocalLink>
        </nav>
        <ThemeChoice />
      </div>
      {/* On a row of its own (2026-10-04): the languages as a menu, opening upward. Which page
          this is, to open it in another language, is request-time data. */}
      <div className="site-footer__inner site-footer__languages">
        <Suspense fallback={<LanguageMenu pathname={null} placement="up" />}>
          <SiteLanguageMenu placement="up" />
        </Suspense>
      </div>
    </footer>
  );
}
