"use client";

import { CreditCard } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useLanguage } from "@/components/language";
import { fill } from "@/lib/i18n/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";
import type { SiteLanguage } from "@/lib/i18n/languages";

// The payment itself. Paddle hosts no page of its own: the buyer
// pays in an overlay that Paddle.js opens over ours, on a domain Paddle has approved. So
// this is the checkout, and the page around it is only what it is for.
//
// The token here is a client-side token and belongs in the browser; it can start a checkout
// and nothing else. An API key never appears here, and Paddle says so in as many words.
//
// The script is appended by hand rather than through `next/script`. Rendered inside the
// page's Suspense boundary, that component emitted a `<link rel=preload>` for Paddle.js and
// then never ran it: the browser said so plainly, the overlay never opened, and the button
// sat at "Opening the payment window…" forever. A tag we append ourselves has one
// behaviour, and this is the one thing on the site that must not be clever.

/**
 * The language Paddle's window opens in, one of its own: the page's, by Paddle's name
 * for it; Simplified Chinese is `zh-Hans` there.
 */
const PADDLE_LOCALE: Readonly<Record<SiteLanguage, string>> = { en: "en", ar: "ar", fr: "fr", es: "es", zh: "zh-Hans", ja: "ja" };

/** Only what we call. Paddle.js brings far more, and none of it is ours to guess at. */
type PaddleWindow = Window & {
  Paddle?: {
    Environment: { set(environment: string): void };
    Initialize(options: { token: string }): void;
    Checkout: {
      open(options: {
        transactionId: string;
        settings: { successUrl: string; theme: "light" | "dark"; displayMode: "overlay"; locale: string };
      }): void;
    };
  };
};

const PADDLE_JS = "https://cdn.paddle.com/paddle/v2/paddle.js";

/** The theme the visitor is actually seeing, so the overlay does not arrive in the other one. */
function currentTheme(): "light" | "dark" {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "dark" || chosen === "light") return chosen;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function PaddleCheckout({
  token,
  environment,
  transactionId,
  successUrl,
  amount,
}: {
  token: string;
  environment: "sandbox" | "production";
  transactionId: string;
  successUrl: string;
  /** Only to say what the button pays, so the buyer reads the figure before the overlay. */
  amount: string;
}) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const opened = useRef(false);
  // Paddle's window speaks the page's language; Arabic is one it has.
  const language = useLanguage();
  const words = CLAIM[language].checkout;

  const open = useCallback(() => {
    const paddle = (window as PaddleWindow).Paddle;
    if (paddle === undefined) {
      setFailed(true);
      return;
    }
    paddle.Checkout.open({
      transactionId,
      settings: { successUrl, theme: currentTheme(), displayMode: "overlay", locale: PADDLE_LOCALE[language] },
    });
  }, [transactionId, successUrl, language]);

  useEffect(() => {
    let cancelled = false;

    const start = () => {
      const paddle = (window as PaddleWindow).Paddle;
      if (cancelled) return;
      if (paddle === undefined) {
        setFailed(true);
        return;
      }
      // The environment before anything else, or Paddle.js talks to the wrong one of the
      // two accounts — which in sandbox means talking to an account that does not exist.
      paddle.Environment.set(environment);
      paddle.Initialize({ token });
      setReady(true);
    };

    if ((window as PaddleWindow).Paddle !== undefined) {
      start();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[data-paddle="true"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", start, { once: true });
    script.addEventListener("error", () => !cancelled && setFailed(true), { once: true });
    if (existing === null) {
      script.src = PADDLE_JS;
      script.async = true;
      script.dataset.paddle = "true";
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [token, environment]);

  // Opened for them once it is ready: they pressed Go to pay on the page before this one,
  // and arriving at a page that asks them to press it again is a step that earns nothing.
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    open();
  }, [ready, open]);

  return (
    <>
      <button type="button" className="btn-primary claim__go" onClick={open} disabled={!ready && !failed}>
        <CreditCard aria-hidden="true" size={16} strokeWidth={1.75} />
        {failed ? words.retry : ready ? fill(words.pay, { price: amount }) : words.opening}
      </button>

      {failed ? (
        <p className="field__hint" role="status">
          {words.wouldNotLoad}
        </p>
      ) : null}
    </>
  );
}
