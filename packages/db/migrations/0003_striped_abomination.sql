CREATE TYPE "public"."feedback_category" AS ENUM('bug', 'feature_request', 'account_issue', 'verification_issue', 'other');--> statement-breakpoint
CREATE TYPE "public"."feedback_severity" AS ENUM('low', 'medium', 'high', 'critical');--> statement-breakpoint
CREATE TYPE "public"."feedback_status" AS ENUM('open', 'investigating', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TABLE "feedback_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"reporter_email" text,
	"reporter_name" text,
	"reporter_role" text,
	"category" "feedback_category" DEFAULT 'bug' NOT NULL,
	"severity" "feedback_severity" DEFAULT 'medium' NOT NULL,
	"subject" text NOT NULL,
	"description" text NOT NULL,
	"page_url" text,
	"diagnostics" jsonb DEFAULT '{}' NOT NULL,
	"status" "feedback_status" DEFAULT 'open' NOT NULL,
	"admin_notes" text,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feedback_reports" ADD CONSTRAINT "feedback_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback_reports" ADD CONSTRAINT "feedback_reports_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_feedback_reports_status_created" ON "feedback_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_feedback_reports_category" ON "feedback_reports" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_feedback_reports_user" ON "feedback_reports" USING btree ("user_id");