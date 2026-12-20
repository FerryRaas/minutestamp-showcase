ALTER TABLE "claims" DROP CONSTRAINT "claims_certificate_language";--> statement-breakpoint
ALTER TABLE "claims" DROP CONSTRAINT "claims_site_language";--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_certificate_language" CHECK ("claims"."certificate_language" in ('en', 'ar', 'fr', 'es', 'zh', 'ja'));--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_site_language" CHECK ("claims"."site_language" in ('en', 'ar', 'fr', 'es', 'zh', 'ja'));