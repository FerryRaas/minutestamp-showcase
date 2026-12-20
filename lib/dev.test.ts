import { describe, expect, it } from "vitest";

import { devSurfacesAllowed } from "@/lib/dev";

describe("devSurfacesAllowed", () => {
  it("allows development, tests and Vercel Previews", () => {
    expect(devSurfacesAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(devSurfacesAllowed({ NODE_ENV: "test" })).toBe(true);
    expect(devSurfacesAllowed({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(true);
  });

  it("refuses production, and a production build run anywhere else", () => {
    expect(devSurfacesAllowed({ NODE_ENV: "production", VERCEL_ENV: "production" })).toBe(false);
    expect(devSurfacesAllowed({ NODE_ENV: "development", VERCEL_ENV: "production" })).toBe(false);
    expect(devSurfacesAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(devSurfacesAllowed({})).toBe(false);
  });

  // M7.8. The custom domain was attached to a branch, so Vercel called it a Preview and
  // /dev/certificates answered on minutestamp.com. What a deployment is for is said by the
  // address it answers at, not by the environment a host files it under.
  it("refuses a deployment that has a public home, whatever the environment says", () => {
    const preview = { NODE_ENV: "production", VERCEL_ENV: "preview" } as const;
    expect(devSurfacesAllowed({ ...preview, SITE_URL: "https://minutestamp.com" })).toBe(false);
    expect(devSurfacesAllowed({ NODE_ENV: "development", SITE_URL: "https://minutestamp.com" })).toBe(false);
  });

  it("still allows them where the site is only ever local", () => {
    expect(devSurfacesAllowed({ NODE_ENV: "development", SITE_URL: "http://localhost:3000" })).toBe(true);
    expect(devSurfacesAllowed({ NODE_ENV: "test", SITE_URL: "http://127.0.0.1:3000" })).toBe(true);
    expect(devSurfacesAllowed({ NODE_ENV: "production", VERCEL_ENV: "preview", SITE_URL: "" })).toBe(true);
  });
});
