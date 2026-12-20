ALTER TABLE "claims" ADD COLUMN "anniversary_opt_in" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "anniversary_last_year" smallint;