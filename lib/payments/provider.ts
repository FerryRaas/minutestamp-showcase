// Payments behind an interface from the first commit: a move from a merchant
// of record to Stripe is likely, and M3 is built before the provider is chosen, against a
// fake one. Nothing above this file knows which provider is in use.
// Money is integer cents everywhere.

import type { SiteLanguage } from "@/lib/i18n/languages";

export type CheckoutRequest = {
  /** The claim's id. It comes back on the event, so a payment always names what it paid for. */
  readonly reference: string;
  readonly amountCents: number;
  readonly currency: string;
  /** What the buyer sees on the checkout page and the receipt. */
  readonly description: string;
  readonly successUrl: string;
  readonly cancelUrl: string;
  /** The site's language the claim was taken in: the checkout page of our own is in it. */
  readonly language: SiteLanguage;
};

export type CheckoutSession = {
  /** The provider's own id for this payment; webhook handling is idempotent on it. */
  readonly providerRef: string;
  /** Where the buyer is sent to pay. */
  readonly url: string;
};

export type PaymentEventKind = "paid" | "failed" | "refunded";

export type PaymentEvent = {
  readonly kind: PaymentEventKind;
  readonly providerRef: string;
  readonly reference: string;
  readonly amountCents: number;
  readonly currency: string;
  /** Where the receipt goes: the address the buyer paid with, when the provider gives one. */
  readonly buyerEmail: string | null;
  /** The delivery as it arrived, kept on the payment row for support and disputes. */
  readonly raw: unknown;
};

export type WebhookDelivery = {
  readonly body: string;
  readonly headers: Readonly<Record<string, string | null>>;
};

export interface PaymentProvider {
  /** Stored on the payment row: `fake`, later `paddle` or `stripe`. */
  readonly name: string;
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /**
   * Verifies a delivery and reads it. Null for a delivery that is not ours or that carries
   * nothing to act on; a bad signature throws, since that is not an ordinary event.
   */
  readEvent(delivery: WebhookDelivery): Promise<PaymentEvent | null>;
}
