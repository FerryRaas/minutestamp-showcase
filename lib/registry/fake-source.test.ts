import { describe, expect, it } from "vitest";

import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import { defaultOccasionsConfig } from "@/lib/occasions/catalogue";
import { addDays } from "@/lib/pricing/date";
import { createFakeClaimsSource } from "@/lib/registry/fake-source";
import { claimsSourceKind, type ClaimRecord } from "@/lib/registry/source";

describe("choosing the claims source", () => {
  it("uses fake claims only when switched on in development or test", () => {
    expect(claimsSourceKind({ NODE_ENV: "development", DEV_FAKE_CLAIMS: "on" })).toBe("fake");
    expect(claimsSourceKind({ NODE_ENV: "test", DEV_FAKE_CLAIMS: "on" })).toBe("fake");
    expect(claimsSourceKind({ NODE_ENV: "development" })).toBe("database");
    expect(claimsSourceKind({ NODE_ENV: "development", DEV_FAKE_CLAIMS: "true" })).toBe("database");
  });

  it("never uses fake claims in production, even if the switch is left on", () => {
    expect(claimsSourceKind({ NODE_ENV: "production", DEV_FAKE_CLAIMS: "on" })).toBe("database");
    expect(claimsSourceKind({ DEV_FAKE_CLAIMS: "on" })).toBe("database");
    expect(claimsSourceKind({ NODE_ENV: "production", VERCEL_ENV: "production", DEV_FAKE_CLAIMS: "on" })).toBe(
      "database",
    );
  });

  it("allows fake claims on a Vercel Preview when switched on, for testing link previews", () => {
    expect(claimsSourceKind({ NODE_ENV: "production", VERCEL_ENV: "preview", DEV_FAKE_CLAIMS: "on" })).toBe("fake");
    expect(claimsSourceKind({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe("database");
  });
});

describe("fake claims", () => {
  const source = createFakeClaimsSource();

  it("are the same on every load, so the grid does not flicker between reloads", async () => {
    expect(await source.heldMinutes("2027-03-14")).toEqual(await source.heldMinutes("2027-03-14"));
  });

  it("never hold one minute of a date twice", async () => {
    for (const date of ["2027-01-01", "2027-03-14", "1987-06-03"]) {
      const held = await source.heldMinutes(date);
      expect(new Set(held.map((minute) => minute.minuteIndex)).size).toBe(held.length);
    }
  });

  it("count only active claims, and agree with the day and month reads", async () => {
    const from = "2027-03-01";
    const to = "2027-03-31";
    const counts = await source.claimedCounts(from, to);

    for (let offset = 0; offset < 31; offset += 1) {
      const date = addDays(from, offset);
      const held = await source.heldMinutes(date);
      const active = held.filter((minute) => minute.status === "active").length;
      expect(await source.claimedCount(date)).toBe(active);
      expect(counts.get(date) ?? 0).toBe(active);
    }
  });

  it("leave some days empty and fill others", async () => {
    const counts: number[] = [];
    for (let offset = 0; offset < 31; offset += 1) {
      counts.push(await source.claimedCount(addDays("2027-03-01", offset)));
    }
    expect(counts.some((count) => count === 0)).toBe(true);
    expect(counts.some((count) => count > 0)).toBe(true);
  });

  it("find an active entry back from its registry number, and nothing else", async () => {
    const date = "2027-02-14";
    const held = await source.heldMinutes(date);
    const active = held.find((minute) => minute.status === "active");
    const pending = held.find((minute) => minute.status === "pending");
    expect(active).toBeDefined();

    const activeClaim = await source.heldClaim(date, active!.minuteIndex);
    expect(await source.entryByRegistryNumber(activeClaim!.registryNumber)).toEqual({
      date,
      minuteIndex: active!.minuteIndex,
      claim: activeClaim,
    });

    if (pending) {
      const pendingClaim = await source.heldClaim(date, pending.minuteIndex);
      expect(await source.entryByRegistryNumber(pendingClaim!.registryNumber)).toBeNull();
    }
    expect(await source.entryByRegistryNumber("MS-DEV-20270214-2400")).toBeNull();
    expect(await source.entryByRegistryNumber("MS-000342")).toBeNull();
  });

  it("carry occasions from the catalogue, and names and languages to try certificates with", async () => {
    const ids = new Set(
      [...defaultOccasionsConfig.dated, ...defaultOccasionsConfig.personal, ...defaultOccasionsConfig.buyerDated].map((occasion) => occasion.id),
    );
    const records: ClaimRecord[] = [];
    for (const date of ["2027-02-14", "2027-03-14", "2027-07-01", "2027-12-25", "1987-06-03"]) {
      for (const { minuteIndex } of await source.heldMinutes(date)) {
        const record = await source.heldClaim(date, minuteIndex);
        if (record !== null) records.push(record);
      }
    }

    for (const record of records) {
      expect(record.occasion === null || ids.has(record.occasion), String(record.occasion)).toBe(true);
      expect(CERTIFICATE_LANGUAGES).toContain(record.certificateLanguage);
    }
    const arabicScript = (record: ClaimRecord) => /\p{Script=Arabic}/u.test(record.displayName);
    expect(records.some((record) => record.occasion === "valentines-day")).toBe(true);
    expect(records.some((record) => record.occasion !== null && !record.occasion.startsWith("national-") && record.occasion !== "valentines-day")).toBe(true);
    expect(records.some((record) => arabicScript(record) && record.certificateLanguage === "ar")).toBe(true);
    expect(records.some((record) => arabicScript(record) && record.certificateLanguage === "en")).toBe(true);
    expect(records.some((record) => !arabicScript(record) && record.certificateLanguage === "ar")).toBe(false);
  });

  it("list recent entries newest first, active only, each one a real fake claim", async () => {
    const source = createFakeClaimsSource();
    const recent = await source.recentEntries(5);
    expect(recent).toHaveLength(5);
    expect(recent.map((entry) => entry.stampedAt)).toEqual([...recent.map((entry) => entry.stampedAt)].sort().reverse());
    for (const entry of recent) {
      const claim = await source.heldClaim(entry.date, entry.minuteIndex);
      expect(claim).toMatchObject({ status: "active", occasion: entry.occasion, stampedAt: entry.stampedAt });
    }
  });

  it("return a claim for exactly the held minutes", async () => {
    const date = "2027-02-14";
    const held = await source.heldMinutes(date);
    const heldIndexes = new Set(held.map((minute) => minute.minuteIndex));

    for (let minuteIndex = 0; minuteIndex < 1440; minuteIndex += 1) {
      const claim = await source.heldClaim(date, minuteIndex);
      expect(claim !== null).toBe(heldIndexes.has(minuteIndex));
    }
  });
});
