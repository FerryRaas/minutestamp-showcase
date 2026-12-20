// The headers every response carries (2026-10-12, from the owner's review of the live site:
// Strict-Transport-Security, which Vercel adds, was the only one). Deliberately narrow: no
// script policy and no permissions policy, either of which could stop Paddle's checkout or
// its wallets (Apple Pay, Google Pay) without a test that could show it before a buyer did.

export const SECURITY_HEADERS: readonly { readonly key: string; readonly value: string }[] = [
  // No other site may frame this one, the payment page above all: clickjacking. The CSP
  // directive is the modern form; X-Frame-Options covers older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // A registrant's private page is a path with a token in it (`/manage/…`): another site
  // learns this origin at most, never the path.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];
