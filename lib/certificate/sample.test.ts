import { describe, expect, it } from "vitest";

import { parseSampleFile, sampleCertificatePath, sampleModel, samplesInEveryLanguage } from "@/lib/certificate/sample";

// The unnamed samples of the home page and of each occasion's page.
describe("a sample certificate", () => {
  it("has an address that carries the version of what is drawn, and reads back", () => {
    const item = { theme: "classic", language: "en" } as const;
    const path = sampleCertificatePath(item, "og");
    expect(path).toMatch(/^\/api\/sample-certificate\/classic\.en\.og\.[0-9a-f]{10}\.png$/);
    const file = path.split("/").pop() ?? "";
    expect(parseSampleFile(file)).toEqual({ item, format: "og", version: file.split(".")[3] });
    expect(parseSampleFile(sampleCertificatePath(item, "portrait").split("/").pop() ?? "")).toMatchObject({ format: "portrait" });
  });

  // A certificate can be issued in any configured language, so every sample can be
  // seen in each of them; a language that joins the list joins the switch.
  it("can be drawn in every configured language", () => {
    const samples = samplesInEveryLanguage("wedding");
    expect(samples.ar).toMatch(/\/wedding\.ar\.[0-9a-f]{10}\.png$/);
    expect(parseSampleFile(samples.ar.split("/").pop() ?? "")).toMatchObject({ item: { theme: "wedding", language: "ar" } });
    expect(sampleModel({ theme: "wedding", language: "ar" }).language).toBe("ar");
  });

  it("falls on its occasion's own day, the first from 2027, and stays there", () => {
    expect(sampleModel({ theme: "valentines-day", language: "en" }).date).toBe("2027-02-14");
    expect(sampleModel({ theme: "leap-day", language: "en" }).date).toBe("2028-02-29");
    expect(sampleModel({ theme: "national-sa-saudi-national-day", language: "ar" }).date).toBe("2027-09-23");
    expect(sampleModel({ theme: "wedding", language: "en" }).date).toBe("2027-03-14");
    expect(sampleModel({ theme: "ramadan", language: "en" }).date).toBe("2027-03-14");
  });

  it("is drawn in any theme the site offers, and nothing else", () => {
    for (const theme of ["halloween", "wedding", "ramadan", "national-ca-canada-day", "classic"]) {
      expect(parseSampleFile(`${theme}.en.0123456789.png`), theme).not.toBeNull();
    }
    for (const file of [
      "easter.en.0123456789.png",
      "national-xx-nothing.en.0123456789.png",
      "wedding.de.0123456789.png",
      "wedding.en.png",
      "wedding.en.instagram.0123456789.png",
    ]) {
      expect(parseSampleFile(file), file).toBeNull();
    }
  });
});
