import { NextRequest, type NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { registryToday } from "@/lib/clock";
import { linkPath } from "@/lib/i18n/paths";
import { isClaimableDate } from "@/lib/pricing/price";
import { config, proxy } from "@/proxy";

const SITE = "http://localhost:3000";

function run(path: string) {
  return proxy(new NextRequest(new URL(path, SITE)));
}

/** Where a page request was routed inside the app, or null when it was not. */
function routedTo(response: NextResponse): string | null {
  const target = response.headers.get("x-middleware-rewrite");
  return target === null ? null : target.replace(SITE, "");
}

/** Routed to its page, in `language`, with a 200. */
function expectPage(path: string, target: string) {
  const response = run(path);
  expect(response.status, path).toBe(200);
  expect(routedTo(response), path).toBe(target);
}

/** A real 404, rendered by the site's own page in the language of the address. */
function expectMissing(path: string, language = "en") {
  const response = run(path);
  expect(response.status, path).toBe(404);
  expect(routedTo(response), path).toBe(`/${language}/no-page`);
}

// Every page lives under app/[lang]. An English address carries no language and is
// routed to `en` unseen, so every address the site ever had still answers.
describe("the language of an address", () => {
  it("routes an English address to its page in English, query and all", () => {
    expectPage("/", "/en");
    expectPage("/about", "/en/about");
    expectPage("/day/2027-03-14", "/en/day/2027-03-14");
    expectPage("/checkout?_ptxn=txn_01", "/en/checkout?_ptxn=txn_01");
  });

  it("routes an Arabic address to its page in Arabic", () => {
    expectPage("/ar", "/ar");
  });

  it("sends a page not yet written in Arabic to its English page", () => {
    const response = run("/ar/moderation/key?x=1");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`${SITE}/moderation/key?x=1`);
  });

  it("gives English no address of its own", () => {
    for (const [path, target] of [["/en", "/"], ["/en/about", "/about"], ["/en/day/2027-03-14?x=1", "/day/2027-03-14?x=1"]]) {
      const response = run(path);
      expect(response.status, path).toBe(308);
      expect(response.headers.get("location"), path).toBe(`${SITE}${target}`);
    }
  });

  it("answers 404 for an address that is no page, in either language", () => {
    for (const path of ["/banana", "/about/more", "/404", "/no-page", "/day/2027-03-14/extra", "/dev/other", "/claim/2027-03-14"]) expectMissing(path);
    expectMissing("/ar/banana", "ar");
    expectMissing("/ar/day/banana", "ar");
  });
});

// Pages stream a 200 before they can call notFound(), so a real 404 for a date or time
// that cannot exist has to be decided here, before rendering.
describe("the day page proxy", () => {
  it("routes a claimable date to its page", () => {
    for (const date of ["2027-03-14", "1950-01-01", "2027-12-31"]) expectPage(`/day/${date}`, `/en/day/${date}`);
  });

  it("answers 404 for a date outside the range, or anything that is not a date", () => {
    for (const path of ["/day/2028-01-01", "/day/1949-12-31", "/day/2027-02-30", "/day/banana"]) expectMissing(path);
  });
});

describe("the entry page proxy", () => {
  it("routes a claimable date and a canonical time to its page", () => {
    expectPage("/minute/2027-03-14/09:41", "/en/minute/2027-03-14/09:41");
    expectPage("/minute/2027-03-14/09%3A41", "/en/minute/2027-03-14/09%3A41");
    expectPage("/minute/1950-01-01/00:00", "/en/minute/1950-01-01/00:00");
  });

  it("answers 404 for a bad date or any other spelling of the time", () => {
    for (const path of [
      "/minute/2028-01-01/09:41",
      "/minute/2027-02-30/09:41",
      "/minute/2027-03-14/24:00",
      "/minute/2027-03-14/9:41",
      "/minute/2027-03-14/0941",
    ]) {
      expectMissing(path);
    }
  });
});

