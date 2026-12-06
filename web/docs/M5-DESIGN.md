# M5: Insights dashboard (design and scope)

Status: v0.1, 2026-11-26. Scope set by the lead from `PLAN.md` section 13. The owner is busy studying, so the decisions below are defaults they can change. Anything that needs their call is under "Open for the owner".

## Goal
A per-user **Insights** page that shows how their learning is going week by week. It only shows what the app already records, it never shows anyone else's data, and every chart also comes as a table.

## Scope: M5a (this milestone, no migration)
New page `/insights`, signed-in and active users only, behind the same gate as every app page.

1. **This week at a glance.** Completions this week compared with last week, the current weekly streak and the longest one. A streak counts weeks with at least one completion; the current week counts once it has one.
2. **Completions per week.** The last 12 weeks, split by kind:
   - roadmap tasks (`l`);
   - learning resources (`r`);
   - reading (`pp`, `bk`);
   - Scaler classes (`s`), only if Scaler is shown and unlocked for this user;
   - certification prep (`c`);
   - courses (`cr`);
   - projects and career (`p`, `k`), only if those sections are shown.
3. **Active days.** A calendar heatmap of days with any save (a tick, an untick, or a note or link saved) over the last 26 weeks, plus the count of active days in the last 30.
4. **Current phase.**
   - Done and total tasks for the phase whose dates include today, and the days left.
   - A projected finish date at the recent pace (completions over the last 4 weeks). Show it only with at least 2 completions in that window; otherwise say there isn't enough recent activity to project.
5. **Certifications.** For each certification in the user's shown sections: its target date and days left, and prep tasks done out of total.
6. **This month.** Notes saved and learning resources finished since the 1st.

## Rules
- **Weeks** start on Monday, in IST (Asia/Kolkata), the same as Admin's "this week" (M4-DESIGN 10). Personal time zones come later (M5c; see "M5b: weekly goal" below).
- **Completions** count items that are done now, by the week of their `done_at`. An item ticked and then unticked doesn't count, so the charts always agree with the done counts on every other page.
- **Activity** (the heatmap and active days) reads `progress_event`. Every save writes one row, kept since the M4a release on 2026-11-26. Earlier days use `done_at` only, as a best effort, and the page says so in one line.
- **Hidden or locked sections** never appear: their kinds are left out of the charts and totals. A hidden section's data stays saved.
- **Privacy:**
  - Every query is scoped to the session user, and the static isolation guard covers the new queries.
  - Nothing reads note or link text; only that a note was saved.
  - Admin pages don't change.
- **Charts:**
  - Plain SVG made in React on the server, with no chart library: no new dependency, nothing extra to download, and colours from the existing tokens.
  - Accessible and colour-blind safe: direct labels where they fit, never colour alone, and every chart has a matching table that can be shown.
  - Light and dark, from 320 px to 1920 px, with no sideways scrolling.
  - Motion respects reduced-motion.
