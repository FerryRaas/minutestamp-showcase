"use client";

import { usePathname } from "next/navigation";

import { LanguageProvider } from "@/components/language";
import { ServerError } from "@/components/server-error";
import { LANGUAGE_TAG, SITE_LANGUAGE_DIRECTION } from "@/lib/i18n/languages";
import { splitLanguage } from "@/lib/i18n/paths";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

import "./globals.css";

// When the root layout itself fails, this replaces it, so it brings its own document,
// the stylesheet and the visitor's chosen look; the header and footer are what failed. The
// layout that failed is what knew the language, so it is read from the address.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { language } = splitLanguage(usePathname() ?? "/");
  return (
    <html lang={LANGUAGE_TAG[language]} dir={SITE_LANGUAGE_DIRECTION[language]} suppressHydrationWarning>
      <head>
        <title>MinuteStamp</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-fg antialiased">
        <LanguageProvider language={language}>
          <ServerError digest={error.digest} retry={retry} />
        </LanguageProvider>
      </body>
    </html>
  );
}
