# M10: Learning log and spaced revision (design and scope)

Status: v0.2, 2026-12-09. **Approved by the owner on 2026-12-09**, with every proposed default (see "Decided by the owner" at the end). Scope set by the lead from `PLAN.md` section 7, candidate new section 3: "Learning log, quiz results and spaced revision, so the private mentor notes are reachable from cloud sessions". The decisions below are defaults the owner can change. Anything that needs the owner's call is listed under "Open for the owner" at the end.

## Why
Today the learning log is a Markdown file in the private `mentor/` folder on the owner's Mac. A cloud session can't see it, so every cloud session starts by asking the owner to paste it, and nothing a cloud session learns gets back into the file unless the owner copies it over by hand. The spaced-revision dates in it (the `fde-progress-tracker` skill's +3, +7 and +21 days) are kept by hand, and nothing reminds anyone when a revision is due.

M10 moves the structured part of the log into the app: each person's own database rows, never the public repo. It gives the mentor sessions a narrow, revocable way to read and add to the log.

## Goal
- A private **Log** section where a person keeps the topics they've learned, when each one is next due for revision, the results of quick revision quizzes, and their open weak areas.
- "What should I revise today?" is answered on Home without opening anything.
- A Claude mentor session can read the log through the existing export, and record a topic, a quiz result or a weak area through a new endpoint, without the owner pasting anything.

It is a study log, not a flashcard app: the app holds no question bank, doesn't run quizzes itself and doesn't grade anything. The quiz happens in a Claude session (or in the person's head), and the app records the result.

## Scope: M10a (this milestone, migration 0011)

### 1. A new section, "Log"
- A new switchable section `log` with its own page `/log`, in the menu after Insights. It sits there because it's about the person's learning across sections, not one section's content. Settings' Sections card gets a "Learning log" switch.
- **Off for new users, on for the owner** (migration 0011 sets the owner's row, as 0003 and 0009 did).
- When the section is hidden, the page shows the existing "hidden section" banner and the data stays saved. The Home card is hidden too, and the mentor endpoint refuses writes with "The learning log is turned off in Settings."

### 2. A topic
| Field | Rules |
|---|---|
| Topic | Required, one line, 1 to 120 characters, unique per person, ignoring letter case ("Chunking strategies") |
| Linked item | Optional: one item id the person can see (`l1-3`, `r1-1-3`, `s2-4`, `pp7`, `cr14` …), checked like saves elsewhere. The topic page links to the item. |
| First learned | Date, default today in the person's time zone, editable, never in the future |
| Confidence | Optional, 1 to 5 |
| Revision stage | 0 to 3, set by the rules in section 4. Never typed in directly. |
| Next revision | Date, or none when the topic is **Learned** (section 4). Set by the rules and editable ("Move to …"). |
| Notes | Optional, up to 2,000 characters, plain text |
| Added by | "You" or "Claude", shown as a small chip so the person can see what a mentor session wrote |

### 3. A revision (quiz result)
| Field | Rules |
|---|---|
| Date | Default today, editable, never in the future and not before the topic's first-learned date |
| Result | **Good**, **Shaky** or **Missed**. This is what moves the schedule. |
| Score | Optional, "2 of 3": both whole numbers, out of 1 to 20, score from 0 up to that number |
| Note | Optional, up to 1,000 characters ("Mixed up recall and precision") |
| Added by | "You" or "Claude" |

The questions and the person's full answers are **not** stored. The score and a one-line note are enough to plan from, and this keeps the most personal material out of the database. It's an open question below.

### 4. Spaced revision rules
These are the `fde-progress-tracker` skill's intervals, made exact so the app and the mentor sessions agree.
- Intervals by stage: stage 0 → 3 days, stage 1 → 7 days, stage 2 → 21 days.
- A new topic starts at stage 0, due on first learned + 3 days.
- A revision on date *d*, counted from *d* (not from the old due date, so a late revision isn't punished twice):
  - **Good:** move up one stage and fall due *d* + that stage's interval. A Good at stage 2 makes the topic **Learned**: no next revision.
  - **Shaky:** keep the stage and fall due *d* + the same interval.
  - **Missed:** back to stage 0 and fall due *d* + 3. The form offers "Add as a weak area" with the topic's name filled in.
- **Learned** topics leave the due lists. "Revise again" on the topic page puts the topic back at stage 0, due today + 3.
- "Due" means the next revision is today or earlier, in the person's time zone. "Overdue by N days" is shown in the danger colour, never by colour alone.
- A revision recorded with a date earlier than the topic's latest revision is saved in the history, but it doesn't move the schedule. Only the latest revision does.

### 5. Weak areas
- A short list: text (1 to 200 characters, one line), optionally tied to a topic, with an "opened on" date.
- **Resolve** moves an area to "Resolved (N)", collapsed, with its date. **Reopen** brings it back.
- At most 50 open weak areas. Past that, adding one says so.

### 6. Current focus
One line on the Log page (up to 200 characters, optional), for example "RAG evaluation this week". It's what the template's "Current focus" heading holds. It's stored in `user_settings`.

### 7. The page `/log`
- **At the top:** "N due today" (overdue ones counted in it), "N learned", "N open weak areas", and the current focus with an Edit button.
- **Due for revision:** topics due today or overdue, oldest due first. Each row has **Record revision**, which opens a short Dialog with Result, Score and Note. It saves at once and shows the new due date in the toast ("Next revision: 16 Dec").
- **Topics:** every topic that isn't learned, soonest due first; then "Learned (N)", collapsed. Each row shows the name, the stage as a chip ("3-day", "7-day", "21-day"), the due date, confidence if set, and the "Claude" chip when Claude added it.
- **Weak areas:** open ones, then "Resolved (N)", collapsed.
- **Search and filter** use the existing toolbar: text search over topic names and notes, and a filter for Due, Weak area, Learned, Added by Claude.
- **"Add topic"** opens a short form (topic, first learned, linked item). The rest can be filled in later.
- **The topic page** `/log/{id}` has the full form, the revision history ("Good 2/3, 4 Dec · Shaky, 11 Dec"), Record revision, Revise again (for learned topics), and **Delete**. Delete asks first in the destructive Dialog and removes the topic and its revisions for good. A weak area tied to the topic stays, with its link cleared.
- Phone first: one column at 320 px, no sideways scroll from 320 to 1920 px, light and dark, keyboard and screen-reader use as in the rest of the app.

### 8. Home
A **"Revision due"** card appears when the section is on and something is due: up to three topic names, "and N more", and a link to `/log`. Nothing is shown when nothing is due. Home doesn't get louder for a learner who isn't using the log.

### 9. Limits
- At most **500 topics** and **50 revisions per topic** per person. Past those, saving says so.
- Saves follow the existing rules: the person is signed in and active, read-only mode refuses, the stale-tab guard (`updatedAt`) applies to the edit forms, and every write records activity.

## The mentor endpoint (for Claude sessions)
This is the part that removes the paste.

### Reading
The existing Claude export (`GET /api/export`) gains a `learningLog` block: topics with their revisions, weak areas and the current focus, field by field as with `jobs`. Nothing is added unless the code names it. It's included only while the section is on.

### Writing: `POST /api/log`
- **Who:** an export key that has **"Can add to my learning log"** turned on. Settings' export-key card gets that switch when a key is made. It's off by default and can't be turned on later: to change it, make a new key and revoke the old one. A key without it gets 403 here and keeps working for the read-only export.
- **What it can do**, and nothing else:
  - add a topic, or update one found by its name (confidence, notes, linked item);
  - record a revision on a topic, found by its name;
  - add a weak area, or resolve an open one found by its exact text;
  - set the current focus.
- **What it can't do:** delete anything, tick or untick any progress, touch jobs, settings, other sections, or any other person's data. Deleting stays in the app, done by the person.
- **Shape:** one JSON body of up to 20 operations and 16 KB, all validated with the same rules as the app's forms. All of them are saved, or none ("Operation 3: the score is more than the out-of number."). Each operation may carry a `ref` (up to 64 characters). A second request with the same `ref` is answered with the first one's result and writes nothing, so a retried request never records a revision twice.
- **Answer:** for each operation, what changed and the topic's new next-revision date, so the session can tell the person "Next revision: 16 Dec".
- **Limits:** it shares the key's 60 requests an hour with the export (429 after that). Every write is marked "Added by Claude".
- **Logs** hold names and codes only, never the key, the person or the text, as the export does.

### Reaching it from a cloud session
The app's host is not on this cloud environment's allowed-hosts list today, which is why curl to the site is blocked. Once M10 ships, the owner would:
1. Make a key with "Can add to my learning log" in Settings.
2. Allow the app's host in the environment's network settings, and save the key as a **network secret** for that host (Bearer). The proxy adds it to requests itself, so the key never appears in a chat, a file or the repo. A Claude session asks for both through its environment tools, and the owner approves each one.

Both are the owner's steps, done after the merge. M10a ships without them, and the app works with or without them.

### Bringing the current log over
The app doesn't parse Markdown. A Claude session on the owner's Mac, where `mentor/learning-log.md` exists, reads the log and sends its topics, dates and weak areas through `POST /api/log` (or the owner pastes the log into a cloud session that can reach the endpoint). The session shows the list before it sends anything. First-learned and revision dates are kept as written.

### Skill and instructions update (same pull request, no personal data)
- `fde-progress-tracker`: read the log from `/api/export` when the session can reach it, and record through `POST /api/log`. Fall back to `mentor/learning-log.md` when it can't, as today. The spaced-revision rules in the skill are replaced by a pointer to section 4 above.
- `CLAUDE.md`, "Start of every session": try the export first, and only then ask for a paste.
- The **profile**, the **interview log** and the rest of `mentor/mentor-context.md` stay in the private notes. See "Out of scope".

## Rules
- **Private to the person.** Every query is scoped to the session user (or to the key's user on the endpoints), and the static isolation guard covers the new tables. **Admins never see the log**: not on the Users list, not in counts, not in the audit log. Nothing here is ever shared.
- **Dates** (first learned, revision dates, due, overdue) are dates in the person's time zone (M5c), never times.
- **Text** is cleaned one line at a time like content titles (control and direction-override characters dropped) and shown as text only. Notes keep their line breaks.
- **Insights:** recording a revision counts as an active day, but not as a completion. Topics don't change any section's progress counts. (Charts for revisions are out of scope.)

## Data (migration 0011, additive)
- `user_settings.show_log boolean not null default false`, with the owner's row set to true. `user_settings.current_focus text` (null, or 1 to 200 characters).
- `export_token.can_write_log boolean not null default false`.
- `learning_topic`: `id uuid`, `user_id` (→ user, on delete cascade), `name`, `item_id` (nullable), `first_learned date`, `confidence smallint` (nullable, 1 to 5), `stage smallint` (0 to 2), `next_revision date` (nullable: null is Learned), `notes`, `source` (`app` or `claude`), `created_at`, `updated_at`. A unique index on (`user_id`, `lower(name)`), an index on (`user_id`, `next_revision`), and a check for every length and range.
- `learning_revision`: `id`, `topic_id` (→ learning_topic, on delete cascade), `user_id`, `revised_on date`, `result` (`good`, `shaky` or `missed`), `score`, `out_of` (both null, or 0 ≤ score ≤ out_of ≤ 20), `note`, `source`, `created_at`. An index on (`user_id`, `topic_id`), which every read (all scoped to the person) and the cascade from a deleted topic use.
- `weak_area`: `id`, `user_id` (→ user, on delete cascade), `text`, `topic_id` (the key is (`topic_id`, `user_id`) → learning_topic (`id`, `user_id`), so only the same person's topic; on delete set null (`topic_id`) only, written by hand in the migration), `opened_on date`, `resolved_on date` (nullable), `source`, `created_at`, `updated_at`. Indexes on (`user_id`, `resolved_on`) and on `topic_id`.
- `log_request`: `user_id` (→ user, on delete cascade), `ref`, `op_hash` (SHA-256 of the operation as sent), `result jsonb`, `created_at`, unique on (`user_id`, `ref`). It keeps the answer to each endpoint operation that carried a `ref`, so a retry of the same operation is answered from it; the same `ref` with a different operation is refused. Rows older than 30 days are deleted on the person's next log write, in the app or through the endpoint. It holds the answer that was sent, nothing more.
- Code from before the migration keeps working, because it never reads the new columns or tables. So the usual release order holds: rehearse on a Neon branch, migrate production with the owner's separate yes, then merge.

## Exports and account
- **Download my data** includes topics, revisions, weak areas and the current focus (no ids).
- **The Claude export** includes them, as described above, while the section is on.
- **Deleting the account** deletes them (cascade). The privacy page lists the learning log among what's stored, and its owner bullet adds it: "… and they don't read your notes, links, Weekly notes, job applications or learning log."

## Out of scope for M10a (later, M10b or never)
- Push or in-app reminders when a revision is due (M6b's push could carry it later).
- A "Revise" chip on the linked roadmap item, and adding a topic from an item's row.
- An Insights card: revisions per week, Good rate, topics learned over time.
- The **Weekly plan** (candidate section 2). It will read due revisions from here.
- The profile, interview log, assignments and projects tables of the Markdown template, and anything else in `mentor/mentor-context.md`: they stay private notes.
- Questions and answers of quizzes, flashcards, the app running a quiz itself, importing Markdown in the app.
- Letting the endpoint delete or edit revisions.

## Tests
- **Unit (PGlite):**
  - every check and limit;
  - the schedule rules for each result and stage, Learned and Revise again;
  - a back-dated revision not moving the schedule;
  - "due" across time zones and midnight;
  - scoping (another user's topic id answers not-found);
  - read-only and inactive refusals;
  - the 500 and 50 limits;
  - export contents;
  - account deletion;
  - the isolation guard probes for the new tables;
  - migration 0011 (data kept, owner switched on, constraints).
- **Endpoint:**
  - 401 without a key, 403 for a read-only key, and refusals for a revoked key, an inactive user and a hidden section;
  - all-or-nothing on a bad operation;
  - `ref` replays;
  - the 60-an-hour limit shared with the export;
  - the body size and operation count limits;
  - it can't reach another person's topic by name;
  - nothing personal in its logs.
- **e2e (desktop and phone):**
  - turn the section on, add a topic, record Good, Shaky and Missed, and see the due date move;
  - Missed offers a weak area;
  - resolve and reopen a weak area;
  - the Home card appears and disappears;
  - edit the current focus;
  - search and filter;
  - delete with the Dialog;
  - the hidden-section banner;
  - a write-enabled key is made in Settings;
  - no sideways scroll from 320 to 1280 px.

## Decided by the owner (2026-12-09)
1. ~~Approve M10a as scoped?~~ Yes, build it.
2. ~~Write access for Claude?~~ A "Can add to my learning log" switch on the export key, set when the key is made.
3. ~~Intervals?~~ 3, 7 and 21 days, then Learned.
4. ~~Quiz detail?~~ Score and a one-line note only; no questions or answers.
5. ~~Default for new users?~~ Off, like Jobs; on for the owner.
6. ~~Name in the menu?~~ "Log".
