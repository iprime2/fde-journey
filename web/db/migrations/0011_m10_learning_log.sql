CREATE TABLE "learning_revision" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "learning_revision_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"topic_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"revised_on" date NOT NULL,
	"result" text NOT NULL,
	"score" smallint,
	"out_of" smallint,
	"note" text DEFAULT '' NOT NULL,
	"source" text DEFAULT 'app' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_revision_result" CHECK ("learning_revision"."result" IN ('good', 'shaky', 'missed')),
	CONSTRAINT "learning_revision_score" CHECK (("learning_revision"."score" IS NULL AND "learning_revision"."out_of" IS NULL) OR ("learning_revision"."score" IS NOT NULL AND "learning_revision"."out_of" IS NOT NULL AND "learning_revision"."out_of" BETWEEN 1 AND 20 AND "learning_revision"."score" BETWEEN 0 AND "learning_revision"."out_of")),
	CONSTRAINT "learning_revision_note_length" CHECK (char_length("learning_revision"."note") <= 1000),
	CONSTRAINT "learning_revision_revised_on" CHECK ("learning_revision"."revised_on" BETWEEN '2000-01-01' AND '2100-12-31'),
	CONSTRAINT "learning_revision_source" CHECK ("learning_revision"."source" IN ('app', 'claude'))
);
--> statement-breakpoint
CREATE TABLE "learning_topic" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"item_id" text,
	"first_learned" date NOT NULL,
	"confidence" smallint,
	"stage" smallint DEFAULT 0 NOT NULL,
	"next_revision" date,
	"notes" text DEFAULT '' NOT NULL,
	"source" text DEFAULT 'app' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_topic_id_user_key" UNIQUE("id","user_id"),
	CONSTRAINT "learning_topic_name_length" CHECK (char_length("learning_topic"."name") BETWEEN 1 AND 120),
	CONSTRAINT "learning_topic_item_id" CHECK ("learning_topic"."item_id" IS NULL OR "learning_topic"."item_id" ~ '^[a-z][a-z0-9-]{0,63}$'),
	CONSTRAINT "learning_topic_first_learned" CHECK ("learning_topic"."first_learned" BETWEEN '2000-01-01' AND '2100-12-31'),
	CONSTRAINT "learning_topic_confidence" CHECK ("learning_topic"."confidence" IS NULL OR "learning_topic"."confidence" BETWEEN 1 AND 5),
	CONSTRAINT "learning_topic_stage" CHECK ("learning_topic"."stage" BETWEEN 0 AND 2),
	CONSTRAINT "learning_topic_next_revision" CHECK ("learning_topic"."next_revision" IS NULL OR "learning_topic"."next_revision" BETWEEN '2000-01-01' AND '2100-12-31'),
	CONSTRAINT "learning_topic_learned_stage" CHECK ("learning_topic"."next_revision" IS NOT NULL OR "learning_topic"."stage" = 2),
	CONSTRAINT "learning_topic_notes_length" CHECK (char_length("learning_topic"."notes") <= 2000),
	CONSTRAINT "learning_topic_source" CHECK ("learning_topic"."source" IN ('app', 'claude'))
);
--> statement-breakpoint
CREATE TABLE "log_request" (
	"user_id" text NOT NULL,
	"ref" text NOT NULL,
	"op_hash" text NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "log_request_user_ref_pk" PRIMARY KEY("user_id","ref"),
	CONSTRAINT "log_request_op_hash" CHECK ("log_request"."op_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "log_request_ref_length" CHECK (char_length("log_request"."ref") BETWEEN 1 AND 64),
	CONSTRAINT "log_request_result_object" CHECK (jsonb_typeof("log_request"."result") = 'object')
);
--> statement-breakpoint
CREATE TABLE "weak_area" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"text" text NOT NULL,
	"topic_id" uuid,
	"opened_on" date NOT NULL,
	"resolved_on" date,
	"source" text DEFAULT 'app' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weak_area_text_length" CHECK (char_length("weak_area"."text") BETWEEN 1 AND 200),
	CONSTRAINT "weak_area_opened_on" CHECK ("weak_area"."opened_on" BETWEEN '2000-01-01' AND '2100-12-31'),
	CONSTRAINT "weak_area_resolved_on" CHECK ("weak_area"."resolved_on" IS NULL OR ("weak_area"."resolved_on" >= "weak_area"."opened_on" AND "weak_area"."resolved_on" <= '2100-12-31')),
	CONSTRAINT "weak_area_source" CHECK ("weak_area"."source" IN ('app', 'claude'))
);
--> statement-breakpoint
ALTER TABLE "export_token" ADD COLUMN "can_write_log" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "show_log" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "current_focus" text;--> statement-breakpoint
ALTER TABLE "learning_revision" ADD CONSTRAINT "learning_revision_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_revision" ADD CONSTRAINT "learning_revision_topic_fk" FOREIGN KEY ("topic_id","user_id") REFERENCES "public"."learning_topic"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_topic" ADD CONSTRAINT "learning_topic_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "log_request" ADD CONSTRAINT "log_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weak_area" ADD CONSTRAINT "weak_area_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learning_revision_user_topic_idx" ON "learning_revision" USING btree ("user_id","topic_id");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_topic_user_name_idx" ON "learning_topic" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE INDEX "learning_topic_user_next_idx" ON "learning_topic" USING btree ("user_id","next_revision");--> statement-breakpoint
CREATE INDEX "weak_area_user_resolved_idx" ON "weak_area" USING btree ("user_id","resolved_on");--> statement-breakpoint
CREATE INDEX "weak_area_topic_idx" ON "weak_area" USING btree ("topic_id");--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_current_focus" CHECK ("user_settings"."current_focus" IS NULL OR char_length("user_settings"."current_focus") BETWEEN 1 AND 200);--> statement-breakpoint
-- Hand-written below this line (not generated by drizzle-kit).
-- M10 learning log (docs/M10-DESIGN.md). Additive: four new, empty tables owned by users through
-- cascading foreign keys, three new columns whose defaults (show_log false: the Log section off;
-- current_focus null; can_write_log false: every existing key stays read-only) every existing row
-- gets, and one check that every existing row passes because current_focus is null everywhere.
-- Code from before this migration never names the tables or the columns, so it keeps working
-- against the migrated database.
-- A weak area's topic is one of the same person's topics: the key includes user_id, so the
-- database refuses a link to another person's topic. Deleting the topic clears only topic_id
-- (SET NULL with a column list, Postgres 15+; Drizzle can't declare it, so it's written here and
-- isn't in db/schema.ts or the snapshot). Its lookups use weak_area_topic_idx.
ALTER TABLE "weak_area" ADD CONSTRAINT "weak_area_topic_fk" FOREIGN KEY ("topic_id","user_id") REFERENCES "public"."learning_topic"("id","user_id") ON DELETE SET NULL ("topic_id") ON UPDATE no action;--> statement-breakpoint
-- The owner's settings: Log on (M10-DESIGN 1), found the way 0003 and 0009 found the owner. SQL
-- can't read OWNER_GITHUB_ID, so this switches Log on only when there is exactly one user (who
-- then has the only settings row, if any). With any other number of users it changes nothing; the
-- owner then turns Log on in Settings, and an owner with no settings row gets every section by
-- default (lib/sections.ts). Turning a section on only shows the person their own (empty) log, so
-- `npm run db:migrate` needs no owner check for this migration (scripts/lib/migrate-check.mjs).
-- One statement, so the count and the row it picks come from the same snapshot.
UPDATE "user_settings" SET "show_log" = true
WHERE (SELECT count(*) FROM "user") = 1 AND "user_id" IN (SELECT "id" FROM "user");
