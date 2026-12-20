import { describe, expect, it } from "vitest";

import { otherHostRedirect, siteUrl } from "@/lib/site";

describe("the public origin", () => {
  it("is SITE_URL whenever it is set", () => {
    expect(siteUrl({ SITE_URL: "https://minutestamp.com", VERCEL_ENV: "preview", VERCEL_URL: "x.vercel.app" }).href).toBe(
      "https://minutestamp.com/",
    );
  });

  it("is the branch URL of a Vercel Preview, so previews point at the deployment being shared", () => {
    expect(
      siteUrl({ VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "minutestamp-git-main-team.vercel.app", VERCEL_URL: "minutestamp-abc123.vercel.app" }).href,
    ).toBe("https://minutestamp-git-main-team.vercel.app/");
    expect(siteUrl({ VERCEL_ENV: "preview", VERCEL_URL: "minutestamp-abc123.vercel.app" }).href).toBe(
      "https://minutestamp-abc123.vercel.app/",
    );
  });

  it("is the project's production domain on a Vercel Production deployment without SITE_URL", () => {
    expect(siteUrl({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "minutestamp.vercel.app" }).href).toBe(
      "https://minutestamp.vercel.app/",
    );
  });

  it("falls back to the local server in development", () => {
    expect(siteUrl({}).href).toBe("http://localhost:3000/");
  });
});

describe("the one address of the live site", () => {
  const live = { VERCEL_ENV: "production", SITE_URL: "https://minutestamp.com" };

  it("sends a production page asked for at any other host to the site's own", () => {
    expect(otherHostRedirect("minutestamp.vercel.app", live)?.href).toBe("https://minutestamp.com/");
    expect(otherHostRedirect("minutestamp-abc123-team.vercel.app", live)?.href).toBe("https://minutestamp.com/");
  });

  it("leaves the site's own host where it is, whatever its case or port", () => {
    expect(otherHostRedirect("minutestamp.com", live)).toBeNull();
    expect(otherHostRedirect("MinuteStamp.com:443", live)).toBeNull();
  });

  it("does nothing on a preview, in development, or without SITE_URL to say where to go", () => {
    expect(otherHostRedirect("minutestamp-git-main-team.vercel.app", { ...live, VERCEL_ENV: "preview" })).toBeNull();
    expect(otherHostRedirect("localhost:3000", {})).toBeNull();
    expect(otherHostRedirect("minutestamp.vercel.app", { VERCEL_ENV: "production" })).toBeNull();
    expect(otherHostRedirect(null, live)).toBeNull();
  });
});
