import { describe, expect, it } from "vitest";

import { createPaddlePaymentProvider, PADDLE_SIGNATURE_HEADER, parsePaddleSignature, signPaddleDelivery } from "@/lib/payments/paddle";
import type { PaymentProvider } from "@/lib/payments/provider";

// Paddle behind the `PaymentProvider` interface.
// Nothing above this file changes, so
// what is tested here is the seam: what we send Paddle, and what we believe when it answers.
//
// The signature is the part that matters most. A delivery that activates a claim is a
// delivery that says money arrived, and the only thing standing between that and anyone who
// knows the URL is this HMAC.

const SECRET = "pdl_ntfset_01testsecret";
const SITE = new URL("https://minutestamp.example");
const PRODUCT = "pro_01m320d528k8ysemb6p77kr89t";
const NOW = new Date("2026-09-21T10:00:00.000Z");
const TS = String(Math.floor(NOW.getTime() / 1000));

type Call = { url: string; method: string; body: unknown; authorization: string | null };

function paddle({
  respond,
  calls = [],
}: {
  respond: (url: string, init?: RequestInit) => Response;
  calls?: Call[];
}): PaymentProvider {
  return createPaddlePaymentProvider({
    apiKey: "pdl_sdbx_apikey_01test",
    productId: PRODUCT,
    webhookSecret: SECRET,
    environment: "sandbox",
    site: SITE,
    now: () => NOW,
    fetch: async (url, init) => {
      calls.push({
        url: String(url),
        method: init?.method ?? "GET",
        body: init?.body === undefined ? null : JSON.parse(String(init.body)),
        authorization: new Headers(init?.headers).get("authorization"),
      });
      return respond(String(url), init);
    },
  });
}

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });

/** A delivery signed the way Paddle signs one. */
function delivered(event: unknown, { secret = SECRET, ts = TS }: { secret?: string; ts?: string } = {}) {
  const body = JSON.stringify(event);
  return { body, headers: { [PADDLE_SIGNATURE_HEADER]: `ts=${ts};h1=${signPaddleDelivery(ts, body, secret)}` } };
}

const completed = {
  event_id: "evt_01test",
  event_type: "transaction.completed",
  occurred_at: NOW.toISOString(),
  data: {
    id: "txn_01test",
    customer_id: "ctm_01test",
    custom_data: { claim_id: "claim-1" },
    details: { totals: { total: "700", currency_code: "USD" } },
  },
};

