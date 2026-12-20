import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  char,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// A relative path: drizzle-kit loads this file without the project's path aliases.
import { CERTIFICATE_LANGUAGES, DEFAULT_CERTIFICATE_LANGUAGE } from "../lib/certificate/languages";
import { DEFAULT_SITE_LANGUAGE, SITE_LANGUAGES } from "../lib/i18n/languages";

// Mirrors the schema in the data model spec. Only the tables M1 needs exist so far:
// `claims` is read by the grid, and it cannot exist without the tables it references.
// `spotlights` and `events` arrive with the milestones that use them.

const citext = customType<{ data: string }>({
  dataType() {
    return "citext";
  },
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Registry numbers, allocated by the database so two claims at once can never share one. */
export const registryNumberSequence = pgSequence("registry_number_seq");

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: citext("email").notNull().unique(),
  displayName: text("display_name"),
  createdAt: createdAt(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull(), // 'stripe' | 'paddle'
  providerRef: text("provider_ref").notNull().unique(),
  amountCents: integer("amount_cents").notNull(),
  currency: char("currency", { length: 3 }).notNull(),
  status: text("status").notNull(), // created | succeeded | failed | refunded
  // Where the receipt goes. A real provider collects it at checkout; the stand-in asks for it.
  buyerEmail: text("buyer_email"),
  raw: jsonb("raw"),
  createdAt: createdAt(),
});

/** The canonical 1440 rows. Seeded from the pricing config, never inserted at runtime. */
export const minutes = pgTable(
  "minutes",
  {
    minuteIndex: smallint("minute_index").primaryKey(),
    label: text("label").notNull(), // 'HH:MM'
    band: text("band").notNull(), // 'standard' | 'hour_mark' | 'pattern' | 'signature'
  },
  (table) => [check("minutes_minute_index_range", sql`${table.minuteIndex} between 0 and 1439`)],
);

export const claims = pgTable(
  "claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    minuteIndex: smallint("minute_index")
      .notNull()
      .references(() => minutes.minuteIndex),
    claimDate: date("claim_date", { mode: "string" }).notNull(),
    userId: uuid("user_id").references(() => users.id),
    displayName: text("display_name").notNull(),
    message: text("message"),
    // 'MS-000342'. Allocated by the database from a sequence, so two claims taken at the
    // same moment can never share one.
    registryNumber: text("registry_number")
      .notNull()
      .unique()
      .default(sql`'MS-' || lpad(nextval('registry_number_seq')::text, 6, '0')`),
    status: text("status").notNull().default("pending"), // pending | active | expired | refunded | revoked
    moderation: text("moderation").notNull().default("pending"), // pending | approved | rejected
    isFirstOnDate: boolean("is_first_on_date").notNull().default(false),
    isGift: boolean("is_gift").notNull().default(false),
    // Who a gift is from, printed on its card and nowhere public.
    giftFrom: text("gift_from"),
    giftRecipientEmail: text("gift_recipient_email"),
    giftDeliverAt: timestamp("gift_deliver_at", { withTimezone: true }),
    priceCents: integer("price_cents").notNull(), // locked at pending-claim time
    priceReason: text("price_reason").notNull(),
    proximityBand: text("proximity_band").notNull(),
    currency: char("currency", { length: 3 }).notNull().default("USD"),
    paymentId: uuid("payment_id").references(() => payments.id),
    certificateUrl: text("certificate_url"),
    // An occasion id from the occasions spec, or null for the classic certificate; resolved
    // when the pending claim is taken. Unconstrained, since the catalogue grows.
    occasion: text("occasion"),
    certificateLanguage: text("certificate_language").notNull().default(DEFAULT_CERTIFICATE_LANGUAGE),
    // Whether the registrant chose to show their name and message in public. Hidden
    // unless chosen, as Law 25 asks; moderation must still approve.
    namePublic: boolean("name_public").notNull().default(false),
    // The language of the site the claim was taken on, which its receipt, its checkout
    // and the page after paying are written in. Not the certificate's, which is chosen apart.
    siteLanguage: text("site_language").notNull().default(DEFAULT_SITE_LANGUAGE),
    createdAt: createdAt(),
    // The registrant's private link, in the receipt: from it they can hide their name at any
    // time, which M2d promises. Allocated by the database, and never shown in public.
    manageToken: text("manage_token")
      .notNull()
      .unique()
      .default(sql`replace(gen_random_uuid()::text, '-', '')`),
    // When the payment webhook made the claim active:
    // the moment the entry was recorded, which the certificate states. Null while
    // the claim is pending, and for a claim that never completed.
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    // The buyer asked, on the Review step, for a short note each year on the date of the
    // minute, at the address the payment came with. Off unless ticked; the private page turns
    // it off. `anniversaryLastYear` is the last year one was sent, so a repeated run of the
    // daily job cannot send it twice.
    // Whether the registrant chose to show the message with the name on the entry page.
    // Only ever true beside `namePublic`; both wait for the same review (invariant 9). The
    // message is on the registrant's own certificate whatever this says.
    messagePublic: boolean("message_public").notNull().default(false),
    anniversaryOptIn: boolean("anniversary_opt_in").notNull().default(false),
    anniversaryLastYear: smallint("anniversary_last_year"),
  },
  (table) => [
    // Invariant 1. This constraint is the whole product.
    uniqueIndex("claims_unique_active")
      .on(table.claimDate, table.minuteIndex)
      .where(sql`status in ('pending', 'active')`),
    // Adding a certificate language is a deliberate migration.
    check(
      "claims_certificate_language",
      sql`${table.certificateLanguage} in (${sql.raw(CERTIFICATE_LANGUAGES.map((language) => `'${language}'`).join(", "))})`,
    ),
    // And a site language likewise.
    check("claims_site_language", sql`${table.siteLanguage} in (${sql.raw(SITE_LANGUAGES.map((language) => `'${language}'`).join(", "))})`),
  ],
);

