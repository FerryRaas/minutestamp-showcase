import { describe, expect, it } from "vitest";

import { fakePaymentSecret, paddleBrowserConfig, paymentProviderFromEnv } from "@/lib/payments/config";

// Which provider a deployment gets, and what it refuses to start without. The rules
// here exist because both ways of getting this wrong are silent. A stand-in in production
// would take no money and say a minute was paid for; Paddle on sandbox keys in production
// would charge nobody and look exactly like success.

const PADDLE = {
  PAYMENTS_PROVIDER: "paddle",
  PADDLE_API_KEY: "pdl_apikey_01",
  PADDLE_PRODUCT_ID: "pro_01",
  PADDLE_WEBHOOK_SECRET: "pdl_ntfset_01",
  PADDLE_CLIENT_TOKEN: "live_01",
  SITE_URL: "https://minutestamp.example",
} as const;

describe("choosing the provider", () => {
  it("builds Paddle when it is chosen and everything it needs is set", () => {
    expect(paymentProviderFromEnv(PADDLE).name).toBe("paddle");
  });

  it("refuses to start without any one of Paddle's four, and names the one missing", () => {
    for (const missing of ["PADDLE_API_KEY", "PADDLE_PRODUCT_ID", "PADDLE_WEBHOOK_SECRET"] as const) {
      const env = { ...PADDLE, [missing]: undefined };
      expect(() => paymentProviderFromEnv(env), missing).toThrow(missing);
    }
  });

  it("refuses sandbox keys on a production deployment, where they would bank nothing", () => {
    expect(() => paymentProviderFromEnv({ ...PADDLE, VERCEL_ENV: "production", PADDLE_ENV: "sandbox" })).toThrow(/take no money/);
    expect(() => paymentProviderFromEnv({ ...PADDLE, VERCEL_ENV: "production" })).toThrow(/take no money/);
    expect(paymentProviderFromEnv({ ...PADDLE, VERCEL_ENV: "production", PADDLE_ENV: "production" }).name).toBe("paddle");
  });

  it("keeps the stand-in out of production, and says what to do instead", () => {
    expect(() => paymentProviderFromEnv({ VERCEL_ENV: "production", FAKE_PAYMENTS_SECRET: "s" })).toThrow(/PAYMENTS_PROVIDER/);
  });

  it("says plainly that a provider we have not built is not built", () => {
    expect(() => paymentProviderFromEnv({ PAYMENTS_PROVIDER: "stripe" })).toThrow(/stripe/);
  });

  it("still serves the stand-in where nothing is deployed", () => {
    expect(paymentProviderFromEnv({}).name).toBe("fake");
    expect(fakePaymentSecret({})).not.toBeNull();
    // Chosen Paddle, so nothing may sign a stand-in delivery, deployed or not.
    expect(fakePaymentSecret(PADDLE)).toBeNull();
  });
});

describe("what the browser is given", () => {
  it("hands the page its token and the Paddle it belongs to", () => {
    expect(paddleBrowserConfig(PADDLE)).toEqual({ token: "live_01", environment: "sandbox" });
    expect(paddleBrowserConfig({ ...PADDLE, PADDLE_ENV: "production" })).toEqual({ token: "live_01", environment: "production" });
  });

  it("hands it nothing where Paddle is not the provider, or no token is set", () => {
    expect(paddleBrowserConfig({})).toBeNull();
    expect(paddleBrowserConfig({ ...PADDLE, PADDLE_CLIENT_TOKEN: undefined })).toBeNull();
  });
});
