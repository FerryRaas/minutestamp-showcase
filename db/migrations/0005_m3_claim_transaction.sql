CREATE SEQUENCE "public"."registry_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
ALTER TABLE "claims" ALTER COLUMN "registry_number" SET DEFAULT 'MS-' || lpad(nextval('registry_number_seq')::text, 6, '0');--> statement-breakpoint
ALTER TABLE "claims" ADD COLUMN "activated_at" timestamp with time zone;