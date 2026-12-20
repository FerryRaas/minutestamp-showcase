import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/private-certificate/[file]/route";
import { certificateVersion, registrantCertificateFor } from "@/lib/certificate/model";
import { heldEntryOf, type ClaimLookup } from "@/lib/claims/lookup";

// Built before opening at the owner's word: the certificate that carries a withheld name
// answers only at its private address, only for an active entry whose name is withheld, and
// is kept by the registrant's browser alone.

const lookup = vi.hoisted(() => ({ claim: null as ClaimLookup | null }));

vi.mock("@/db/client", () => ({ database: () => ({}) }));
vi.mock("@/lib/claims/lookup", async (original) => ({
  ...(await original<typeof import("@/lib/claims/lookup")>()),
  claimById: async (_db: unknown, claimId: string) => (lookup.claim?.claimId === claimId ? lookup.claim : null),
}));

const id = "0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a";

const withheld: ClaimLookup = {
  claimId: id,
  registryNumber: "MS-000342",
  date: "2027-03-14",
  minuteIndex: 581,
  displayName: "M. Okafor",
  message: null,
  namePublic: false, messagePublic: false,
  anniversary: false,
  occasion: null,
  certificateLanguage: "en",
  siteLanguage: "en",
  isGift: false,
  giftFrom: null,
  moderation: "pending",
  isFirstOnDate: true,
  status: "active",
  priceCents: 800,
  currency: "USD",
  stampedAt: "2026-09-20T10:15:42.000Z",
  manageToken: "7b3c9d1e5f204a8cb6d2e1f0a9c8b7d6",
  providerRef: "txn_01",
  paymentStatus: "paid",
  buyerEmail: null,
};

const version = certificateVersion(registrantCertificateFor(heldEntryOf(withheld)));

function get(file: string) {
  return GET(new Request(`http://localhost:3000/api/private-certificate/${file}`), { params: Promise.resolve({ file }) });
}

beforeEach(() => {
  lookup.claim = withheld;
});

describe("GET /api/private-certificate/<claim id>.<version>.png", () => {
  it("draws the certificate with the withheld name, for the registrant's browser alone", async () => {
    const response = await get(`${id}.${version}.png`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe("private, max-age=31536000, immutable");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(response.headers.get("content-disposition")).toBe('inline; filename="MS-000342.png"');
  }, 60_000);

  it("keeps an old version only briefly, and draws the Instagram size too", async () => {
    const response = await get(`${id}.abc123def0.instagram.png`);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, max-age=300");
    expect(response.headers.get("content-disposition")).toBe('inline; filename="MS-000342-instagram.png"');
  }, 60_000);

  it("answers nothing for a name and message that are shown, an entry not active, or an address it does not know", async () => {
    // Only when the name and the message are both shown and approved is there no certificate of its own.
    lookup.claim = { ...withheld, namePublic: true, messagePublic: true, moderation: "approved" };
    expect((await get(`${id}.${version}.png`)).status).toBe(404);

    for (const status of ["pending", "refunded", "expired"]) {
      lookup.claim = { ...withheld, status };
      expect((await get(`${id}.${version}.png`)).status).toBe(404);
    }

    lookup.claim = withheld;
    for (const file of ["MS-000342.png", `${id}.${version}.og.png`, `0f8e7d6c-5b4a-4392-8170-000000000000.${version}.png`]) {
      const response = await get(file);
      expect(response.status).toBe(404);
      expect(response.headers.get("x-robots-tag")).toBe("noindex");
    }
  });
});
