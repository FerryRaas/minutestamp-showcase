import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { localePath } from "@/lib/i18n/paths";
import type { PaymentEvent, PaymentEventKind, PaymentProvider, WebhookDelivery } from "@/lib/payments/provider";

// The provider the claim flow is built against until a real one is chosen.
// It mints a reference and sends the buyer to a checkout page of
// our own, which plays the provider's part: it signs a delivery and posts it to the same
// webhook a real provider would, so the path that makes a claim active is the real one.
//
// It never moves money. Nothing about it may be reachable where money is real, which is why
// it is chosen only by explicit configuration.

export const FAKE_SIGNATURE_HEADER = "x-minutestamp-signature";
const EVENT_KINDS: PaymentEventKind[] = ["paid", "failed", "refunded"];

export function signFakeDelivery(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

function sameSignature(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createFakePaymentProvider({
  secret,
  site,
  reference = () => `fake_${randomUUID()}`,
}: {
  secret: string;
  site: URL;
  /** Overridable so a test can name the reference it expects. */
  reference?: () => string;
}): PaymentProvider {
  return {
    name: "fake",

    async createCheckout(request) {
      const providerRef = reference();
      return { providerRef, url: new URL(localePath(request.language, `/checkout/${providerRef}`), site).href };
    },

    async readEvent({ body, headers }: WebhookDelivery): Promise<PaymentEvent | null> {
      const signature = headers[FAKE_SIGNATURE_HEADER];
      if (!signature) return null;
      if (!sameSignature(signature, signFakeDelivery(body, secret))) {
        throw new Error("the payment delivery's signature does not match");
      }

      const delivery: unknown = JSON.parse(body);
      if (typeof delivery !== "object" || delivery === null) return null;
      const { kind, provider_ref, reference: claimId, amount_cents, currency, buyer_email } = delivery as Record<string, unknown>;
      if (!EVENT_KINDS.some((candidate) => candidate === kind)) return null;
      if (typeof provider_ref !== "string" || typeof claimId !== "string" || typeof amount_cents !== "number") return null;

      return {
        kind: kind as PaymentEventKind,
        providerRef: provider_ref,
        reference: claimId,
        amountCents: amount_cents,
        currency: typeof currency === "string" ? currency : "USD",
        buyerEmail: typeof buyer_email === "string" && buyer_email.length > 0 ? buyer_email : null,
        raw: delivery,
      };
    },
  };
}
