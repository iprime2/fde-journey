# M12: Weekly plan (design and scope)

Status: v0.2, 2026-12-10. **Approved by the owner on 2026-12-10**, with every proposed default (see "Decided by the owner" at the end). Scope set by the lead from `PLAN.md` section 7, candidate new section 2: "Weekly plan (classes, tasks due, revision due)". `M10-DESIGN.md` lists it under "Out of scope" as the place that will read due revisions. The owner chose it as M12 on 2026-12-10, with four defaults (section 10).

## Why
The app already knows most of what a week holds, but each piece lives on its own page:
- Scaler classes (Monday, Wednesday and Friday, `content/schedule.ts`);
- revisions due (M10, `/log`);
- items starred or In progress (M9);
- job next steps with a due date (M8a);
- the weekly goal (M5b, Insights).

What it doesn't know is what the person **decided** to do this week. Today that lives in a Claude chat or in the person's head, so nothing checks it at the end of the week and unfinished work silently drops off.

M12 adds one page that shows the week in one place and holds a short, personal list: "this week I'll do these".

## Goal
- A private **Plan** section: the current week, with what's fixed (classes), what's due (revisions, job next steps) and what the person planned.
- Planning is quick: pick any item the person can see, or type a short task.
- Unfinished entries are offered for the next week, never moved by themselves.
- Home shows today's part of the plan.
- A Claude session can read the plan from the export, so "make me a weekly plan" starts from the real one.

It is a short weekly list, not a calendar or a time tracker: no hours, no time blocks, no reminders.

## Scope: M12a (this milestone, migration 0013)

