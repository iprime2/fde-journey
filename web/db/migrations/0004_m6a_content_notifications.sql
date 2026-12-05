CREATE TABLE "content_item" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"task_id" text,
	"week" date,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"by_line" text DEFAULT '' NOT NULL,
	"resource_type" text,
	"length" text DEFAULT '' NOT NULL,
	"level" text,
	"core" boolean DEFAULT false NOT NULL,
	"why" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "content_item_id_format" CHECK ("content_item"."id" ~ '^(x[pb][1-9][0-9]*|xr[1-9][0-9]*-[1-9][0-9]*-[1-9][0-9]*)$'),
	CONSTRAINT "content_item_kind" CHECK ("content_item"."kind" IN ('paper', 'book', 'resource')),
	CONSTRAINT "content_item_status" CHECK ("content_item"."status" IN ('draft', 'published', 'hidden')),
	CONSTRAINT "content_item_id_kind" CHECK (CASE "content_item"."kind" WHEN 'paper' THEN "content_item"."id" ~ '^xp' WHEN 'book' THEN "content_item"."id" ~ '^xb' ELSE "content_item"."id" ~ '^xr' END),
	CONSTRAINT "content_item_task" CHECK (("content_item"."kind" = 'resource') = ("content_item"."task_id" IS NOT NULL)),
	CONSTRAINT "content_item_task_format" CHECK ("content_item"."task_id" IS NULL OR ("content_item"."task_id" ~ '^l[1-9][0-9]*-[1-9][0-9]*$' AND "content_item"."id" ~ ('^xr' || substr("content_item"."task_id", 2) || '-[1-9][0-9]*$'))),
	CONSTRAINT "content_item_week" CHECK (("content_item"."kind" = 'paper') = ("content_item"."week" IS NOT NULL)),
	CONSTRAINT "content_item_week_monday" CHECK ("content_item"."week" IS NULL OR extract(isodow from "content_item"."week") = 1),
	CONSTRAINT "content_item_url_https" CHECK ("content_item"."url" ~ '^https://[^[:space:]]+$'),
	CONSTRAINT "content_item_url_length" CHECK (char_length("content_item"."url") <= 2000),
	CONSTRAINT "content_item_title_length" CHECK (char_length("content_item"."title") BETWEEN 1 AND 200),
	CONSTRAINT "content_item_by_length" CHECK (char_length("content_item"."by_line") <= 120),
	CONSTRAINT "content_item_why_length" CHECK (char_length("content_item"."why") <= 600),
	CONSTRAINT "content_item_length_length" CHECK (char_length("content_item"."length") <= 40),
	CONSTRAINT "content_item_resource_type" CHECK ("content_item"."resource_type" IS NULL OR "content_item"."resource_type" IN ('video', 'article', 'docs', 'course', 'interactive')),
	CONSTRAINT "content_item_level" CHECK ("content_item"."level" IS NULL OR "content_item"."level" IN ('beginner', 'intermediate')),
	CONSTRAINT "content_item_resource_fields" CHECK (CASE WHEN "content_item"."kind" = 'resource' THEN "content_item"."resource_type" IS NOT NULL AND "content_item"."level" IS NOT NULL ELSE "content_item"."resource_type" IS NULL AND "content_item"."level" IS NULL AND "content_item"."length" = '' END),
	CONSTRAINT "content_item_published_at" CHECK ("content_item"."status" <> 'published' OR "content_item"."published_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "notification_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"content_item_id" text NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_title_length" CHECK (char_length("notification"."title") BETWEEN 1 AND 500)
);
--> statement-breakpoint
CREATE TABLE "user_notification_state" (
	"user_id" text PRIMARY KEY NOT NULL,
	"seen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_audit" DROP CONSTRAINT "admin_audit_action";--> statement-breakpoint
ALTER TABLE "user_permission" DROP CONSTRAINT "user_permission_permission";--> statement-breakpoint
ALTER TABLE "content_item" ADD CONSTRAINT "content_item_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_content_item_id_content_item_id_fk" FOREIGN KEY ("content_item_id") REFERENCES "public"."content_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notification_state" ADD CONSTRAINT "user_notification_state_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_item_status_kind_idx" ON "content_item" USING btree ("status","kind");--> statement-breakpoint
CREATE INDEX "content_item_task_idx" ON "content_item" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "notification_created_at_idx" ON "notification" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_content_item_idx" ON "notification" USING btree ("content_item_id");--> statement-breakpoint
ALTER TABLE "admin_audit" ADD CONSTRAINT "admin_audit_action" CHECK ("admin_audit"."action" IN ('let_in', 'let_in_many', 'waitlist_removed', 'suspended', 'reactivated', 'reactivated_to_waitlist', 'cap_changed', 'admin_added', 'permissions_changed', 'admin_removed', 'scaler_code_set', 'scaler_code_failed', 'account_deleted', 'content_added', 'content_updated', 'content_published', 'content_hidden', 'content_unhidden'));--> statement-breakpoint
ALTER TABLE "user_permission" ADD CONSTRAINT "user_permission_permission" CHECK ("user_permission"."permission" IN ('metrics.view', 'users.view', 'users.manage', 'waitlist.manage', 'settings.manage', 'admins.manage', 'audit.view', 'content.manage'));
-- Hand-written below this line (not generated by drizzle-kit).
-- No data changes: the two check constraints above only widen (every existing row still passes),
-- and the new tables start empty. Nothing here depends on who the owner is, so `npm run db:migrate`
-- needs no owner check for this migration (scripts/lib/migrate-check.mjs).