// Settled: the grid moved to `/day`, and the Archive page into the home page.
describe("the addresses that only redirect", () => {
  it("sends /day to today's grid, in UTC when the visitor's zone is unknown", () => {
    const response = run("/day");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`${SITE}/day/${new Date().toISOString().slice(0, 10)}`);
  });

  // On the visitor's clock, from the zone the host reads off their address.
  it("sends /day to today in the visitor's zone when the host names it", () => {
    const zone = "Pacific/Kiritimati";
    const request = new NextRequest(new URL("/day", SITE), { headers: { "x-vercel-ip-timezone": zone } });
    // Kiritimati is fourteen hours ahead of UTC, so for most of every day its date differs.
    const zoneToday = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    // Past the end of the claimable range, the zone's today falls back to UTC's.
    const expected = isClaimableDate(zoneToday, registryToday()) ? zoneToday : new Date().toISOString().slice(0, 10);
    expect(proxy(request).headers.get("location")).toBe(`${SITE}/day/${expected}`);
    expect(proxy(new NextRequest(new URL("/day", SITE), { headers: { "x-vercel-ip-timezone": "Nowhere/Nothing" } })).headers.get("location")).toBe(
      `${SITE}/day/${new Date().toISOString().slice(0, 10)}`,
    );
  });

  it("keeps an Arabic visitor in Arabic where the page is written in it", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(run("/ar/day").headers.get("location")).toBe(`${SITE}${linkPath("ar", `/day/${today}`)}`);
    expect(run("/ar/archive").headers.get("location")).toBe(`${SITE}/ar`);
  });

  it("sends the Archive's old address to the minute, the day or home", () => {
    expect(run("/archive?date=1987-06-03&time=09:41").headers.get("location")).toBe(`${SITE}/minute/1987-06-03/09:41`);
    expect(run("/archive?date=2027-03-14").headers.get("location")).toBe(`${SITE}/day/2027-03-14`);
    expect(run("/archive").headers.get("location")).toBe(`${SITE}/`);
  });
});

// An occasion or a country the catalogue does not hold is a real 404 too.
describe("the occasion and country page proxy", () => {
  it("routes an occasion with a design and a country to its page", () => {
    expectPage("/occasions/valentines-day", "/en/occasions/valentines-day");
    expectPage("/occasions/wedding", "/en/occasions/wedding");
    expectPage("/national-days/saudi-arabia", "/en/national-days/saudi-arabia");
  });

  it("answers 404 for an occasion with no design, an unknown one, or an unknown country", () => {
    for (const path of ["/occasions/easter", "/occasions/banana", "/national-days/atlantis", "/national-days/valentines-day"]) {
      expectMissing(path);
    }
  });
});

describe("where the proxy runs", () => {
  // The matcher is a path pattern; read as a regular expression, it is the same test.
  const matches = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path);

  it("covers every page", () => {
    for (const path of ["/", "/ar", "/day/2027-03-14", "/ar/about", "/banana", "/iconic"]) expect(matches(path), path).toBe(true);
  });

  it("leaves alone what the framework, the API and the platform serve", () => {
    for (const path of ["/api/day/2027-03-14", "/_next/static/chunk.js", "/_vercel/insights/script.js", "/icon", "/apple-icon", "/favicon.ico", "/manifest.webmanifest", "/robots.txt", "/sitemap.xml"]) {
      expect(matches(path), path).toBe(false);
    }
  });
});

// 2026-10-09: the live site answers at its own address alone.
describe("another host serving the live site", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends a page there, in its language, query and all", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SITE_URL", "https://minutestamp.com");
    const response = proxy(new NextRequest("https://minutestamp.vercel.app/ar/about?x=1", { headers: { host: "minutestamp.vercel.app" } }));
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://minutestamp.com/ar/about?x=1");
  });

  it("routes the site's own host as before", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SITE_URL", "https://minutestamp.com");
    const response = proxy(new NextRequest("https://minutestamp.com/about", { headers: { host: "minutestamp.com" } }));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://minutestamp.com/en/about");
  });
});