describe("what we send Paddle", () => {
  it("creates a transaction priced for this minute, under the one product", async () => {
    const calls: Call[] = [];
    const provider = paddle({ calls, respond: () => json({ data: { id: "txn_01test" } }) });

    const session = await provider.createCheckout({
      reference: "claim-1",
      amountCents: 700,
      currency: "USD",
      description: "Minute 09:41 of 14 March 2027, entry MS-000001",
      successUrl: `${SITE.href}claim/done/claim-1`,
      cancelUrl: `${SITE.href}minute/2027-03-14/09:41`,
      language: "en",
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://sandbox-api.paddle.com/transactions");
    expect(calls[0].method).toBe("POST");
    expect(calls[0].authorization).toBe("Bearer pdl_sdbx_apikey_01test");
    expect(calls[0].body).toEqual({
      items: [
        {
          quantity: 1,
          price: {
            name: "Minute 09:41 of 14 March 2027, entry MS-000001",
            description: "Minute 09:41 of 14 March 2027, entry MS-000001",
            // Inside the price. The schema says so; two summaries of it said otherwise.
            product_id: PRODUCT,
            // A string, in the lowest denomination: seven dollars is "700", never 7 or "7.00".
            unit_price: { amount: "700", currency_code: "USD" },
            // Inclusive: what the page says is what the card is charged.
            tax_mode: "internal",
            // One, and only one. Paddle's checkout offers a quantity stepper unless the
            // price forbids it, and two of a minute is not a thing that exists: the second
            // would break on the partial unique index (invariant 1), leaving a buyer who
            // had paid twice for the one they already had.
            quantity: { minimum: 1, maximum: 1 },
          },
        },
      ],
      custom_data: { claim_id: "claim-1" },
    });

    // Paddle hosts no checkout page, so the buyer is sent to ours, named by its transaction.
    expect(session).toEqual({ providerRef: "txn_01test", url: `${SITE.href}checkout/txn_01test` });
  });

  it("talks to the live API only when told to, and says so plainly when refused", async () => {
    const calls: Call[] = [];
    const live = createPaddlePaymentProvider({
      apiKey: "k",
      productId: PRODUCT,
      webhookSecret: SECRET,
      environment: "production",
      site: SITE,
      fetch: async (url) => {
        calls.push({ url: String(url), method: "POST", body: null, authorization: null });
        return json({ error: "no" }, 403);
      },
    });

    await expect(live.createCheckout({ reference: "c", amountCents: 700, currency: "USD", description: "d", successUrl: "s", cancelUrl: "c", language: "en" }))
      .rejects.toThrow(/403/);
    expect(calls[0].url).toBe("https://api.paddle.com/transactions");
  });

  it("repeats Paddle's own reason, including the field it objected to", async () => {
    const provider = paddle({
      respond: () =>
        json(
          {
            error: {
              code: "transaction_item_product_not_found",
              detail: "The product could not be found",
              errors: [{ field: "items[0].product_id", reason: "is required" }],
            },
          },
          400,
        ),
    });

    await expect(
      provider.createCheckout({ reference: "c", amountCents: 700, currency: "USD", description: "d", successUrl: "s", cancelUrl: "c", language: "en" }),
    ).rejects.toThrow(/transaction_item_product_not_found.*items\[0\]\.product_id.*is required/);
  });

  it("never repeats the key in an error, however it fails", async () => {
    const provider = paddle({ respond: () => json({}, 500) });
    await expect(provider.createCheckout({ reference: "c", amountCents: 700, currency: "USD", description: "d", successUrl: "s", cancelUrl: "c", language: "en" }))
      .rejects.not.toThrow(/pdl_sdbx_apikey/);
  });
});

describe("the signature, which is the whole of the trust", () => {
  it("reads the header Paddle sends, in any order, and refuses one it cannot", () => {
    expect(parsePaddleSignature(`ts=${TS};h1=abc`)).toEqual({ ts: TS, h1: "abc" });
    expect(parsePaddleSignature(`h1=abc;ts=${TS}`)).toEqual({ ts: TS, h1: "abc" });
    expect(parsePaddleSignature(`ts=${TS};h1=abc;h2=later`)).toEqual({ ts: TS, h1: "abc" });
    expect(parsePaddleSignature("ts=1;h1=")).toBeNull();
    expect(parsePaddleSignature("nonsense")).toBeNull();
  });

  it("signs the timestamp and the raw body together, not the body alone", () => {
    const body = '{"a":1}';
    expect(signPaddleDelivery("100", body, SECRET)).not.toBe(signPaddleDelivery("101", body, SECRET));
    expect(signPaddleDelivery("100", body, SECRET)).not.toBe(signPaddleDelivery("100", body, "other"));
    expect(signPaddleDelivery("100", body, SECRET)).toBe(signPaddleDelivery("100", body, SECRET));
  });

  it("refuses a delivery signed with the wrong secret", async () => {
    const provider = paddle({ respond: () => json({ data: { email: "b@example.com" } }) });
    await expect(provider.readEvent(delivered(completed, { secret: "not-ours" }))).rejects.toThrow(/does not match/);
  });

  it("refuses a delivery whose body was changed after it was signed", async () => {
    const provider = paddle({ respond: () => json({ data: { email: "b@example.com" } }) });
    const honest = delivered(completed);
    const tampered = { ...honest, body: honest.body.replace('"700"', '"1"') };
    await expect(provider.readEvent(tampered)).rejects.toThrow(/does not match/);
  });

  it("refuses a delivery too old to be answering for now", async () => {
    const provider = paddle({ respond: () => json({ data: { email: "b@example.com" } }) });
    const old = String(Math.floor(NOW.getTime() / 1000) - 3600);
    await expect(provider.readEvent(delivered(completed, { ts: old }))).rejects.toThrow(/too old/);
  });

  it("ignores a delivery carrying no signature at all, rather than trusting it", async () => {
    const provider = paddle({ respond: () => json({}) });
    expect(await provider.readEvent({ body: JSON.stringify(completed), headers: {} })).toBeNull();
  });
});

describe("what we believe when Paddle answers", () => {
  it("reads a completed payment, and fetches the address the notification leaves out", async () => {
    const calls: Call[] = [];
    const provider = paddle({ calls, respond: () => json({ data: { email: "buyer@example.com" } }) });

    const event = await provider.readEvent(delivered(completed));

    expect(event).toMatchObject({
      kind: "paid",
      providerRef: "txn_01test",
      reference: "claim-1",
      amountCents: 700,
      currency: "USD",
      buyerEmail: "buyer@example.com",
    });
    expect(calls[0].url).toBe("https://sandbox-api.paddle.com/customers/ctm_01test");
  });

  it("records the entry even when Paddle will not say where the receipt goes", async () => {
    const provider = paddle({ respond: () => json({ error: "gone" }, 404) });
    const event = await provider.readEvent(delivered(completed));
    expect(event).toMatchObject({ kind: "paid", buyerEmail: null });
  });

  it("reads a failed payment, and asks nobody for an address", async () => {
    const calls: Call[] = [];
    const provider = paddle({ calls, respond: () => json({}) });
    const failed = { ...completed, event_type: "transaction.payment_failed" };

    expect(await provider.readEvent(delivered(failed))).toMatchObject({ kind: "failed", reference: "claim-1", buyerEmail: null });
    expect(calls).toHaveLength(0);
  });

  it("reads a refund, which names the transaction rather than the claim", async () => {
    const provider = paddle({ respond: () => json({}) });
    const refund = {
      event_type: "adjustment.created",
      data: { id: "adj_01test", action: "refund", transaction_id: "txn_01test", totals: { total: "700", currency_code: "USD" } },
    };
    expect(await provider.readEvent(delivered(refund))).toMatchObject({ kind: "refunded", providerRef: "txn_01test", amountCents: 700 });
  });

  it("passes over an adjustment that is not a refund, and an event we do not act on", async () => {
    const provider = paddle({ respond: () => json({}) });
    const credit = { event_type: "adjustment.created", data: { action: "credit", transaction_id: "txn_01test" } };
    const other = { event_type: "subscription.updated", data: { id: "sub_01test" } };
    expect(await provider.readEvent(delivered(credit))).toBeNull();
    expect(await provider.readEvent(delivered(other))).toBeNull();
  });

  it("passes over a payment that names no claim, rather than guessing which one it is", async () => {
    const provider = paddle({ respond: () => json({}) });
    const orphan = { ...completed, data: { ...completed.data, custom_data: null } };
    expect(await provider.readEvent(delivered(orphan))).toBeNull();
  });

  it("keeps the delivery as it arrived, for a dispute later", async () => {
    const provider = paddle({ respond: () => json({ data: { email: "buyer@example.com" } }) });
    const event = await provider.readEvent(delivered(completed));
    expect(event?.raw).toEqual(completed);
  });
});
