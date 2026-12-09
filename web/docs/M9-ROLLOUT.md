# M9 rollout: migration 0010 (stars and In progress)

Status: written 2026-12-09 by the backend engineer for the lead. Nothing here has been run against Neon. Rehearse on a Neon branch first, then production.

## What changes
- `progress` gets two nullable `timestamp with time zone` columns with no default: `starred_at` (when the item was starred) and `started_at` (when it was marked In progress). Null means off. Every existing row gets null in both.
- One check constraint, `progress_started_not_done` (`NOT done OR started_at IS NULL`): a done item is never In progress. Every existing row passes it, because `started_at` is null everywhere.
- No data is changed, added or removed in any table, and nothing depends on who the owner is. `npm run db:migrate` runs no owner check for 0010.
- No new environment variables.

Expected in production before the release: 10 applied migrations, the last (0009) with `created_at` 1796794991591.

## Order of the release
Vercel deploys `main` automatically, so **merging the pull request is the deploy**. Run the migration on production first, then merge.

1. Rehearse on a Neon branch: "Before" queries, apply (option A or B), "After" queries, then delete the branch.
2. On production: take a backup branch, run the "Before" queries (stop if any result differs from what is expected), apply, run the "After" queries.
3. Merge the pull request. Vercel deploys it.

Between steps 2 and 3 the old code keeps working: it never names the new columns, and no row has a start time yet, so the check can't refuse anything it writes.

**After the deploy, reload any tab that was open before it.** If Vercel's Skew Protection sends an old tab's saves to the previous deployment, that old code doesn't clear In progress when it ticks an item, so the check refuses a tick on an item marked In progress in a newer tab ("Couldn't save this tick."). Nothing is lost, and a reload fixes it. The project settings read through the Vercel tools on 2026-12-09 didn't say whether Skew Protection is on, so treat it as possible.

**If the code ships first**, every page that reads progress, and every save, fails (`column "starred_at" does not exist`) until the migration runs. No data is lost: run the migration and the app works again without a redeploy.

## Option A: `npm run db:migrate`
`DATABASE_URL=<production URL> npm run db:migrate` applies exactly this, in one transaction, and records it. Expect `Migrations: 1 applied now, 11 in total.`

## Option B: the Neon tools, by hand
Run these as **one transaction** (for example `run_sql_transaction`), in this order. Statements 1 to 3 are those of `db/migrations/0010_m9_stars_in_progress.sql`, split at each `--> statement-breakpoint`.

```sql
-- 1
ALTER TABLE "progress" ADD COLUMN "starred_at" timestamp with time zone;
-- 2
ALTER TABLE "progress" ADD COLUMN "started_at" timestamp with time zone;
-- 3
ALTER TABLE "progress" ADD CONSTRAINT "progress_started_not_done" CHECK (NOT "progress"."done" OR "progress"."started_at" IS NULL);
-- 4: the record db:migrate would write (same transaction)
INSERT INTO "drizzle"."__drizzle_migrations" ("hash", "created_at")
VALUES ('dffae75fd59faa556025162e9265456e409b6ebea5fd46a0582717c3508b9d9e', 1796821599905);
```

`hash` is the SHA-256 of the file `db/migrations/0010_m9_stars_in_progress.sql`, byte for byte, and `created_at` is its `when` in `db/migrations/meta/_journal.json`. `tests/unit/migration-0010.test.ts` fails if either value here no longer matches the file. **If the file changes in review, recompute the hash** (in `web/`) and update it here:

```sh
node -e "const c=require('crypto'),fs=require('fs');console.log(c.createHash('sha256').update(fs.readFileSync('db/migrations/0010_m9_stars_in_progress.sql').toString()).digest('hex'))"
```

The migrator decides what to apply by `created_at` only, so a later `npm run db:migrate` skips 0010 as long as this row is there.

## Verification queries
They print counts, names and hashes only, never note or link text, emails or ids.

