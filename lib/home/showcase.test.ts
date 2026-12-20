import { describe, expect, it } from "vitest";

import { sampleModel } from "@/lib/certificate/sample";
import { SHOWCASE, showcaseName, showcaseNote } from "@/lib/home/showcase";

// `/`, The certificate: samples drawn by the site's own renderer,
// printed without a name (settled).
describe("the home page's certificate samples", () => {
  it("leave out any one country's national day, the line beneath them naming them all (2026-10-04)", () => {
    expect(SHOWCASE.some((item) => item.theme.startsWith("national-"))).toBe(false);
  });

  it("are printed without a name", () => {
    for (const item of SHOWCASE) expect(sampleModel({ ...item, language: "en" }).displayName).toBeNull();
  });

  it("name each occasion as the catalogue does", () => {
    const wedding = SHOWCASE.find((item) => item.theme === "wedding");
    const classic = SHOWCASE.find((item) => item.theme === "classic");
    expect(wedding && showcaseName(wedding)).toBe("A wedding");
    expect(wedding && showcaseNote(wedding)).toBeNull();
    expect(classic && showcaseName(classic)).toBe("Classic");
    expect(classic && showcaseNote(classic)).toBe("No occasion");
  });
});
