import { Stamp } from "lucide-react";
import { Suspense } from "react";

import { CommandBar } from "@/components/command-bar";
import { LocalLink } from "@/components/language";
import { LanguageMenu, SiteLanguageMenu } from "@/components/language-switch";
import {
  NavLinks,
  SiteNav,
  SiteSubnav,
  SubnavLinks,
} from "@/components/site-nav";
import { ThemeMenu } from "@/components/theme-switch";

// Navigation. The header lists only pages that exist. The temporary
// Archive link went, with the Archive page, into the home page. It stays on screen
// as the page scrolls, translucent over what passes beneath. On narrow screens it
// keeps to one row. The Claim a Minute button, inert and never wired, came out in
// M7.10: a minute is claimed from the minute, and every page that shows one says so there.
// The language switch ends the row at every width, never folded away.
export function SiteHeader() {
  return (
    <>
      <header className="site-header">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 min-[22.5rem]:gap-3 min-[22.5rem]:px-4 sm:gap-6">
          <LocalLink href="/" className="brand">
            <span className="brand__mark" aria-hidden="true">
              <Stamp size={16} strokeWidth={1.75} />
            </span>
            MinuteStamp
          </LocalLink>

          {/* Which page is current is request-time data; the links prerender unmarked. */}
          <Suspense fallback={<NavLinks pathname={null} />}>
            <SiteNav />
          </Suspense>

          <div className="ms-auto flex items-center gap-2">
            {/* The command bar's trigger: a field from tablet width, its icon on a phone. */}
            <CommandBar />
            {/* From tablet width; on a phone the footer carries the switch. */}
            <ThemeMenu />
            {/* The last thing in the row, on a phone too: the right of an English page, the left of an Arabic one. */}
            <Suspense fallback={<LanguageMenu pathname={null} />}>
              <SiteLanguageMenu />
            </Suspense>
          </div>
        </div>
      </header>
      {/* Below laptop width the other pages sit on a row of their own, which scrolls away (2026-10-04). */}
      <Suspense fallback={<SubnavLinks pathname={null} />}>
        <SiteSubnav />
      </Suspense>
    </>
  );
}