### Before
```sql
-- 1. Applied migrations: expect 10, the last at 1796794991591.
SELECT count(*) AS migrations, max(created_at) AS last FROM drizzle.__drizzle_migrations;
-- 2. Neither column nor the check exists yet: expect 0 | 0.
SELECT (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'progress'
          AND column_name IN ('starred_at', 'started_at')) AS new_columns,
       (SELECT count(*) FROM pg_constraint WHERE conname = 'progress_started_not_done') AS new_check;
-- 3. A fingerprint of the progress data and the event count (hashes and counts only): note the values.
SELECT count(*) AS progress_rows,
       md5(string_agg(user_id || '|' || item_id || '|' || done::text || '|' || md5(note) || '|' || md5(link) || '|'
         || coalesce(extract(epoch FROM done_at)::text, '-') || '|' || extract(epoch FROM updated_at)::text, ',' ORDER BY user_id, item_id)) AS fingerprint,
       (SELECT count(*) FROM progress_event) AS events
FROM progress;
```

### After
```sql
-- 1. Same progress rows, fingerprint and event count as before.
SELECT count(*) AS progress_rows,
       md5(string_agg(user_id || '|' || item_id || '|' || done::text || '|' || md5(note) || '|' || md5(link) || '|'
         || coalesce(extract(epoch FROM done_at)::text, '-') || '|' || extract(epoch FROM updated_at)::text, ',' ORDER BY user_id, item_id)) AS fingerprint,
       (SELECT count(*) FROM progress_event) AS events
FROM progress;
-- 2. Nothing is starred or in progress yet: expect 0 | 0.
SELECT count(*) FILTER (WHERE starred_at IS NOT NULL) AS starred,
       count(*) FILTER (WHERE started_at IS NOT NULL) AS in_progress
FROM progress;
-- 3. The columns: expect starred_at and started_at, both timestamp with time zone, YES, no default.
SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'progress' AND column_name IN ('starred_at', 'started_at')
ORDER BY ordinal_position;
-- 4. The check: expect one row, CHECK ((NOT done) OR (started_at IS NULL)).
SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'progress_started_not_done';
-- 5. Migrations: expect 11, the last at 1796821599905 with the hash above.
SELECT count(*) AS migrations, max(created_at) AS last,
       (SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1) AS last_hash
FROM drizzle.__drizzle_migrations;
```

## If it fails
- **The migration stops** part-way: the transaction rolls back by itself and nothing changes. Check the "Before" queries, fix the cause, run it again.
- **After applying, before merging**: the old app works unchanged. Either merge M9 or roll back as below.

## Rollback
Stars and In progress saved since the release are lost; ticks, notes, links and events are not touched.
1. Roll the app back to the previous deployment in Vercel (instant rollback; revert the merge on `main` afterwards so the next push doesn't redeploy M9).
2. **Straight away**, drop the check: once anything is In progress, the old code ticking that item would break it (`failed` on save).
   ```sql
   ALTER TABLE "progress" DROP CONSTRAINT "progress_started_not_done";
   ```
   With only that, the old app works fully against the new columns (it never reads them). Stop here to roll forward again later without losing stars: re-add the check after clearing start times on done rows (`UPDATE progress SET started_at = NULL WHERE done AND started_at IS NOT NULL;` then statement 3 above).
3. To remove M9 entirely, in one transaction:
   ```sql
   ALTER TABLE "progress" DROP CONSTRAINT IF EXISTS "progress_started_not_done";
   ALTER TABLE "progress" DROP COLUMN "starred_at", DROP COLUMN "started_at";
   DELETE FROM drizzle.__drizzle_migrations WHERE created_at = 1796821599905;
   ```
4. Run the "Before" queries: 10 migrations, no new columns or check, the same fingerprint if nothing was ticked, noted or linked in between.
5. Last resort: restore from the backup branch taken before the migration.
