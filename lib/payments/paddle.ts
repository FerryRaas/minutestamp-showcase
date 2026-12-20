import { createHmac, timingSafeEqual } from "node:crypto";

import { localePath } from "@/lib/i18n/paths";
import type { CheckoutRequest, CheckoutSession, PaymentEvent, PaymentProvider, WebhookDelivery } from "@/lib/payments/provider";

// Paddle, the merchant of record the owner chose.
// It is legally the seller: it collects and remits tax in every
// jurisdiction a buyer pays from, which is the whole reason it was chosen over charging
// cards directly. Nothing above this file knows any of that — it is a `PaymentProvider`
// like the stand-in, and the claim path is unchanged.
//
// Three things about Paddle shaped what is here:
//
// 1. **A price per minute, not a catalogue.** Every minute costs what the resolver says it
//    costs, so there is one product and the price travels with the transaction. Paddle
//    calls this a non-catalogue price, and takes it inline on the item.
// 2. **The buyer's address is not in the notification.** It carries a `customer_id` and
//    nothing else, so the address the receipt needs is fetched, once, when the payment
//    lands. Without it there is no receipt and no private link.
// 3. **There is no page hosted by Paddle.** The buyer pays on our own page, through
//    Paddle.js, so `createCheckout` sends them to `/checkout/:ref` as the stand-in does —
//    the same route, a different thing rendered inside it.

export const PADDLE_SIGNATURE_HEADER = "paddle-signature";

/** Which Paddle a deployment is talking to. They are separate accounts, keys and data. */
export type PaddleEnvironment = "sandbox" | "production";

const API: Readonly<Record<PaddleEnvironment, string>> = {
  sandbox: "https://sandbox-api.paddle.com",
  production: "https://api.paddle.com",
};

/**
 * How far a delivery's timestamp may be from ours. Paddle's own example allows five
 * seconds; that is too tight for a function that may be cold when the delivery arrives, and
 * a replay costs nothing here anyway — activation is idempotent on the provider reference
 * (invariant 5), so the same delivery twice is the same entry once.
 */
const TOLERANCE_SECONDS = 5 * 60;

/** The events we act on. Everything else Paddle sends is acknowledged and ignored. */
const PAID = "transaction.completed";
const FAILED = "transaction.payment_failed";
const REFUNDED = "adjustment.created";

type Fetch = (url: string | URL | Request, init?: RequestInit) => Promise<Response>;

/**
 * Why Paddle said no, in its own words. It answers with a code, a sentence, and the field
 * it objected to — all of which describe our request rather than anybody's payment details,
 * and all of which are the difference between fixing this in a minute and guessing at it.
 */
async function refusal(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    const error = readObject(body, "error");
    const code = readString(error, "code") ?? "no code";
    const detail = readString(error, "detail") ?? "no detail";
    // Whole, not picked over. Paddle has named these keys differently than expected once
    // already, and a reason printed as `?` is worse than no reason at all.
    const fields = readObject(error, "errors");
    const named = Array.isArray(fields) ? JSON.stringify(fields) : "";
    return named.length > 0 ? `${code}: ${detail} ${named}` : `${code}: ${detail}`;
  } catch {
    return "and said nothing we could read";
  }
}

/** `ts=1700000000;h1=<hex>`, in whatever order and with whatever else they add later. */
export function parsePaddleSignature(header: string): { ts: string; h1: string } | null {
  const parts = new Map<string, string>();
  for (const pair of header.split(";")) {
    const at = pair.indexOf("=");
    if (at > 0) parts.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
  }
  const ts = parts.get("ts");
  const h1 = parts.get("h1");
  return ts !== undefined && h1 !== undefined && ts.length > 0 && h1.length > 0 ? { ts, h1 } : null;
}

