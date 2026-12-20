import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { LanguageProvider } from "@/components/language";
import { LanguageSuggestion } from "@/components/language-switch";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VisitCounter } from "@/components/visit-counter";
import { FRAME } from "@/lib/i18n/copy/frame";
import { LANGUAGE_TAG, OPEN_GRAPH_LOCALE, SITE_LANGUAGE_DIRECTION, SITE_LANGUAGES } from "@/lib/i18n/languages";
import { siteLanguage } from "@/lib/i18n/server";
import { siteCardImage } from "@/lib/share/cached";
import { siteUrl } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

import "../globals.css";

// The root layout, once per language: every page sits under `app/[lang]`, which the
// proxy fills in. English addresses carry no language and are routed to `en` unseen.

// Geist for UI and body at 400/500/600 only, Geist Mono for numerals, times
// and the notation. The certificate serif is deliberately not loaded anywhere on
// the site.
const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Arabic is set in IBM Plex Sans Arabic beside these, declared in app/globals.css
// so that it holds the Arabic letters alone.

export function generateStaticParams() {
  return SITE_LANGUAGES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const image = await siteCardImage(language);
  const { description } = FRAME[language].site;
  return {
    metadataBase: siteUrl(),
    title: {
      default: "MinuteStamp",
      template: "%s · MinuteStamp",
    },
    description,
    // A page with no link preview of its own shows the site's. The icons come from
    // app/icon.ts, app/apple-icon.ts and app/manifest.ts.
    openGraph: {
      type: "website",
      siteName: "MinuteStamp",
      locale: OPEN_GRAPH_LOCALE[language],
      images: [{ ...image, type: "image/png" }],
    },
    twitter: { card: "summary_large_image", images: [{ url: image.url, alt: image.alt }] },
  };
}

// Both looks: the stylesheet sets the one in use.
export const viewport: Viewport = {
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = await siteLanguage();
  return (
    // The boot script may mark <html> with the visitor's look before React hydrates.
    <html
      lang={LANGUAGE_TAG[language]}
      dir={SITE_LANGUAGE_DIRECTION[language]}
      className={`${geist.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Before the first paint, so a chosen look never flashes the other. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-fg antialiased">
        <LanguageProvider language={language}>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
          {/* To a browser set to another of the site's languages; drawn in the browser alone. */}
          <Suspense fallback={null}>
            <LanguageSuggestion />
          </Suspense>
        </LanguageProvider>
        {/* Reads the address it counts, which is request-time data; it renders nothing. */}
        <Suspense fallback={null}>
          <VisitCounter />
        </Suspense>
      </body>
    </html>
  );
}
