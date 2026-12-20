CREATE TABLE "claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"minute_index" smallint NOT NULL,
	"claim_date" date NOT NULL,
	"user_id" uuid,
	"display_name" text NOT NULL,
	"message" text,
	"registry_number" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"moderation" text DEFAULT 'pending' NOT NULL,
	"is_first_on_date" boolean DEFAULT false NOT NULL,
	"is_gift" boolean DEFAULT false NOT NULL,
	"gift_recipient_email" text,
	"gift_deliver_at" timestamp with time zone,
	"price_cents" integer NOT NULL,
	"price_reason" text NOT NULL,
	"proximity_band" text NOT NULL,
	"currency" char(3) DEFAULT 'USD' NOT NULL,
	"payment_id" uuid,
	"certificate_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "claims_registry_number_unique" UNIQUE("registry_number")
);
--> statement-breakpoint
CREATE TABLE "day_stats" (
	"claim_date" date PRIMARY KEY NOT NULL,
	"claimed_count" integer DEFAULT 0 NOT NULL,
	"calendar_band" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "minutes" (
	"minute_index" smallint PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"band" text NOT NULL,
	CONSTRAINT "minutes_minute_index_range" CHECK ("minutes"."minute_index" between 0 and 1439)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"provider_ref" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" char(3) NOT NULL,
	"status" text NOT NULL,
	"raw" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_provider_ref_unique" UNIQUE("provider_ref")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" "citext" NOT NULL,
	"display_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_minute_index_minutes_minute_index_fk" FOREIGN KEY ("minute_index") REFERENCES "public"."minutes"("minute_index") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "claims_unique_active" ON "claims" USING btree ("claim_date","minute_index") WHERE status in ('pending', 'active');