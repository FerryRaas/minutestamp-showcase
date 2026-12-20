import { describe, expect, it, vi } from "vitest";

import { paymentProviderFromEnv } from "@/lib/payments/config";
import { FAKE_SIGNATURE_HEADER, createFakePaymentProvider, signFakeDelivery } from "@/lib/payments/fake";

// The provider the claim flow is built against until a real one is chosen. It moves no
// money, so the one thing that matters is that it can never serve a deployment where money
// is real, and that a delivery it did not sign is never acted on.

const site = new URL("https://minutestamp.example");
const provider = createFakePaymentProvider({ secret: "test-secret", site, reference: () => "fake_1" });

const delivery = (body: unknown, secret = "test-secret") => {
  const text = JSON.stringify(body);
  return { body: text, headers: { [FAKE_SIGNATURE_HEADER]: signFakeDelivery(text, secret) } };
};

const paid = { kind: "paid", provider_ref: "fake_1", reference: "claim-1", amount_cents: 700, currency: "USD", buyer_email: "buyer@example.com" };

describe("the fake payment provider", () => {
  it("sends the buyer to a checkout of our own, under its reference", async () => {
    expect(await provider.createCheckout({ reference: "claim-1", amountCents: 700, currency: "USD", description: "A minute", successUrl: "", cancelUrl: "", language: "en" })).toEqual({
      providerRef: "fake_1",
      url: "https://minutestamp.example/checkout/fake_1",
    });
  });

  it("reads a delivery it signed", async () => {
    expect(await provider.readEvent(delivery(paid))).toMatchObject({
      kind: "paid",
      providerRef: "fake_1",
      reference: "claim-1",
      amountCents: 700,
      currency: "USD",
      buyerEmail: "buyer@example.com",
    });
  });

  it("refuses a delivery signed with another secret, rather than acting on it", async () => {
    await expect(provider.readEvent(delivery(paid, "another-secret"))).rejects.toThrow(/signature/);
  });

  it("ignores a delivery that is not ours, and one that says nothing to act on", async () => {
    expect(await provider.readEvent({ body: JSON.stringify(paid), headers: {} })).toBeNull();
    expect(await provider.readEvent(delivery({ ...paid, kind: "poked" }))).toBeNull();
    expect(await provider.readEvent(delivery({ ...paid, amount_cents: "700" }))).toBeNull();
  });
});

describe("choosing the provider", () => {
  it("refuses to serve production with a provider that moves no money", () => {
    expect(() => paymentProviderFromEnv({ VERCEL_ENV: "production" })).toThrow(/production/);
  });

  it("asks a deployed preview for a secret of its own", () => {
    expect(() => paymentProviderFromEnv({ VERCEL_ENV: "preview" })).toThrow(/FAKE_PAYMENTS_SECRET/);
    expect(paymentProviderFromEnv({ VERCEL_ENV: "preview", FAKE_PAYMENTS_SECRET: "s", SITE_URL: site.href }).name).toBe("fake");
  });

  it("serves a local machine with no configuration at all", () => {
    expect(paymentProviderFromEnv({}).name).toBe("fake");
  });

  it("refuses a provider that is not built yet, rather than guess", () => {
    expect(() => paymentProviderFromEnv({ PAYMENTS_PROVIDER: "stripe" })).toThrow(/stripe/);
  });
});

describe("the claims route", () => {
  it("refuses what is not a claim, naming the field to fix", async () => {
    vi.stubEnv("DEV_FAKE_CLAIMS", "on");
    const { POST } = await import("@/app/api/claims/route");
    const response = await POST(new Request("https://minutestamp.example/api/claims", { method: "POST", body: JSON.stringify({ date: "1492-01-01" }) }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ field: "date" });
    vi.unstubAllEnvs();
  });

  it("says plainly that a deployment of generated claims takes none", async () => {
    vi.stubEnv("DEV_FAKE_CLAIMS", "on");
    const { POST } = await import("@/app/api/claims/route");
    const body = JSON.stringify({ date: "2027-03-14", minute_index: 581, display_name: "M. Okafor" });
    const response = await POST(new Request("https://minutestamp.example/api/claims", { method: "POST", body }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("generated claims") });
    vi.unstubAllEnvs();
  });
});

describe("a deployment with no provider configured", () => {
  it("says so plainly, rather than failing bare", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("DATABASE_URL", "postgres://example/db");
    const { POST } = await import("@/app/api/claims/route");
    const body = JSON.stringify({ date: "2027-03-14", minute_index: 581, display_name: "M. Okafor" });
    const response = await POST(new Request("https://minutestamp.example/api/claims", { method: "POST", body }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("not set up") });
    vi.unstubAllEnvs();
  });
});
