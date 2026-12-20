ALTER TABLE "claims" ADD COLUMN "manage_token" text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "buyer_email" text;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_manage_token_unique" UNIQUE("manage_token");