- **Empty and new users:** each card has a helpful empty state ("Tick your first item to start your weekly chart"), never a broken or zero-only chart.
- **Speed:** one round of queries per page load (events from the last 26 weeks and the user's progress rows), computed in `lib/insights.ts` as pure, unit-tested functions. The page streams like the other pages.

## Navigation
Insights is always shown, with no Settings switch. In the sidebar it goes right after Home. On phones it goes in More, so nobody's bottom bar changes. Home gets a small "This week: N done · streak N" link to `/insights`; the designer decides where.

## Out of scope for M5a
- **M5b (needs a migration and the owner's yes):** a personal weekly target in Settings ("Weekly goal" card); built 2026-12-06, see "M5b: weekly goal" below. The personal time zone moved to M5c.
- **Usage telemetry** (Vercel Web Analytics or Speed Insights): needs a privacy page update and the owner's yes.
- **Phase burn-up line over time:** add later if the 12-week chart isn't enough.
- **Admin-wide insights:** Admin Overview stays as it is.

## Open for the owner (asked later, not blocking M5a)
1. ~~Turn on M5b: a weekly target and a personal time zone?~~ The owner approved releasing the weekly goal (M5b) with migration 0006 on 2026-12-06, and chose the personal time zone (M5c) as the next item on 2026-12-06 (see "M5c: personal time zone" below).
2. Vercel Web Analytics (page views, no cookies) on the privacy page: yes or no?

## Rules decided during the build (data layer)
1. **Activity window:** 26 whole weeks, Monday to Sunday, ending with this week. The event query starts at 00:00 IST on the first Monday.
2. **Hidden or locked kinds:** left out of activity and the month's note count too, not just the charts. Weekly notes (`journal`) always count. Only ids that exist in the content are counted.
3. **Scaler:** needs to be both shown and unlocked. Locked always wins.
4. **Done with no `done_at`, or a future one:** counts in the phase and certification totals, but in no week.
5. **Estimates from `done_at`:** only for days before 2026-11-26 (IST). From that day on, only events count.
6. **"Notes saved":** counts the items whose note was saved this month, each once. Notes autosave while typing, so counting saves would inflate it (changed after the design review).
7. **Pace:** the last 28 days, today included (IST).
   - Finish date = today + ceil(remaining × 28 / recent).
   - "On track" means the finish date is on or before the phase's end date.
   - A finished phase shows "complete" instead of a projection.
8. **Current phase:** chosen the same way as on Home (`pickCurrentPhase`). Outside every phase's dates, the fallback phase is shown, marked as outside its dates.
9. **Certification target dates:** read from the content's date text.
   - A month, a month range or a day range gives the last day named ("February–March 2027" becomes 31 Mar 2027).
   - Text that names no date ("After joining…") shows no countdown.
   - A test checks that every certification either parses or starts with "After".
10. **Projects and career:** separate kinds, because each has its own section switch.

## M5b: weekly goal (scope, lead, 2026-12-06)
The owner asked to carry on with the next app item; M5b was the lead's recommendation. This milestone ships the **weekly goal**. The **personal time zone** moves to a later M5c: every date in the app (Home, Roadmap's "This phase" and "This week" chips, the midnight refresh, Insights, Admin) is worked out in IST with a fixed offset, so a per-person zone has to change all of them together, and all current users are in India. Doing it only on Insights would make "this week" mean two different things.

**What the person sees**
- **Settings, card "Weekly goal"** (between Sections and Your data): an optional whole number of items per week, 1 to 50. Off by default. Save sets it; "Turn off" clears it. One line explains what counts.
- **Insights, "This week" tile:** with a goal, "5 of 8 done", a progress bar and "3 to go" or "Goal met". Without one, as today, plus a link "Set a weekly goal" to Settings.
- **Insights, "Done per week" chart:** a dashed line at the goal, labelled "Goal 8". The table gets a "Goal met" column. Weeks before today use today's goal (the app doesn't keep a goal history), and the chart says so in its sub line.
- **Home:** the Insights link reads "This week: 5 of 8 done · streak 3" when a goal is set.

**Rules**
- **What counts:** exactly what the "This week" tile already counts: items done now whose `done_at` falls in this IST week (Monday start), shown kinds only. Unticking an item removes it.
- **Streaks don't change:** a streak still counts weeks with at least one completion, not weeks that met the goal. Missing a goal shouldn't feel like losing a streak.
- **Storage:** migration `0006` adds `weekly_goal smallint` (null = off) to `user_settings`, with a check `weekly_goal BETWEEN 1 AND 50`. A user without a settings row gets one on first save (upsert), like the section switches.
- **Server validation:** an integer from 1 to 50, or null to turn it off; anything else answers a validation error. Session and active-user checks as for every Settings action.
- **Exports:** Download my data and the Claude export include `weeklyGoal` (a number or null).
- **No audit row:** it is the person's own setting, like section switches.
- **Release:** an additive, nullable column, so old code keeps working against the migrated database. Rehearse on a Neon branch, compare the fingerprint, migrate production, then merge.

