CREATE TABLE "privacy_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"entry" text,
	"relation" text,
	"details" text,
	"reply_email" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "privacy_requests_kind" CHECK ("privacy_requests"."kind" in ('name', 'other')),
	CONSTRAINT "privacy_requests_relation" CHECK ("privacy_requests"."relation" is null or "privacy_requests"."relation" in ('mine', 'someone-else')),
	CONSTRAINT "privacy_requests_status" CHECK ("privacy_requests"."status" in ('open', 'done', 'declined'))
);
