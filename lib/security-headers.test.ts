import { describe, expect, it } from "vitest";

import nextConfig from "@/next.config";
import { SECURITY_HEADERS } from "@/lib/security-headers";

// 2026-10-12, from the owner's review of the live site: Strict-Transport-Security was the
// only security header it sent.
describe("the security headers", () => {
  const byKey = Object.fromEntries(SECURITY_HEADERS.map(({ key, value }) => [key, value]));

  it("keep the site out of another site's frame, the payment page with it", () => {
    expect(byKey["X-Frame-Options"]).toBe("DENY");
    expect(byKey["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
  });

  it("stop a browser guessing a file's type, and keep a private link's path from other sites", () => {
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff");
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("restrict nothing the checkout needs: no script policy, no permissions policy", () => {
    expect(byKey["Content-Security-Policy"]).not.toMatch(/script-src|default-src/);
    expect(Object.keys(byKey)).not.toContain("Permissions-Policy");
  });

  it("are sent on every path", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }]);
  });
});
