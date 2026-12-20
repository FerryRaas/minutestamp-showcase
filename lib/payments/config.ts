import { createFakePaymentProvider } from "@/lib/payments/fake";
import { createPaddlePaymentProvider, type PaddleEnvironment } from "@/lib/payments/paddle";
import type { PaymentProvider } from "@/lib/payments/provider";
import { siteUrl } from "@/lib/site";

// Which provider serves this deployment. Paddle where money
// is real, the stand-in everywhere else — and the stand-in must never be reachable where
// money is real, which is why production refuses it and a deployed preview must carry a
// secret of its own before it will sign anything.

type PaymentEnv = Readonly<Record<string, string | undefined>>;

/** Only where nothing is deployed: a local machine signing its own deliveries. */
const LOCAL_SECRET = "minutestamp-local-fake-payments";

/** The secret the stand-in checkout signs its deliveries with, or null where none is set. */
export function fakePaymentSecret(env: PaymentEnv = process.env): string | null {
  if ((env.PAYMENTS_PROVIDER ?? "fake") !== "fake" || env.VERCEL_ENV === "production") return null;
  return env.FAKE_PAYMENTS_SECRET ?? (env.VERCEL_ENV === undefined ? LOCAL_SECRET : null);
}

/** What the page that opens the checkout needs. Public by design: it runs in the browser. */
export function paddleBrowserConfig(env: PaymentEnv = process.env): { token: string; environment: PaddleEnvironment } | null {
  if ((env.PAYMENTS_PROVIDER ?? "fake") !== "paddle") return null;
  const token = env.PADDLE_CLIENT_TOKEN;
  if (!token) return null;
  return { token, environment: paddleEnvironment(env) };
}

function paddleEnvironment(env: PaymentEnv): PaddleEnvironment {
  return env.PADDLE_ENV === "production" ? "production" : "sandbox";
}

function required(env: PaymentEnv, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set, and Paddle cannot take a payment without it.`);
  return value;
}

export function paymentProviderFromEnv(env: PaymentEnv = process.env): PaymentProvider {
  const chosen = env.PAYMENTS_PROVIDER ?? "fake";

  if (chosen === "paddle") {
    const environment = paddleEnvironment(env);
    // Sandbox keys take no money. A production deployment running on them would answer
    // every buyer cheerfully and bank nothing, which is worse than refusing to start.
    if (env.VERCEL_ENV === "production" && environment !== "production") {
      throw new Error("PADDLE_ENV is not `production` on a production deployment. Sandbox keys take no money.");
    }
    return createPaddlePaymentProvider({
      apiKey: required(env, "PADDLE_API_KEY"),
      productId: required(env, "PADDLE_PRODUCT_ID"),
      webhookSecret: required(env, "PADDLE_WEBHOOK_SECRET"),
      environment,
      site: siteUrl(env),
    });
  }

  if (chosen !== "fake") {
    throw new Error(`No payment provider named ${JSON.stringify(chosen)} is built. Set PAYMENTS_PROVIDER to \`paddle\` or \`fake\`.`);
  }

  if (env.VERCEL_ENV === "production") {
    throw new Error("The fake payment provider cannot serve production. Set PAYMENTS_PROVIDER to `paddle` before launch.");
  }

  const deployed = env.VERCEL_ENV !== undefined;
  const secret = env.FAKE_PAYMENTS_SECRET ?? (deployed ? undefined : LOCAL_SECRET);
  if (secret === undefined) {
    throw new Error("FAKE_PAYMENTS_SECRET is not set. A deployment that signs its own payment deliveries needs one.");
  }
  return createFakePaymentProvider({ secret, site: siteUrl(env) });
}