/** HMAC-SHA256 over `timestamp:body`, with the destination's own secret. */
export function signPaddleDelivery(timestamp: string, body: string, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}:${body}`).digest("hex");
}

/**
 * What a secret looks like, without any of it: its documented prefix and its length. A
 * signature that will not match has two causes and they look identical from here — the
 * wrong key, or the wrong algorithm — and this tells them apart. Paddle's own notification
 * secrets begin `pdl_ntfset_`; anything else in that variable is the wrong string entirely.
 */
function keyShape(secret: string): string {
  const parts = secret.split("_");
  const prefix = parts.length >= 3 ? parts.slice(0, 2).join("_") : "(no prefix)";
  return `${prefix}_… ${secret.length} characters`;
}

function sameSignature(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function readString(source: unknown, key: string): string | null {
  if (typeof source !== "object" || source === null) return null;
  const value: unknown = (source as Record<string, unknown>)[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readObject(source: unknown, key: string): unknown {
  if (typeof source !== "object" || source === null) return null;
  return (source as Record<string, unknown>)[key] ?? null;
}

/** Paddle writes money as a string in the lowest denomination. `"700"` is seven dollars. */
function readAmountCents(source: unknown, key: string): number | null {
  const raw = readString(source, key);
  if (raw === null || !/^-?\d+$/.test(raw)) return null;
  return Math.abs(Number(raw));
}

export function createPaddlePaymentProvider({
  apiKey,
  productId,
  webhookSecret,
  environment,
  site,
  now = () => new Date(),
  fetch = globalThis.fetch,
}: {
  apiKey: string;
  /** The one product every minute is sold under. Its price is never Paddle's to decide. */
  productId: string;
  /** The notification destination's secret, which signs every delivery it sends. */
  webhookSecret: string;
  environment: PaddleEnvironment;
  site: URL;
  now?: () => Date;
  fetch?: Fetch;
}): PaymentProvider {
  const api = API[environment];

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    const response = await fetch(`${api}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", ...init?.headers },
    });
    if (!response.ok) {
      // Paddle's own reason, which names the field it objected to. Never the key and never
      // what we sent: this text reaches a log, and a log is read by people.
      throw new Error(`Paddle refused ${init?.method ?? "GET"} ${path} with status ${response.status}: ${await refusal(response)}`);
    }
    return response.json();
  }

  /** The address the receipt goes to, which the notification itself does not carry. */
  async function buyerEmail(customerId: string | null): Promise<string | null> {
    if (customerId === null) return null;
    try {
      const body = await call(`/customers/${customerId}`);
      return readString(readObject(body, "data"), "email");
    } catch (error) {
      // An entry is recorded whether or not its receipt goes out. Losing the address is
      // worth a line in the log; it is not worth refusing a payment that already happened.
      console.error("Paddle would not say where the receipt goes:", error instanceof Error ? error.message : error);
      return null;
    }
  }

  return {
    name: "paddle",

    async createCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
      const body = await call("/transactions", {
        method: "POST",
        body: JSON.stringify({
          items: [
            {
              quantity: 1,
              price: {
                name: request.description,
                description: request.description,
                // Inside the price, which is where the schema puts it: this price is a
                // price *for* that product. Two summaries of the docs said beside it, and
                // both were wrong; the schema itself is the only thing worth reading.
                product_id: productId,
                unit_price: { amount: String(request.amountCents), currency_code: request.currency },
                // The price a buyer is shown is the price a buyer pays, in every country.
                // Paddle takes the
                // tax out of the seven dollars rather than adding it on top of them.
                tax_mode: "internal",
                // One, and only one (invariant 1). Paddle's checkout shows a quantity
                // stepper unless the price forbids it, and there is no such thing as two
                // of a minute: the second would break on the partial unique index, and the
                // buyer would have paid twice over for the one they already had.
                quantity: { minimum: 1, maximum: 1 },
              },
            },
          ],
          // The claim's id travels with the payment and comes back on the notification, so
          // an event always names what it paid for without us having to remember.
          custom_data: { claim_id: request.reference },
        }),
      });

      const transaction = readObject(body, "data");
      const providerRef = readString(transaction, "id");
      if (providerRef === null) throw new Error("Paddle created a transaction without an id");

      // Paddle hosts no checkout page. The buyer pays on ours, which opens the overlay for
      // this transaction, so the address they are sent to is one of our own.
      return { providerRef, url: new URL(localePath(request.language, `/checkout/${providerRef}`), site).href };
    },

    async readEvent({ body, headers }: WebhookDelivery): Promise<PaymentEvent | null> {
      const header = headers[PADDLE_SIGNATURE_HEADER];
      if (!header) return null;

      const signature = parsePaddleSignature(header);
      if (signature === null) throw new Error("the payment delivery's signature could not be read");
      if (!sameSignature(signature.h1, signPaddleDelivery(signature.ts, body, webhookSecret))) {
        throw new Error(
          `the payment delivery's signature does not match. The key configured here is ${keyShape(webhookSecret)}, ` +
            `and the delivery carried a ${signature.h1.length}-character digest. A destination's secret signs only its own deliveries.`,
        );
      }
      const age = Math.abs(now().getTime() / 1000 - Number(signature.ts));
      if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) {
        throw new Error("the payment delivery is too old to act on");
      }

      const delivery: unknown = JSON.parse(body);
      const type = readString(delivery, "event_type");
      const data = readObject(delivery, "data");
      if (type === null) return null;

      if (type === REFUNDED) {
        // A refund is an adjustment against a transaction, so it names that transaction
        // rather than carrying the claim itself. Activation finds the claim from it.
        const providerRef = readString(data, "transaction_id");
        if (providerRef === null || readString(data, "action") !== "refund") return null;
        return {
          kind: "refunded",
          providerRef,
          reference: readString(readObject(data, "custom_data"), "claim_id") ?? "",
          amountCents: readAmountCents(readObject(data, "totals"), "total") ?? 0,
          currency: readString(readObject(data, "totals"), "currency_code") ?? "USD",
          buyerEmail: null,
          raw: delivery,
        };
      }

      if (type !== PAID && type !== FAILED) return null;

      const providerRef = readString(data, "id");
      const reference = readString(readObject(data, "custom_data"), "claim_id");
      if (providerRef === null || reference === null) return null;

      const totals = readObject(readObject(data, "details"), "totals");
      return {
        kind: type === PAID ? "paid" : "failed",
        providerRef,
        reference,
        amountCents: readAmountCents(totals, "total") ?? 0,
        currency: readString(totals, "currency_code") ?? "USD",
        buyerEmail: type === PAID ? await buyerEmail(readString(data, "customer_id")) : null,
        raw: delivery,
      };
    },
  };
}
