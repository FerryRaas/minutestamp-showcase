# MinuteStamp

**Pick a day. Pick a minute. Have it stamped.** Live at [minutestamp.com](https://minutestamp.com).

A visitor claims one minute of one calendar date and receives a shareable certificate.
Every entry is written the same way: `2027-03-14 · 09:41 · #582` (date, clock time, and the
minute's ordinal among that day's 1440).

<p>
  <img src=".github/images/certificate-en.png" alt="A sample MinuteStamp certificate in English" width="49%">
  <img src=".github/images/certificate-ar.png" alt="The same sample certificate in Arabic" width="49%">
</p>

> This is a portfolio copy of a live product. Development happens in a private repository,
> so the history here starts with a single commit and the product specification is not
> included. Comments that mention "the pricing spec", a numbered invariant or a milestone
> such as `M7.22` refer to it.

## What is interesting here

- **A minute is sold exactly once, and the database guarantees it.** A partial unique index
  on the date and minute refuses the second claim; there is no "check, then charge". See
  [`db/schema.ts`](db/schema.ts) and [`lib/claims/create.ts`](lib/claims/create.ts).
- **A price that never falls, tested as a property.** The resolver is a pure function of
  date, minute and today, with every number in config. A property test walks `today` day by
  day and fails if any price drops. See [`lib/pricing/price.ts`](lib/pricing/price.ts) and
  [`price.property.test.ts`](lib/pricing/price.property.test.ts).
- **Payments behind an interface.** Paddle and a signed stand-in for development implement
  the same `PaymentProvider`. A claim becomes active only from the verified, idempotent
  webhook, never from a browser redirect. See [`lib/payments`](lib/payments) and
  [`lib/claims/activate.ts`](lib/claims/activate.ts).
- **Six languages, one of them right to left.** English, Arabic, French, Spanish,
  Simplified Chinese and Japanese, on the site and on the certificate. See
  [`lib/i18n`](lib/i18n).
- **Certificates drawn on the server.** Text is shaped with HarfBuzz and set as SVG, with
  designs for occasions and national days. See [`lib/certificate`](lib/certificate).
- **User text is moderated before it is public** (the term list here is a short, mild
  sample; the live one is private), and private keys in page addresses never
  reach analytics. See [`lib/moderation`](lib/moderation) and
  [`lib/analytics/redact.ts`](lib/analytics/redact.ts).

## Stack

Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4, PostgreSQL (Neon) with
Drizzle ORM, Paddle, Resend and Vercel. Tests use Vitest, fast-check and PGlite.

## Layout

| Path | What it holds |
|---|---|
| `app/` | Pages under `[lang]`, API routes, the payment webhook, cron jobs |
| `components/` | The day grid, claim flow, certificate and navigation UI |
| `lib/` | Domain logic, with its tests beside it |
| `db/` | Schema, migrations, seeds |
| `design/` | Design tokens |
| `scripts/` | Data generators |

## Running it

Requires Node 24.

```bash
npm ci
npm test
npm run lint
npm run build
npm run typecheck
```

To run the site, copy `.env.example` to `.env.local`, point `DATABASE_URL` and
`DATABASE_URL_UNPOOLED` at a Postgres database of your own, then:

```bash
npm run db:migrate
npm run dev
```

The stand-in payment provider is the default and takes no money.

## License

All rights reserved. The code is public to be read and evaluated, not reused; see
[LICENSE](LICENSE). Bundled fonts keep their own licenses.
