ALTER TABLE "claims" ADD COLUMN "occasion" text;--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "certificate_language" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_certificate_language" CHECK ("claims"."certificate_language" in ('en', 'ar'));