/**
 * Requests from the privacy page: a name on an entry to remove, or anything else
 * about one's data. Kept for the owner to review; nothing here acts on its own. `entry`
 * is as the sender named it, `2027-03-14 · 09:41` or a registry number.
 */
/**
 * The append-only log of what happened: how many claims were started
 * and how many were paid, which is the one measurement that decides the product's future.
 * No names and no addresses go in it.
 */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    kind: text("kind").notNull(), // claim.created | claim.paid | claim.refunded | ...
    minuteIndex: smallint("minute_index"),
    payload: jsonb("payload"),
    createdAt: createdAt(),
  },
  (table) => [index("events_recent").on(table.createdAt.desc())],
);

/**
 * Rate limiting: one row per caller and route, a fixed window with
 * a count. In the database rather than a new service, since a novelty site should not take
 * on another dependency to survive its launch day.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

export const privacyRequests = pgTable(
  "privacy_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(), // name | other
    entry: text("entry"),
    relation: text("relation"), // mine | someone-else, for a name
    details: text("details"),
    replyEmail: text("reply_email"),
    status: text("status").notNull().default("open"), // open | done | declined
    createdAt: createdAt(),
  },
  (table) => [
    check("privacy_requests_kind", sql`${table.kind} in ('name', 'other')`),
    check("privacy_requests_relation", sql`${table.relation} is null or ${table.relation} in ('mine', 'someone-else')`),
    check("privacy_requests_status", sql`${table.status} in ('open', 'done', 'declined')`),
  ],
);

/** Created lazily on the first claim for a date. Never pre-seeded (invariant 8). */
export const dayStats = pgTable("day_stats", {
  claimDate: date("claim_date", { mode: "string" }).primaryKey(),
  claimedCount: integer("claimed_count").notNull().default(0),
  calendarBand: text("calendar_band").notNull(), // 'standard' | 'notable' | 'marquee'
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