## M5c: personal time zone (scope, lead, 2026-12-06)
The owner chose M5c as the next item on 2026-12-06. Today every date in the app is worked out in IST with a fixed +05:30 offset. M5c lets each person pick their time zone, and every date that is about **their own** journey follows it, all together, so "today" and "this week" mean one thing on every page.

**What the person sees**
- **Settings, card "Time zone"** (after Weekly goal, before Notifications on this device; anchor `#time-zone`): a list of time zones, India (Asia/Kolkata) by default. "Save time zone" saves the choice. When this device's time zone differs from the saved one, a line names it ("This device is set to London (Europe/London).") with a button, "Use this device's time zone", that selects it without saving (design spec 10.11.2). Nothing changes until the person saves: the app never switches zones on its own, because a phone abroad on holiday shouldn't move someone's weeks.
- **Everywhere their days count**, in their zone: Home (current phase, "This week" line, readiness countdown), the sidebar's "days left", Roadmap's "This phase" and "This week" chips, the "New" chip on Roadmap and Reading, Notifications' "Today" and "Yesterday", Insights (weeks, days, the month, pace, the weekly goal), the midnight refresh, and the date in the Download my data file name.
- **Insights** says which zone its weeks use: "Weeks run Monday to Sunday in your time zone, India (Asia/Kolkata)." (design spec 10.11.3)

**What stays in IST**
- **Scaler class times:** the classes are held in India, so "Next class" still works in IST and keeps the "IST" in its label.
- **Admin pages:** one shared view for every admin (sign-ups this week, user lists, content dates). They keep IST and already say so.
- **Content dates an admin picks** (the week of a reading item): content, not a person's day.

**Rules**
- **Weeks** still start on Monday, at 00:00 in the person's zone.
- **Real time-zone rules**, not fixed offsets: zones with daylight saving change offset during the year. A day starts at the first instant of that date in the zone (on the rare day a zone skips midnight, that is 01:00).
- **No zone history:** like the weekly goal, the whole history is counted in today's zone. After a change, past saves can move to the neighbouring day or week. Settings says so in one line.
- **Estimates before the event history began** (rule 5 above, days up to 2026-11-26) keep that date, read in the person's zone.
- **Names:** stored as an IANA name (the "Area/City" form, for example "Europe/London"). Old aliases are saved under today's name ("Asia/Calcutta" becomes "Asia/Kolkata"), so one zone has one name, whichever list the server or the browser uses. "UTC" is offered too.

**Storage and checks**
- **Migration `0007`** adds `time_zone text` (null = Asia/Kolkata) to `user_settings`, with a length check (1 to 64 characters). A user without a settings row gets one on first save (upsert), as for the weekly goal.
- **Server validation:** a name that the server's own time-zone data accepts and that is on the offered list, after aliases are mapped. Anything else answers a validation error. Session and active-user checks as for every Settings action. Choosing Asia/Kolkata stores it like any other choice.
- **Database:** the one query that groups saves per day (`readInsightRows`) uses the person's zone in SQL (`at time zone`). Postgres must know every zone the app offers, at the same offsets: `tests/unit/time-zone.test.ts` checks this on PGlite (all of Node's zones, 2026-12-06), and the release checks Neon (below). A zone Neon didn't know would make the Insights page fail for anyone who chose it.
- **Exports:** Download my data and the Claude export include `timeZone` (a name; Asia/Kolkata when never set).
- **No audit row:** it is the person's own setting.

**Release:** an additive, nullable column, so old code keeps working against the migrated database. Rehearse on a Neon branch, compare the fingerprint, migrate production, then merge. On the Neon branch, also check that its Postgres knows every offered zone:

1. In `web/`, print the list: `npx tsx -e 'import("./lib/time-zone.ts").then((m) => console.log(JSON.stringify(m.offeredZones())))'`
2. On the branch, paste it into `select z from json_array_elements_text('<the list>'::json) as z where z not in (select name from pg_timezone_names);`. It must return no rows. Any zone it returns would need to come off the offered list before release.

**Out of scope:** time-zone detection on sign-up, showing class times in the person's own zone, a per-person week start (Sunday), and time zones on Admin pages.
