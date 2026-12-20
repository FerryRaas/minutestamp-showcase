"use client";

import { Grid3x3, Info, Landmark, Sparkles, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { LocalLink, useLanguage } from "@/components/language";
import { TodayLink } from "@/components/today-link";
import { FRAME } from "@/lib/i18n/copy/frame";
import { pagePathOf } from "@/lib/i18n/paths";

// The header's links, each with its icon, the current page marked.
// On narrow screens the links show their icons alone. The
// wordmark leads home, so The Grid shows at every width, and the Archive link went with
// the Archive page into the home page.

type Item = {
  readonly href: string;
  readonly label: "grid" | "about" | "moments" | "occasions";
  readonly icon: LucideIcon;
  readonly isCurrent: (pathname: string) => boolean;
  /** Leads to today's grid on the visitor's clock, at `href` until the page knows it. */
  readonly today?: boolean;
  /** Shown from the width of a tablet; a phone's header is full, and its footer carries the link. */
  readonly wide?: boolean;
  /** Shown in the header from a laptop's width. Below it the pages follow on a row of their own (`SiteSubnav`). */
  readonly laptop?: boolean;
};

const ITEMS: readonly Item[] = [
  { href: "/day", label: "grid", icon: Grid3x3, isCurrent: (path) => path === "/day" || path.startsWith("/day/"), today: true },
  { href: "/moments", label: "moments", icon: Landmark, isCurrent: (path) => path === "/moments", laptop: true },
  { href: "/occasions", label: "occasions", icon: Sparkles, isCurrent: (path) => path === "/occasions" || path.startsWith("/occasions/"), laptop: true },
  { href: "/about", label: "about", icon: Info, isCurrent: (path) => path === "/about", laptop: true },
];

function NavItem({ item, current, showLabel = false }: { item: Item; current: boolean; showLabel?: boolean }) {
  const { href, label, icon: Icon, today } = item;
  const words = FRAME[useLanguage()].nav;
  const content = (
    <>
      <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
      {/* On a phone the icon stands alone, so the header keeps to one row. */}
      <span className={showLabel ? "whitespace-nowrap" : "sr-only whitespace-nowrap sm:not-sr-only"}>{words[label]}</span>
    </>
  );
  const marked = current ? "page" : undefined;
  return today ? (
    <TodayLink className="nav-link" aria-current={marked}>
      {content}
    </TodayLink>
  ) : (
    <LocalLink href={href} className="nav-link" aria-current={marked}>
      {content}
    </LocalLink>
  );
}

/** The links, marking the page at `pathname`, or none while the path is not yet known. */
export function NavLinks({ pathname }: { pathname: string | null }) {
  const page = pathname === null ? null : pagePathOf(pathname);
  return (
    <nav aria-label={FRAME[useLanguage()].nav.label}>
      <ul className="flex items-center gap-1">
        {ITEMS.map((item) => (
          <li key={item.href} className={item.laptop ? "hidden lg:block" : item.wide ? "hidden sm:block" : undefined}>
            <NavItem item={item} current={page !== null && item.isCurrent(page)} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The pages below the header on a phone and a tablet (2026-10-04): The Grid is in the header at every width. */
export function SubnavLinks({ pathname }: { pathname: string | null }) {
  const page = pathname === null ? null : pagePathOf(pathname);
  return (
    <nav aria-label={FRAME[useLanguage()].nav.pages} className="subnav">
      <ul>
        {ITEMS.filter((item) => item.laptop).map((item) => (
          <li key={item.href}>
            <NavItem item={item} current={page !== null && item.isCurrent(page)} showLabel />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteSubnav() {
  return <SubnavLinks pathname={usePathname()} />;
}

/**
 * The links with the current page marked. The path is only known at request time, so the
 * header renders this inside Suspense, prerendering `NavLinks` unmarked until it streams in.
 */
export function SiteNav() {
  return <NavLinks pathname={usePathname()} />;
}
