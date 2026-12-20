import { NextResponse, type NextRequest } from "next/server";

import { registryToday, todayIn } from "@/lib/clock";
import { archiveRedirect } from "@/lib/home/finder";
import { isTranslated, linkPath, splitLanguage } from "@/lib/i18n/paths";
import { countryPageBySlug, occasionPageBySlug } from "@/lib/occasions/pages";
import { isClaimableDate } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import { parseClockParam } from "@/lib/registry/params";
import { otherHostRedirect } from "@/lib/site";

// Every page request passes through here.
//
// Each page lives under `app/[lang]`. An English address has no language of its
// own, so it is routed to `en` unseen, and every address it ever had still answers; an
// Arabic one is `/ar/…`. The owner's own pages are in English alone, so their Arabic
// address sends its visitor to the English page. Nothing here reads the browser's language:
// a link opens in the language it was shared in.
//
// Grid and entry pages stream their shell with a 200 before a page can call notFound(), so
// an address that cannot exist gets its real 404 here instead: a date or time that cannot
// exist, an occasion or a country the catalogue does not hold, and any
// path that is no page at all. The check is cheap: no database. Two addresses only
// redirect: `/day` to today's grid on the visitor's clock, from the zone the host
// reads off their address, and `/archive`, whose form became the home page's finder.
// Every answer here reads the clock, since the range grows a year each
// January and whether a date is open depends on the registry's today.

/** The zone Vercel reads from the visitor's address; absent elsewhere, which means UTC. */
const VISITOR_TIME_ZONE = "x-vercel-ip-timezone";

/** Pages whose address is their section and nothing more. */
const SINGLE: ReadonlySet<string> = new Set(["about", "moments", "occasions", "national-days", "terms", "privacy", "refunds", "checkout"]);

/** Sections whose page takes one key of its own, which the page itself checks. */
const KEYED: ReadonlySet<string> = new Set(["checkout", "manage", "moderation", "numbers"]);

/** Whether `path` is a page of the site, as far as can be told without the database. */
function exists(path: string, today: CalendarDate): boolean {
  if (path === "/") return true;
  const [section, ...rest] = path.slice(1).split("/");
  if (rest.length === 0) return SINGLE.has(section);
  if (rest.length === 1 && KEYED.has(section)) return true;
  const [first, second] = rest;
  switch (section) {
    case "occasions":
      return rest.length === 1 && occasionPageBySlug(first) !== null;
    case "national-days":
      return rest.length === 1 && countryPageBySlug(first) !== null;
    case "day":
      return rest.length === 1 && isClaimableDate(first, today);
    case "minute":
      return rest.length === 2 && isClaimableDate(first, today) && parseClockParam(second) !== null;
    // The claim checks its own minute; `done` is the page after paying.
    case "claim":
      return rest.length === 2;
    case "dev":
      return rest.length === 1 && first === "certificates";
    default:
      return false;
  }
}

function redirect(request: NextRequest, path: string, status: 307 | 308): NextResponse {
  return NextResponse.redirect(new URL(path, request.url), status);
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search, searchParams } = request.nextUrl;

  // The live site answers at its own address alone; any other host Vercel serves it at
  // sends the visitor there, path and query kept.
  const site = otherHostRedirect(request.headers.get("host"));
  if (site !== null) return NextResponse.redirect(new URL(`${pathname}${search}`, site), 308);

  // English has no address of its own: `/en/about` is `/about`.
  if (pathname === "/en" || pathname.startsWith("/en/")) return redirect(request, `${pathname.slice(3) || "/"}${search}`, 308);

  const { language, path } = splitLanguage(pathname);
  const today = registryToday();

  if (path === "/day") {
    const local = todayIn(request.headers.get(VISITOR_TIME_ZONE));
    const shown = isClaimableDate(local, today) ? local : todayIn(null);
    return redirect(request, linkPath(language, `/day/${shown}`), 307);
  }
  if (path === "/archive") return redirect(request, linkPath(language, archiveRedirect(searchParams, today)), 307);

  const routed = request.nextUrl.clone();
  if (!exists(path, today)) {
    routed.pathname = `/${language}/no-page`;
    return NextResponse.rewrite(routed, { status: 404 });
  }
  if (!isTranslated(language, path)) return redirect(request, `${path}${search}`, 307);
  routed.pathname = `/${language}${path === "/" ? "" : path}`;
  return NextResponse.rewrite(routed);
}

// Every page, and nothing the framework, the API or the platform serves: those have no
// language, and never pass through here.
export const config = {
  matcher: ["/((?!api/|_next/|_vercel/|icon$|apple-icon$|favicon\\.ico$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$).*)"],
};