### 1. A new section, "Plan"
- A new switchable section `plan` with its own page `/plan`, in the menu **after Home** (it's about the week across all sections). Settings' Sections card gets a "Weekly plan" switch.
- **Off for new users, on for the owner** (migration 0013 sets the owner's row, as 0009 and 0011 did, but only when the database holds exactly one user; production has more than one, so there the owner turns Plan on in Settings after the deploy).
- When the section is off, the page shows the existing "hidden section" banner and the data stays saved. The Home card is hidden too.

### 2. The week
- A week runs **Monday to Sunday in the person's time zone** (M5c). That is the week the weekly goal already uses (`weekStartOf` in `lib/dates.ts`), so "this week" means the same thing everywhere in the app.
- The page opens on the current week. **Previous** and **Next** buttons move one week; "This week" comes back. The URL holds the week (`/plan?week=2026-12-14`), so a link opens the same week. A date that isn't a Monday is moved to its week's Monday.
- Weeks before this one are **read-only** except for ticking (so a forgotten tick can still be recorded). Planning reaches at most **4 weeks ahead**.

### 3. Filled in automatically (read-only, nothing stored)
Shown in the week's days, each with a small label so it's clear the app put it there:
- **Scaler class**, 09:00 to 11:30 IST, on Monday, Wednesday and Friday, shown in the person's own time zone. Only when the Scaler section is on.
- **Revision due**: topics whose next revision falls in the week (M10), on their due day; overdue ones on today, in the danger colour with "Overdue by N days". Links to the topic page. Only when the Log section is on.
- **Job next step**: applications whose next step is due in the week (M8a), on that day; in the current week, overdue ones (including those due before the week) on today, like revisions. Links to the application. Only when the Jobs section is on.
- **Weekly goal**: "5 of 8 done this week", in the page header of the current week, when the person has a goal (M5b). The count is Insights' own, so the two always agree.

### 4. Planned entries
An entry is one of two kinds:

| Kind | What it is | Done means |
|---|---|---|
| **Item** | Any item the person can see: a roadmap task, a learning resource, a paper or book, a Scaler class, a course, a certification or project task, a career step, or an admin-added item. Checked like saves elsewhere. | The item itself is done. There is one tick: ticking it on the plan ticks the item (the same save as everywhere else), and ticking it on its own page shows here. |
| **Task** | A short line of free text, 1 to 120 characters ("Rewatch CMU lecture 3") | Its own tick, stored on the entry |

Both kinds can have:
- an optional **day** (Monday to Sunday). Entries without a day sit in "Any day this week";
- an optional **note**, up to 300 characters.

Rules:
- An item can appear **once per week**. An item that's already done can't be planned ("Already done on 4 Dec").
- At most **15 entries per week** (decision 2). Past that, adding one says so.
- Entries can be edited (day, note, task text), and removed. Removing an item entry never unticks the item.
- Each entry shows "Added by Claude" as a chip when a mentor session added it (M12b; nothing writes it in M12a).

### 5. Adding entries
- **"Plan something"** opens a Dialog with two tabs:
  - **Pick an item**: a search box over every item the person can see, by title and section. It suggests their **In progress** and **starred** items first, since those are the likeliest picks. Items already planned this week or already done are shown but disabled, with the reason.
  - **Write a task**: one line, plus an optional day.
- The Dialog stays open after adding, so several can be added in a row. It announces each one ("Added: Chunking strategies, Wednesday").

### 6. Carry-over
- When the person opens the current week and **last week has unfinished entries**, a banner asks: "3 entries from last week aren't done. Move them to this week?" with **Move them**, **Choose…** and **Not now**.
- **Choose…** lists them with tick boxes. Moving creates new entries in this week (day cleared, note kept) and marks the old ones "Moved to the week of 14 Dec". Last week's view keeps them, so the history stays true.
- **Not now**, or a move, answers the banner for that week (`user_settings.plan_carryover_dismissed`). Nothing moves by itself (decision 3).
- Moving respects the 15-entry limit and skips items that got done or are already planned this week.

### 7. The page `/plan`
- **Header:** the week ("14 to 20 Dec"), Previous / This week / Next, "N of M planned done" (moved and unavailable entries don't count), and the weekly goal line.
- **Days:** Monday to Sunday, with today highlighted. On a phone, one column with today's day open and the rest collapsible; on a wide screen, the days in a list with the automatic rows and planned entries together, automatic rows first.
- **Any day this week:** entries without a day.
- **Empty week:** "Nothing planned yet" with **Plan something**, and below it the person's In progress items as one-tap suggestions.
- Phone first: one column at 320 px, no sideways scroll from 320 to 1920 px, light and dark, keyboard and screen-reader use as in the rest of the app. Ticks use the existing row and tick components.

### 8. Home
A **"This week's plan"** card when the section is on:
- today's planned entries (up to three, "and N more"), each tickable from the card;
- "N of M planned done this week";
- a link to `/plan`.

When nothing is planned this week, the card shows one line, "Plan your week", linking to `/plan`. It doesn't show at all on the person's first visit (the first-visit banner and tour come first).

### 9. Limits and saves
- At most **15 entries per week** and **4 weeks ahead**.
- Saves follow the existing rules: the person is signed in and active, read-only mode refuses, the stale-tab guard (`updatedAt`) applies to edits, and every write records activity.
- **Insights:** ticking an item entry is the item's own completion and counts as before. Ticking a task counts as an active day but **not** as a completion (tasks aren't roadmap items), the same rule as M10's revisions. Planning or moving entries counts as nothing.

## 10. The four defaults (chosen with the owner, 2026-12-10)
1. The week starts on **Monday**. It is fixed, matching the weekly goal, not a setting.
2. At most **15 planned entries per week**.
3. Carry-over **asks first**; nothing moves by itself.
4. Claude **writing** to the plan comes in **M12b**. M12a only lets Claude read it.

## Claude sessions
### Reading (M12a)
The Claude export (`GET /api/export`) gains a `weeklyPlan` block while the section is on: the current week and the 4 weeks before and after it. Each entry has the week, day, kind, item id or task text, note, done (for items, the item's own state), moved-to week and source. Nothing is added unless the code names it, as with `jobs` and `learningLog`.

### Writing (M12b, later)
- `POST /api/plan`, for an export key with a new **"Can add to my weekly plan"** switch, off by default and fixed when the key is made (the same model as M10's "Can add to my learning log").
- It can add entries, set a day or note, and remove entries **that Claude added**. It can't tick or untick anything, and can't touch entries the person added.
- Same shape as `POST /api/log`: up to 20 operations, all or nothing, `ref` for safe retries, shared rate limit.
- Not started until the owner has made a write-enabled key and the app's host can be reached from a cloud session (both owner's steps, through approval prompts).

### Skill update (same pull request as M12a, no personal data)
`fde-progress-tracker`: "make me a weekly plan" reads `weeklyPlan` from the export when the session can reach it, and proposes entries for the person to add in the app (until M12b lets it add them itself).

## Rules
- **Private to the person.** Every query is scoped to the session user, and the static isolation guard covers the new table. **Admins never see plans**: not on the Users list, not in counts, not in the audit log. Nothing here is shared.
- **Dates** (week, day) are dates in the person's time zone, never times. Scaler class times are converted from IST for display only.
- **Text** (task, note) is cleaned one line at a time like content titles and shown as text only.
- An item entry whose item is later **hidden** (an admin-hidden `content_item`, or a section turned off) stays in the plan, greyed, with "Not shown: section off" or "No longer available", and can be removed.

## Data (migration 0013, additive)
- `user_settings.show_plan boolean not null default false`, with the owner's row set to true.
- `user_settings.plan_carryover_dismissed date` (nullable): the Monday of the week whose carry-over banner was answered ("Not now" or a move).
- `plan_entry`:
  - `id uuid`, `user_id` (→ user, on delete cascade);
  - `week_start date`, checked to be a Monday (`extract(isodow from week_start) = 1`);
  - `item_id text` (nullable) and `title text` (nullable), with a check that **exactly one** is set; `title` 1 to 120 characters;
  - `day smallint` (nullable, 1 = Monday to 7 = Sunday);
  - `note text` (nullable, up to 300 characters);
  - `done_at timestamptz` (nullable; only for tasks: a check keeps it null when `item_id` is set, because an item's done state is the `progress` row);
  - `moved_to_week date` (nullable, a Monday, later than `week_start`);
  - `source` (`app` or `claude`), `created_at`, `updated_at`.
  - A unique index on (`user_id`, `week_start`, `item_id`) where `item_id` is not null, and an index on (`user_id`, `week_start`).
- The 15-per-week limit is checked in the save, inside the same transaction as the insert.
- Code from before the migration keeps working, because it never reads the new column or table. The usual release order holds: rehearse on a temporary Neon branch (before and after queries plus the progress fingerprint), back up production, migrate production with the owner's separate yes (`SET LOCAL lock_timeout = '5s'`, plus the `drizzle.__drizzle_migrations` row), then merge.

## Exports and account
- **Download my data** includes plan entries (no ids).
- **The Claude export** includes them as described above.
- **Deleting the account** deletes them (cascade). The privacy page adds the weekly plan to what's stored, and to the list of things owners don't read.

## The tour (M11)
The tour's last step gets one more optional sentence, like the learning log's: "Plan, in your menu, holds what you mean to do this week." Only when the section is on. The tour stays at six steps.

## Out of scope for M12a (later, M12b or never)
- Claude adding to the plan (M12b, above).
- A "Plan this week" action on an item's own row, on every section page. (The Dialog's picker covers it in M12a.)
- Push or in-app reminders for planned entries or due revisions.
- Calendar sync (Google Calendar or any other), time blocks and study hours.
- Reordering entries by dragging. Entries are ordered by day, then by when they were added.
- Recurring tasks ("every Sunday: weekly review").
- An Insights card for plan completion over time.

## Tests
- **Unit (PGlite):**
  - every check and limit (exactly one of item or task, Monday weeks, 15 per week, 4 weeks ahead, lengths);
  - an item planned twice in a week refused; an already-done item refused;
  - ticking an item entry writes the item's progress, and the item's own tick shows on the plan;
  - a task tick counts as an active day but not a completion;
  - carry-over: move all, choose some, skip done or already-planned items, the limit;
  - "this week" across time zones and Sunday-to-Monday midnight;
  - automatic rows per section switch (Scaler, Log, Jobs off and on);
  - scoping (another user's entry id answers not-found), read-only and inactive refusals;
  - export contents; account deletion;
  - the isolation guard probes for the new table;
  - migration 0013 (data kept, owner switched on, constraints).
- **End-to-end (Playwright, phone and desktop width):**
  - turn the section on, plan an item and a task, tick both, see Home's card;
  - week navigation and the URL;
  - the carry-over banner (move, choose, not now);
  - the hidden-section banner;
  - no sideways scroll at 320 px.

## Decided by the owner (2026-12-10)
1. ~~Approve M12a as scoped?~~ Yes, build it.
2. ~~Menu place?~~ After Home.
3. ~~Suggestions in an empty week?~~ In progress and starred items, In progress first.

The lead's answers to the UX questions (design spec 15.19) are recorded there and reflected above.
