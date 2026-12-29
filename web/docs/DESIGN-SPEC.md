# FDE Journey web app: design spec (v0.35)

Status: for M1 and later. v0.1 written 2026-11-25 against `PLAN.md` v0.1, which the owner approved on 2026-11-25 (GitHub sign-in for the owner's account only; job applications are the first new section after go-live; four agents plus one skill). v0.2 written 2026-11-25 after the M1 screen review. v0.3 written 2026-11-26 after the M2 screen review. v0.4 written 2026-11-26 for D1 (design refresh), phase 1; the `/login` mockup waits for the owner's approval. v0.4 updated 2026-11-26 after the D1 phase 1 build review, to record what was built and three rulings (see the last bullet below). v0.5 written 2026-11-26 for M4b, against `M4-DESIGN.md` and the owner's decisions of 2026-11-26 (its section 9). v0.6 written 2026-11-26 after the M4b build review. v0.7 written 2026-11-26 after the Courses & badges build review. v0.8 written 2026-11-26 for M5a (Insights), against `M5-DESIGN.md` v0.1; updated the same day after the M5a build review. v0.8.1 written 2026-12-04: a progress bar on each roadmap task's resource list, at the owner's request. v0.8.2 written 2026-12-04: core learning resources (a "Core" chip and a core count), at the owner's request, and "Up next" links that scroll to their task. v0.8.3 written 2026-12-04: a soft lock on roadmap task ticks (a confirmation while core resources are unfinished) and a hint line, at the owner's request. v0.9 written 2026-12-05 for M6a (admin-added content and in-app notifications), against `M6-DESIGN.md` v0.1. v0.9.1 written 2026-12-05 after the M6a build review. v0.10 written 2026-12-05 for M6b (browser push notifications), against the "M6b" section of `M6-DESIGN.md`. v0.10.1 written 2026-12-05 with the M6b build, to match the lead's M6b decisions and the names in the code. v0.10.2 written 2026-12-05: the stale-tab guard on the Content form, against `M6-DESIGN.md`, "Stale tabs". v0.11 written 2026-12-06 for M5b (the weekly goal), against the section "M5b: weekly goal" of `M5-DESIGN.md`. v0.11.1 written 2026-12-06 after the M5b build review (screenshots at 320, 390 and 1280, light and dark, made-up data). v0.12 written 2026-12-06 for M5c (the personal time zone), against the section "M5c: personal time zone" of `M5-DESIGN.md`. v0.13 written 2026-12-06 for M6c (learner suggestions), against the section "M6c: learner suggestions" of `M6-DESIGN.md`. v0.14 written 2026-12-09 for M8a (job applications), against `M8-DESIGN.md` v0.2, approved by the owner on 2026-12-09. v0.15 written 2026-12-09: stars and In progress (section 12), at the owner's request (scope approved 2026-12-09; In progress added the same day, same milestone M9). v0.16 written 2026-12-09 for M10 (learning log and spaced revision, section 13), against `M10-DESIGN.md` v0.2, approved by the owner on 2026-12-09. v0.17 written 2026-12-09 for M11 (welcome tour, section 14), against `M11-DESIGN.md` v0.2, approved by the owner on 2026-12-09. v0.18 written 2026-12-10 for M12 (weekly plan, section 15), against `M12-DESIGN.md` v0.2, approved by the owner on 2026-12-10. v0.19 written 2026-12-11 for M14 (the Claude FDE path on Courses & badges, section 16), against the M14 row of `PLAN.md` (approved by the owner on 2026-12-11), the "Claude FDE path" section of `COURSES.md` and the built code. v0.20 written 2026-12-14 for M15 (short roadmap task titles, section 17), against the M15 row of `PLAN.md` (short titles approved by the owner on 2026-12-14). v0.21 written 2026-12-15 for M16 (the Lab tag on roadmap tasks, section 18), against the M16 row of `PLAN.md` (owner's request 2026-12-15). v0.22 written 2026-12-15 for M16b (a "Labs only" filter on the Roadmap, 18.5), at the owner's request the same day. v0.23 written 2026-12-15 for M17 (item ids on rows, section 19), at the owner's request the same day. v0.24 written 2026-12-15 for M18 (a Lab row on every Lab task, and the resource bar's states by colour, section 20), at the owner's request the same day. v0.25 written 2026-12-15 for M19 (several labs per Lab task, a Labs group in place of the Lab row, section 20), at the owner's request the same day. v0.26 written 2026-12-15 for M20 (the Labs group becomes a disclosure, 20.2 and 20.4), at the owner's request the same day. v0.27 written 2026-12-15: "Not done" alone leaves the Labs groups closed (20.4), at the owner's request. v0.28 written 2026-12-16 for M21 (certifications and badges in the roadmap phases, section 21), against the M21 row of `PLAN.md` (owner's request 2026-12-16); updated the same day with the owner's final decisions (Phase 9, two waves of applications, exam phases and date texts). v0.29 written 2026-12-17 for M22 (collapsible phases and a sticky toolbar on the Roadmap, section 22), against the M22 row of `PLAN.md` (owner's request 2026-12-17). v0.30 written 2026-12-17 for M23 (certification and badge phases on the Roadmap, section 23), against the lead's M23 brief (order and dates approved by the owner 2026-12-17). v0.31 written 2026-12-19 for M24 (projects follow the roadmap: new dates, `l3-7` retired into `l6-5`, phase tags on project tasks, section 24), against the M24 row of `PLAN.md` (owner chose "Option B" on 2026-12-19). v0.32 written 2026-12-23 for M28 (the completion date on finished phases, section 25), at the owner's request.
Read with `.claude/skills/journey-app-dev/SKILL.md`. If this spec and the plan disagree, the plan wins; tell the lead. For M4, `M4-DESIGN.md` is the plan. For Courses & badges, `COURSES.md` is the content plan. For M5, `M5-DESIGN.md` is the plan. For M6, `M6-DESIGN.md` is the plan. For M8, `M8-DESIGN.md` is the plan. For M10, `M10-DESIGN.md` is the plan. For M11, `M11-DESIGN.md` is the plan. For M12, `M12-DESIGN.md` is the plan. For M14, the M14 row of `PLAN.md` and the "Claude FDE path" section of `COURSES.md` are the plan. For M15, the M15 row of `PLAN.md` is the plan. For M16, the M16 row of `PLAN.md` is the plan. For M21, the M21 row of `PLAN.md` is the plan. For M22, the M22 row of `PLAN.md` is the plan.

**Changes in v0.35** (M31, 2026-12-25; no new tokens, icons, routes, id prefixes or migration): new section 28. A large roadmap task can show its ordered **parts** in its row, closed by default; `l3-5` is the first, with three.

**Changes in v0.34** (M30, 2026-12-24; no new tokens, icons, routes, id prefixes or migration): new section 27. A required **Phase 10 "FDE portfolio projects"** (27 Jun – 24 Jul 2027) ends the journey, now on 24 Jul 2027; the optional phase becomes **Phase 11** (25 Jul – 21 Aug 2027, ids `l11-*`), a one-time exception to append-only ids. Project 4 joins Projects, and Projects 1 and 2 gain steps.

**Changes in v0.33** (M29, 2026-12-24; no new tokens, icons, routes, id prefixes or migration): new section 26. An optional **Phase 10 "Data and ML depth"** is the last Roadmap card: tickable, with its own count, never in a total, a date or the current phase. Two tasks join Phase 7 (`l7-7`, `l7-8`). The Roadmap page's description (23.10) now ends its first sentence "…to 26 Jun 2027, then an optional Phase 10."

**Changes in v0.32** (M28, 2026-12-23; no new tokens, icons, routes, ids or migration): new section 25. A finished Roadmap card, and Home's phase panel, say when the phase was completed and how that compares with its planned end: "Completed 10 Dec 2026 · 5 days early". Worked out from the ticks' own times, never stored.

**Changes in v0.30** (M23, 2026-12-17; no new tokens, icons, routes, id prefixes or migration): new section 23. Certifications and badges become their own **phases** on the Roadmap, unnumbered and in date order between the numbered ones: Certification · AIF-C01 (27 Jan – 9 Feb), Badges · Claude Academy (10–16 Feb), Phase 7 (17 Feb – 2 Mar), Badges · OpenAI (3–6 Mar), Phase 8 (7–12 Mar), Certification · SAA-C03 (13 Mar – 9 Apr), Badges · Microsoft, Google and more (10–16 Apr), Phase 9 "System design and applications" (17–30 Apr), Certification · AIP-C01 (1–28 May). Stored app-only in `content/stages.ts`; their rows reuse `c{cert}-{task}` and `cr{n}` ids (one tick shared with Certifications and Courses & badges). Each certification has seven steps in a display order (`Cert.order`); "Passed" is the exam step. A `RETIRED_IDS` list hides but keeps `l7-5`, `l9-6`, `c3-2`, `c3-4` and `c7-2`. 21 new ids: `c1-4`–`c1-7`, `c3-6`–`c3-9`, `c7-5`–`c7-8`, `cr33`–`cr41` (Microsoft, Google, MongoDB, NVIDIA). Optional badges (every paid one) are listed but not counted. M21's "Certifications & badges" groups and `fde-open-phase-extras` go. The current phase (Home, Insights, the Roadmap's first-visit open phase) is picked from the whole timeline, which now runs to 28 May 2027. The owner accepted all seven recommendations on 2026-12-17 (23.16).

**Changes in v0.29** (M22, 2026-12-17; no new tokens, icons, routes, ids or migration): new section 22, at the owner's request ("make each phase collapsible … a master button … fix the search field and filter section"). Each **roadmap phase card becomes a disclosure** built like the Scaler module card: the head (caret, title, dates, chip, Count and a new 64 px progress bar) always shows. Open state is remembered per phase on the device under `fde-open-phases`; on first visit **only the current phase is open** (owner's decision, 2026-12-17). A search or filter opens the phases with matches without storing anything; "Not done" alone opens none (22.3). A **"Collapse all" / "Expand all"** button joins the toolbar; it changes the phases only and is stored (22.5). On the Roadmap **the toolbar is sticky** (CSS only, `page` background, 1 px `line` border; 113 px on phones, 61 to 69 px from 768 px; not sticky below 360 px or on short screens), with `scroll-padding-top` so nothing hides under it (22.4). Deep links open the phase, then any inner group, then scroll (22.6). Section 4 (CollapsibleCard, Toolbar), section 5 (`/roadmap`) and Later are updated to point here; "a sticky toolbar on long pages" is now planned for `/roadmap`.

**Changes in v0.28** (M21, 2026-12-16; no new tokens, icons, routes or migration): new section 21. Each roadmap phase card ends with a **"Certifications & badges" group**, a disclosure closed by default and remembered per phase under `fde-open-phase-extras`: the certifications whose exam is in that phase (their steps as rows, same `c{n}-{t}` ids, one tick everywhere), a "Prepare here for …" line per certification prepared in that phase, and the phase's badge courses (same `cr{n}` ids) marked "Before applying" or "Optional"; Phase 8 adds "Badges to earn before applying: x of 9". None of it counts toward phase counts. New content fields `Cert.phase`, `Cert.prep`, `Course.beforeApplying`; Courses & badges gets the "Before applying" chip, fact and filter option; `targetDateOf` learns "By 26 January 2027"; `ScrollToHash` must find its target in its own page. Owner's decisions the same day: **Phase 9 "Certifications, system design and applications"** (16 Feb to 30 Apr 2027, tasks `l9-1` to `l9-6`), applications in **two waves** (wave 1 about mid-March after AIF-C01 and SAA-C03, wave 2 about May after AIP-C01), `l8-5` retitled to the application kit, AIF-C01 in the AWS phase (6), the roadmap now runs 24 Nov 2026 to 30 Apr 2027 (21.2, 21.6, 21.13).

**Changes in v0.27** (2026-12-15): "Not done" on its own no longer opens the Labs groups; a search or "Labs only" still does (20.4). At the owner's request.

**Changes in v0.26** (M20, 2026-12-15; no new tokens, icons or routes)
- The Labs group becomes a **disclosure** like the resource list, at the owner's request ("Could you make the labs collapsible?"): a button "› Labs 1/3" (with the resource list's check mark once every lab is ticked), closed by default, remembered per task on the device under its own key `fde-open-labs`, opened while a search or filter matches one of its labs, and by a link to one of its rows (20.2, 20.4).

**Changes in v0.25** (M19, 2026-12-15; no new tokens, icons or routes)
- Section 20 rewritten for **several labs per Lab task** (the owner's choice): each lab is its own item, id **`lb{phase}-{task}-{n}`** (n its 1-based place in the task's list, append-only, like resources). The two-part `lb{phase}-{task}` of v0.24 is retired and no longer valid; no saved progress used it (20.1).
- `content/labs.ts` lists every lab (55 across the 27 tasks, at least one each); the "Hands-on lab" default title and the per-row meta line "Done when it's built and runs" are gone (20.1, 20.3).
- The single Lab row becomes a **Labs group**: a label "Labs 1/2" over the same `sunk` box with one row per lab, always shown, outside the resource list. No progress bar. The group hides when the page filter leaves none of its labs (20.2, 20.4).
- Each lab is named by its own title everywhere (titles are unique; a unit test checks). Counting is unchanged from v0.24 (20.5).

**Changes in v0.24** (M18, 2026-12-15; no new tokens, no new icons; `kind-resources` gets a second use)
- New section 20. Every Lab-tagged task (section 18) gets a **Lab row** under its learning resources: id `lb{phase}-{task}`, its own tick, note, In progress and star, in a `sunk` box that is always shown. Ticking it never ticks the task, and the other way round (20.1 to 20.4).
- Labs count with the Roadmap in Insights and on the admin Users list; no existing total moves (20.5). The Insights chart's kind becomes "Roadmap tasks and labs".
- The **resource-list bar** shows its state by colour: `muted` in progress, `kind-resources` once every core resource is ticked, `accent` with a check mark when all are; the button is described by the state in words (20.6).

**Changes in v0.20** (M15 short roadmap task titles, 2026-12-14; designed from the approved scope and the code, no screens yet; no new tokens, icons or copy)
- New section 17. A roadmap task may have a **description**; 14 tasks get short titles and keep their old text, word for word, as the description (17.1).
- **The roadmap task row** shows the description clamped to **two lines** with a "See more" / "See less" button when it runs longer (M26, owner's request 2026-12-21; was in full, no clamp). The clamp is visual only: the full text stays in the page for search and screen readers. The description shows as a `small` `muted` paragraph, 4 px below the tag line and above the core hint, capped at 34em (17.2). The tracker artifact still shows it in full, through its existing why-line style (17.4).
- **Everywhere else, title only:** Home's Up next and Starred, Insights, notifications, the Weekly plan, the Learning log, the admin and suggestion task pickers, the soft-lock Dialog and every control's name (17.3). The Roadmap search (app and tracker) matches description words.
- **Accessibility:** the tick box keeps "Mark done: {short title}" and is described by the description, then the core hint (17.5). One question for the lead (17.8).

**Changes in v0.19** (M14 Claude FDE path on Courses & badges, 2026-12-11; written from the built code and the lead's final copy, no screens yet; no new tokens or icons)
- New section 16. A **path card** above the toolbar on `/courses`: `h2` "Claude FDE path", a sub line (what the path is, 11 courses, about 9.5 h, "A learning path, not a certification."), the Count "3/11", **Build 2/9** and **Deliver 1/2**, each with a bar, the Deliver note, the step 4 note, "Open the path page ↗" with where it lives, and a secondary button **"Show the path in order"** ("Show all courses" while the path view is on) (16.2).
- The page filter gains **"Claude FDE path, in order"** (`?tag=claude-fde`), after "Top picks"; its hidden label is now **"Filter by badge, top pick, path or phase"**. While that option is on, a **path view** takes the place of the three provider cards: `h2` "Claude FDE path, in order", `h3` "Build · steps 1 to 9" and "Deliver · steps 10 and 11", rows numbered "1." to "11." As built, it is the Anthropic card with its rows put in path order (16.3).
- Rows: two new `tag` chips, **"Partner Academy"** (cr30, cr31) and **"Claude FDE path"** (the 11 path courses), between Badge and the phase chip. cr29 gets a why line saying it stands in for step 4 (16.4).
- **Never a guess:** cr30 to cr32 show "Length: see the path page", "About 40 min by third-party accounts; see the path page" or "Length: see the course page" as their meta, no Badge chip (which here means "not confirmed", never "no badge"), and nothing about price. A second small-print line says where these facts come from (16.5).
- Switching never unmounts a row, so typed notes and failed-save lines stay; each course's `item-{id}` exists once, so Home's links land on it in either order; whatever is inactive is hidden. A short polite message announces each switch (16.6).
- Stale facts fixed: 32 courses ("Done 3 of 32", "Stated length 47–52 h (21 of 32 courses)", the Home tile "0/32", the nav count), the Anthropic card's sub line and the filter label (sections 3.2, 4, 5 and 8). "Badges earned" stays "of 22": none of the three new courses has a confirmed badge.
- The Courses copy table (section 8) gains the path rows, with the lead's final strings for the card's sub line, the Deliver note and the link line. Four questions for the lead (16.12), all settled the same day.

**Changes in v0.18** (M12 weekly plan, 2026-12-10; designed from the approved scope and the code, no screens yet; no new colour tokens; one new icon)
- New section 15. A switchable section **Plan** (`/plan`, `h1` "Weekly plan"), right after Home in the sidebar, never in the phone bar (the More sheet's first row, above Insights), no menu count, a "Weekly plan" switch last in Settings' Sections card (off for new users, on for the owner), the hidden-section banner. New icon `CalendarCheckIcon` (15.2).
- **`/plan`:** a week bar (kicker "This week", the range "14 to 20 Dec" as the `h2`, links Previous / This week / Next that stay links and turn `aria-disabled` at a limit, "3 of 8 planned done", the weekly goal line on the current week), "Plan something", an EmptyState with up to five one-tap suggestions (In progress, then starred), seven day cards (disclosures below `md` with today open; a plain list from `md`; "Today" chip and `accent` border) and "Any day this week" (15.3, 15.4, 15.9).
- **Automatic rows** (Scaler class in the person's time, Revision due with overdue ones on today in `danger`, Job next step) have the section's icon instead of a tick box and a kicker label (15.5). **Entries** use the existing tick box, an "Edit" button and an Edit Dialog with Day, Note, Task text and "Remove from plan"; moved and unavailable entries are greyed with words, never opacity (15.6).
- **"Plan something" Dialog:** a shared Day select, tabs "Pick an item" and "Write a task" (the app's first ARIA tabs), a search with In progress and starred suggestions, a visible "Add" or the reason in its place, "Done" at the top right; it stays open and announces each add (15.7).
- **Carry-over:** an info banner with "Move them", "Choose…" and "Not now", and a Choose Dialog with checkboxes, the 15 limit and result banners (15.8).
- **Home:** a "This week" card after the NowPanel (today's entries, up to three, tickable; "3 of 7 planned done this week."; "Go to Weekly plan"), or the one line "Plan your week" (15.10). Settings, tour, privacy page and export texts in 15.11; seventeen questions for the lead (15.19).

**Changes in v0.17** (M11 welcome tour, 2026-12-09; designed from the approved scope and the code, no screens yet; no new colour tokens and no new icons)
- New section 14. A **six-step tour** in a new stepped variant of the Dialog: a **bottom sheet below `md`**, a **512 px card from `md`** with a fixed top edge. Header "Step 2 of 6" (decorative dots) and **"Skip tour"** (also the close button; no "×"); icon, `h2`, two or three sentences, an optional **"Show me"** link (`/settings#sections`, `/insights`) that closes the tour; footer **Back** and **Next** ("Done" on the last step). Final copy for every step, and the per-person parts: sections on and off (step 4), the learning log and Claude export keys (step 6) (14.3).
- It opens by itself **once, on Home only**, for people who haven't seen it; every close (Done, Skip tour, Escape, Show me) marks it seen. Focus goes to each step's heading; on close to Home's `h1`, or back to the button that opened it (14.4).
- **Home:** the first-visit banner ends "Not sure where to start? Take the tour." (14.5); existing users get a one-time, dismissible info banner "New: a short tour of the app." with **"Take the tour"** and **"No thanks"**, the first banner with a dismiss control (14.6).
- **Settings:** a **"Help"** card after Claude export keys, before Delete account, with "Take the welcome tour again" (14.7); the Sections card gets the `#sections` anchor with the Weekly goal card's arrival behaviour (14.4).
- Download my data gains `tourSeenAt` and `tourBannerDismissedAt`; the Claude export leaves them out; one privacy page sentence (14.7). Ten questions for the lead (14.14).

**Changes in v0.16** (M10 learning log and spaced revision, 2026-12-09; designed from the approved scope and the code, no screens yet; no new colour tokens; one new icon)
- New section 13. A switchable section **Log** (`/log`, `h1` "Learning log"), after Insights in the sidebar, never in the phone bar (the second row of the More sheet), with a "Learning log" switch last in Settings' Sections card (off for new users, on for the owner), the hidden-section banner, and a menu count of topics due (hidden at 0). New icon `NotebookPenIcon`.
- **`/log`:** facts (Due today, Learned, Open weak areas), the current focus line with Edit, "Add topic" (topic, first learned, linked item), the cards Due for revision, Topics (not due yet), Learned (N) folded, and Weak areas with Resolve, Reopen and Resolved (N); search ("Search log…") and a filter (Due, Weak area, Learned, Added by Claude).
- **Record revision** Dialog: Good, Shaky or Missed, each showing its next date; optional score "2 of 3" and a one-line note; Missed offers "Add as a weak area". The result shows in the card's status line ("Next revision: Wed 16 Dec"), not a toast.
- **`/log/{id}`:** Revision (Record revision, or Revise again when learned), Details (with a two-select linked item picker), Revision history, Delete (destructive Dialog). Title "Learning topic · FDE Journey".
- **Home:** a "Revision due" card after the NowPanel, only when something is due (3 topics, "and N more", "Go to Learning log").
- **Settings:** a "Can add to my learning log" checkbox when making an export key; key rows say "Read only" or "Can add to your learning log". Privacy page, Your data, Delete account and export key texts name the learning log (13.12).

**Changes in v0.15** (stars and In progress, M9, 2026-12-09; the owner's approved scope; designed from the code, no screens yet; no new tokens, one new icon)
- New section 12, "Stars and In progress". Every item row (roadmap tasks, learning resources, papers and books, Scaler classes, certification steps, Courses & badges, project steps, career milestones) gets two toggles in its action cell, after the note button: **In progress** (visible words, a hollow circle or a filled dot, name "In progress: {title}", `aria-pressed`) and a **star** (outline `muted` or filled `accent`, name "Star: {title}", `aria-pressed`; the app's one icon-only control).
- Phone layout: note button, In progress and star share the note line when it fits (about 248 px: card rows from 375 px, resource lists from 390 px); below that they wrap, the star staying at the right end of its line (12.3).
- Ticking an item done clears In progress in the same save; unticking doesn't restore it; a done row shows no In progress toggle (12.4).
- Both save as a tick (optimistic, inline failure lines with Try again, disabled offline) and neither is activity: no Insights change from the toggles themselves (12.5).
- The status filter gains **"In progress"** (after Not done) and **"Starred"** (last), with empty states (12.7).
- Certification cards show **"In progress"** in place of the priority chip while started and not passed (12.6).
- Home: a **"Starred" card** after the NowPanel (8 entries, open first, then most recently starred; hidden when empty), " · In progress" on started items there and in "Up next" (12.11).
- Insights: an **"In progress" card**, second, after Done per week: grouped by section (Courses & badges, Certifications, Roadmap tasks, then the rest), 3 per group oldest first, "started 12 days ago", stale from 14 days in `warn` (12.8).
- `ScrollToHash` on every section page, so Home's and Insights' links land on the row; on Scaler it first opens a closed module (12.11).
- Owner's decisions (2026-12-09): star colour `accent`; the Claude export includes both; rows leave a filter once saved, as ticks do; "Star: {title}" (12.13).
- Cross-references: ItemRow, StatusChip, Toolbar and EmptyState (section 4), Home and Certifications (section 5), States (section 6), Accessibility (section 7), Copy (section 8), Insights layout (10.1), Later.

**Changes in v0.14** (M8a job applications, 2026-12-09; designed from the approved scope and the code, no screens yet; no new colour tokens; one new icon)
- New subsection 11.15. A switchable section **Jobs** (`/jobs`), after Career in the menu, with a "Jobs" switch on Settings (off for new users, on for the owner), the hidden-section banner, and a menu count of open applications (hidden at 0). New icon `ClipboardListIcon` (lucide "clipboard-list"), because Career already has the briefcase.
- **`/jobs`:** a due line ("3 next steps due this week", plus "· 2 overdue" when needed), stage counts as Facts, "Add application" opening a four-field form in place, search ("Search jobs…") and a stage filter, a card "Open" (soonest next step first, then undated ones, most recently changed first) and a CollapsibleCard "Closed (N)". Rows: a two-line company and role link, "Next: …" with "Due today" / "Overdue by 2 days" (`danger`, in words), the stage select and the posting's host.
- **The stage select is the stage display on rows** (no chip; open question 1). It saves 500 ms after the last change; a row that moves between Open and Closed stays in place for the visit ("Moves to Closed the next time you open Jobs."). Disabled selects keep full-contrast text in the read-only look.
- **`/jobs/{id}`:** cards Stage (saves at once), Next step and Details (one "Save changes", the stale-tab guard as 11.4 with "Load the saved version"), Stage history, and Delete (the destructive Dialog, then back to `/jobs` with a banner; the name never goes in the address). Its `<title>` is "Job application · FDE Journey", so a shared screen doesn't show the company.
- Every label, hint, message and accessible name (11.15.12); the 300 limit; offline and signed-out behaviour; privacy page bullets, Settings texts and the export shape, with the contact line left out of the Claude export as built (11.15.9); back-end names, as built so far, and two rewordings (11.15.13); eleven open questions (11.15.14). One new contrast pair, `warn` on `page` (5.21 light, 10.02 dark). The M8 sketch under Later is replaced by 11.15.

**Changes in v0.13** (M6c learner suggestions, 2026-12-06; designed from the scope, the code and the back end's draft migration, no screens yet; no new tokens or icons)
- New subsection 11.14. A **`/suggest` page** ("Suggestions"), not in the menu: a "New suggestion" form (What is it?, Roadmap task for resources, Title, Link, By (optional), Why it's worth it; "Send suggestion") and "Your suggestions" with the chips Waiting (`warn`), Accepted (`ok`), Not added and Withdrawn (`neutral`), a "See it on Reading" link once published, and a one-tap **Withdraw**. Results show in each card's status line, as on Settings. A back link ("← Roadmap" or "← Reading") stands in for the missing nav item.
- **Entry points:** a link at the end of the Reading description ("Missing a good one? Suggest a paper or book."), and "+ Suggest a resource for this task" under each task's resource list box, shown only while the list is open, so closed task rows at 390 px don't change (`/suggest?task=l2-3`).
- **Admin:** the Content tab shows the waiting count ("Content 3", hidden at 0), `/admin/content` gets a "Suggestions" link beside "Add content", and `/admin/content/suggestions` lists cards (two parts from 1280 px) under "Waiting" (oldest first) and "Decided", with the person cell from the Users tab, the full link as text, "Use as draft" and a destructive **Decline** dialog (it can't be undone). The add form from a suggestion shows a "From a suggestion" panel, prefills six fields, and its result banner adds "The suggestion is marked accepted."
- Privacy page (four bullets, plus a recommended "In short" change), Download my data (`suggestions`), the Your data and Delete account texts, and two audit sentences (11.14.6). One error code beyond the brief, `not-waiting` (11.14.11). Nine open questions (11.14.12).

**Changes in v0.12** (M5c personal time zone, 2026-12-06; designed from the scope and the code, no screens yet; no new tokens or icons)
- New subsection 10.11: a **"Time zone" card** on Settings (fourth, after Weekly goal, before Notifications on this device; anchor `#time-zone`; no chip). A native select grouped by region, options "London (UTC+00:00)" (place from the zone's id, today's offset; Asia/Kolkata shows as "India"), "Save time zone", and a line "This device is set to London (Europe/London)." with a text button "Use this device's time zone" that fills the field without saving. It appears only after the page loads, under the controls, so nothing above it moves. Results, focus and exact copy in 10.11.2 and 10.11.7.
- **Insights description** names the person's zone: "Weeks run Monday to Sunday in your time zone, India (Asia/Kolkata)." Settings description, Your data and Claude export key texts, and four privacy page bullets name the time zone (10.11.3). The privacy page had nothing about IST to replace.
- Days, weeks and "today" follow the person's zone everywhere their own journey is counted, with no copy change; Scaler class times and Admin pages stay in IST (10.11.3). Notes added in sections 5, 8, 10.9 and 11.5; the time zone leaves Later.
**Changes in v0.11.1** (M5b build review, 2026-12-06; screenshots at 320, 390 and 1280, light and dark, made-up data; no new tokens)
- **Week labels below 375 px with a goal:** the 56 px gutter leaves 16.5 px columns at 320 px, and two-digit labels ran together ("142128"). Below 375 px, with a goal only, the label row shows every other week counting back from this week, plus each week that starts a month; a first-column month moves one column right when its day is hidden. Totals drop their mask padding there (10.10.4, "Week labels below 375 px").
- **Agreed deviations, now the spec:** the status line is `empty:sr-only`, not `empty:hidden`, so it stays in the accessibility tree (10.10.2, part 4). The arrival at `#weekly-goal` runs on mount (which React re-runs when Next shows a kept page) and on `hashchange`, with no `visibilitychange` listener (10.10.2, "Arriving from Insights"). Known limit: after a full load of `/settings#weekly-goal`, the hash stays, so a later Settings menu click lands on the card again (same place).
- **Table at 390 px:** "Not yet" wraps to two lines in the 56 px "Goal met" column. Accepted, column unchanged (10.10.4, "The table").

**Changes in v0.11** (M5b weekly goal, 2026-12-06; designed from the scope and the code, no screens yet; no new tokens or icons)
- New subsection 10.10: a **"Weekly goal" card** on Settings (third, before Notifications on this device; anchor `#weekly-goal`), the **"This week" tile** with "5 of 8", a bar and "3 to go" / "Goal met" (or a "Set a weekly goal" link), a **dashed goal line** labelled "Goal 8" on the weekly chart with a "Goal met" table column, and the **Home link** "This week: 5 of 8 done · 3-week streak". Exact copy in 10.10.9.
- The weekly goal leaves Later; the personal time zone stays there as **M5c** (Later; 10.9, question 4).
- Settings description, Your data and Claude export key texts, and three privacy page bullets name the weekly goal (10.10.2).

**Changes in v0.10.2** (stale-tab guard, 2026-12-05; no new tokens)
- **Someone saved it in another tab:** a save from a page whose copy of the item is out of date is refused, and nothing is saved. The server's message shows above the buttons with a **"Load their version"** button; the typed values stay until it's pressed, so they can be copied. Replaces M6a's "the last save wins" (11.4, "Someone saved it in another tab"; results table; 11.10).

**Changes in v0.10.1** (M6b build, 2026-12-05; the lead's M6b decisions in `M6-DESIGN.md`; no new tokens)
- **Signing out removes this device** (lead decision 4): the browser asks the server to delete this device, then unsubscribes, then the usual sign-out runs. If that step fails, the sign-out still happens. This replaces open question 4's "keep on sign-out" (11.13, "Signing out").
- **Icons** (lead decision 5): the notification icon is `/apple-icon.png`. No new PNGs in `public/brand/` and no Android badge (11.13, "The notification").
- **Names match the code:** Download my data lists each device as `{ label, createdAt }` (not `addedAt`); the actions are `getPushState`, `subscribePush`, `isThisDevice`, `unsubscribePush`, `removeDevice` and `sendTestPush` (11.13, "What the back end provides").
- **Web app manifest** (lead decision 2): in M6b, `app/manifest.ts`. Open questions 1 to 6 are settled (11.13).

**Changes in v0.10** (M6b push notifications, 2026-12-05; designed from the scope and the code, no screens yet; no new colour tokens)
- New subsection 11.13: the Settings card **"Notifications on this device"** with its states (not available yet, Home Screen only, this browser can't, off, blocked, on, checking, working), exact copy, results and focus; the **"Your devices"** list; the notification itself; the privacy paragraph; devices in Download my data; responsive rules, contrast, accessibility, what the back end must provide, and open questions.
- **Settings:** the new card goes second, after Sections (and Unlock Scaler course while it shows), before Your data. PageHeader description, Your data text and Delete account text updated to mention notifications and devices (section 5, `/settings`).
- **Buttons** "Turn on notifications" and "Turn off notifications" (the `PLAN.md` wording), no confirm for Turn off or Remove, and a **"Send a test notification"** button in the On state, because publishing is rare and a silent failure would go unnoticed.
- **Results show in the card** (a status line and an error line), not in the page banners, which are off screen at 390 px.
- **Notification icon:** new PNGs `public/brand/notification-icon.png` (192 px, from `app/icon.svg`) and `public/brand/notification-badge.png` (96 px, mono, for Android); fallback `/apple-icon.png` (11.13, section 9). Superseded in v0.10.1: `/apple-icon.png`, no badge.
- **Privacy page:** a new section "Notifications on your devices" between "Where it's stored" and "Who can see it", and the Download and Delete bullets name devices (section 5, `/privacy`; section 8).
- **Open for the lead:** per-kind on/off (left out), a web app manifest for iPhone Home Screen notifications, sign-in inside the iPhone Home Screen app, sign-out keeping devices, the icon files, and the proposed limits (11.13).

**Changes in v0.9.1** (M6a build review, 2026-12-05; screenshots at 390 and 1280, light and dark, made-up data; no new tokens)
- **Fixes:**
  - The Content pages no longer show the admin privacy line, which says "links … are never shown here" above a Link field and a column of link hosts. They get their own line (11.2).
  - The More badge moves 2 px up and 2 px right (`-top-2 -right-3`), so its ring no longer cuts the third dot of the More icon (11.6).
  - The Hide dialog for a draft no longer says "Nobody else has seen it": other content admins see drafts, and a draft may have been published before (11.4, 11.10).
- **Polish:**
  - The phone card's "Added" fact uses two lines, like the table, so the name doesn't break across lines (11.3).
  - A hidden item's explanation line moves above the cards (11.4).
  - The Publish dialog shows the notification on its own line (11.4).
- **Agreed deviations, now the spec:**
  - Paper order: code papers keep their list order, and an admin paper goes in right before the first code paper of a later week (11.5).
  - The "New" chip counts IST days. That was already the rule, now confirmed against the build (11.5).
  - The context line for one resource ("This task has 1 learning resource, and it's core."), the "By" hint before a kind is chosen ("Who made it.") and the duplicate place "on Courses & badges" (11.4, 11.10).
  - A hidden item shows its fields as read-only text fields, the selects and Core or optional included. Kind and the task stay plain text, as on any saved item (11.4).
- **Confirmed in the build:** seven Admin tabs wrap to three rows at 390 px (132 px, as estimated; 11.2); the owner's twelve sidebar links fit at 1280×900 (11.6).

**Changes in v0.9** (M6a, 2026-12-05; designed from the scope and the code, no screens yet; no new colour tokens)
- New section 11: the Admin **Content** tab, its add and edit page, how published admin items look for learners, and in-app notifications, with layouts at 320, 390, 768 and 1280 px, contrast, accessibility, all copy, what the back end must provide, and open questions.
- **Content tab** (`content.manage`) between Sign-up and Admins. Its list is a table from 1280 px and cards below, with Status and Kind filters. "Added by" is folded into the Added column, and there's no Actions column: the title opens the edit page (11.3).
- **Add and edit form on a page**, not a panel (`/admin/content/new`, `/admin/content/{id}`), in a 640 px column.
  - Kind is a radio with no default. Papers get a week select (Mondays only, with the paper count per week); learning resources get a task select grouped by phase, with a "becomes number 12" line.
  - Type, length and level apply to learning resources only.
  - A duplicate link is a warning, not an error.
  - A static preview of the learner's row.
  - Publish asks first and shows the exact notification text. Hide uses a destructive Dialog. **Unhide** returns an item to Draft.
  - Kind and task are fixed after the first save, because they set the id (11.4).
- **Learners** see admin items exactly like code items, plus a **"New" tag chip** for 14 days after publishing, until they tick the item. Admin papers sort into their week; books and resources come after the code ones and count everywhere (counts, bar, core count, soft lock). Notification links scroll to the row and open a closed resource list (11.5).
- **Notifications** live on a **page, `/notifications`**, linked as "Notifications" (new `BellIcon`) at the top of the second group in the sidebar and the More sheet.
  - The unread badge ("1" to "9", then "9+") also sits on the **More** icon on phones. No bottom-bar cell changes.
  - Opening the page marks everything as seen from a client effect, never during render, because prefetching would clear the badge.
  - Accessible names: "Notifications, 3 new" and "More, 3 new notifications" (11.6).
- Cross-references: the Admin tab table (section 5), navigation (section 3.5), the Admins permission list (11.10) and Later.

**Changes in v0.8.3** (2026-12-04, owner's request; no new tokens)
- Content note: since 2026-12-04 Phase 4 has core resources too (l4-5, l4-10, l4-11); l1-1 and Phase 5 have none.
- **Soft lock on task ticks** (the owner chose a soft lock, not a hard one). Ticking a roadmap task **on** while it has core resources and not all of them are ticked asks first, in a Dialog: "Mark “{task}” done?" / "You've done 2 of 4 core resources for this task. Mark it done anyway?" / "Not yet", "Mark done anyway". "Mark done anyway" saves as any tick does; "Not yet" and Escape save nothing; focus goes back to the tick box either way. The count is the live one, so a core resource ticked a moment ago (still saving) counts (section 4, ItemRow, soft lock).
- **Hint line** on the task row while the task is not done and its core resources are unfinished: "Finish the core resources first (2 of 4 done)", one `small` `muted` line in the text column. Read once, on the tick box (section 4, ItemRow).
- Never: unticking, tasks without core resources, resources themselves, other sections. It never changes saved data and never unticks a done task when a core resource is unticked later. The server is unchanged: a nudge, not a rule.
- Dialog: a cancel label other than "Cancel" is allowed when the dialog asks "not now" rather than "undo" ("Not yet"); the opener may name where focus returns (the tick box, which some browsers don't focus on click) (section 4, Dialog).
- Principle "Nothing is destroyed or given away by one tap" (section 1): ticks stay one tap, except this one nudge.

**Changes in v0.8.2** (2026-12-04, owner's request; no new tokens)
- Content: a learning resource can be marked `core: true` (essential for its task). As of 2026-12-04: 36 resources across l1-2 to l1-7 and l2-1 to l2-8, and every resource of l3-1 to l3-8; l1-1 and Phase 4 have none.
- ResourceList rows: a core resource shows a **"Core" tag chip** (outlined, the v0.7 `tag` variant: an attribute, not a status) in the row-chip line after the meta and why lines. No clash with "Badge": that tag is on Courses only, and both mean "an attribute of this item" (section 4, StatusChip).
- ResourceList button: when the task has at least one core resource, a second count follows the first: "Learning resources 4/11 · core 3/4". Name: "Learning resources 4 of 11 done, 3 of 4 core done". It updates at once with the bar. The bar still counts every resource. Tasks without core resources look and read exactly as before (section 4, ResourceList).
- Not added: a "Core only" option in the status filter. The status filter (All items, Not done, Done, With notes) is shared by every page and picks one value, so "Core only" would sit beside "Not done" instead of combining with it, and "core and not done yet" is the useful question. If the owner wants it, the right shape is a roadmap page filter like the one on Courses (section 4, Toolbar, page filter): "All resources / Core resources", combinable with the status filter. Meanwhile search finds "core" (the chip is searchable, as on Courses), but it also matches words such as "score".
- "Up next" on Home: following a link to `/roadmap#item-{id}` now scrolls to that task once the roadmap's cards have streamed in. Before, a client navigation left the page at the top whenever the task was below the fold, because Next scrolls to the hash before the cards exist (section 5, `/roadmap`).

**Changes in v0.8.1** (2026-12-04, owner's request; no new tokens)
- ResourceList: a ProgressBar under "Learning resources x/y" on every roadmap task, inside the disclosure button, so each subtopic's progress shows with the list closed. It fills as that task's `r` items are ticked, at once (optimistic, as the tick box), and the count now follows the tick at once too, instead of after the save returns. The task's own tick and its resources stay separate. `aria-hidden`: the button's name already says "Learning resources 4 of 11 done" (section 4, ResourceList; contrast in 2.2).
- ProgressBar renders block `<span>`s instead of `<div>`s, so it is valid inside a button. It looks the same everywhere.

**Changes in v0.8** (M5a Insights, 2026-11-26; designed from the scope and the code, no screens yet)
- New page `/insights`, all of it in the new section 10: layout at 320 to 1920 px, six blocks with their empty states and skeletons, two server-rendered SVG charts (a stacked weekly bar chart and a 26-week calendar heatmap), accessibility for each chart, and all copy.
- **One column, as every other page.** No page-level second column at 1280, 1440 or 1920 px. From `xl`, Current phase and This month share a row, and certification rows sit in two columns inside their card (section 10.1). The "right-hand column on Home from 1440 px" stays under Later: M5a gives Home only a link.
- New tokens (section 10.3): seven chart colours `kind-*` and five heatmap steps `heat-0` to `heat-4`, light and dark, each with its contrast and a colour-blindness check. Nothing else in the palette changes.
- Chart text is HTML, not SVG text, so it keeps the type scale, never drops below 12 px on a phone, and follows text zoom (section 10.4).
- Navigation: **Insights** right after Home in the sidebar, first row of the More sheet on phones; the bottom bar doesn't change. New icon `ChartColumnIcon` (Lucide "chart-column"). Home gets a one-line link under the tiles, "This week: 5 done · 3-week streak" (sections 3.2, 3.5 and 10.7).
- "Show as table" uses a native `<details>`, so the page needs no client code beyond what it already has (section 10.5).
- Open for the lead: certification "days left" needs a machine-readable date in `content/` (none exists today), and the projection's pace uses roadmap tasks only (section 10.9). Settled by the lead on 2026-11-26: see 10.9.
- After the build review (2026-11-26; screens `insights-m5a/insights-*` and `home-*` at 320, 390, 1280 and 1920 px, light and dark, made-up user with 8 weeks of history):
  - Lead's decisions written in: a passed certification shows the "Passed" chip and its date text, not "Passed on {date}" (no completion date in the data yet); the This month label is "items with a note saved" ("item" for 1), because link saves aren't counted (sections 10.2 E and F, 10.8).
  - Heatmap day labels take their height from the calendar, not the other way round: the labels are positioned inside a box the SVG sizes (10.4). As built, the label column made the row taller than the calendar below about 620 px, so "Wed" sat beside Thursday and "Fri" beside Sunday at 320 px.
  - Certification names never break inside the exam code: the "(CODE)" part is `whitespace-nowrap` (10.2 F). Two-column rows fill row by row (wording fixed). The head count reads "1 of 13 passed" to screen readers.
  - Tables: "this week" under the week is Inter (`font-sans`), and the "Week of" column is 96 px from `md` (10.5). The "Show them in Settings" link doesn't break across lines (10.2 A).
  - New open question 5: "days left" for a date that says "or later" (10.9).

**Changes in v0.7** (Courses & badges build review, 2026-11-26; screens `courses-build/courses-*` and `home-*` at 320, 390 and 1280 px, light and dark, made-up owner "Sam Example")
- New page `/courses` (section 5) and its copy (section 8). Always shown, no Settings switch (lead's decision); in the sidebar after Certifications, in the More sheet on phones (sections 3.2 and 3.5).
- Home tiles (section 5): one rule by tile count. With an **odd** count (5 or 7) the roadmap-milestones tile spans two columns so every row fills; with an even count (4 or 6) no tile spans. The 3-tile rule goes (Home always has at least 4 tiles now). The Home skeleton draws the 7-tile layout from the same grid helper (section 4, Skeleton). Tile progress bars sit at the bottom of the tile, so bars line up when a label wraps (StatTile).
- StatusChip gains a **tag** variant (outlined) for attributes that are not a status: "Badge" uses it. "Top pick" is no longer a chip: it becomes the bold start of the why line, "Top pick for the FDE role: …". Status chips stay filled; tags are outlined, so nothing that isn't done can look "Complete" (section 4).
- Phase chips and phase filter options use short phase names ("Phase 6 · AWS") so no chip wraps inside itself at 320 px; chips never wrap internally, the chip row wraps between chips (sections 4 and 5).
- Toolbar: an optional third select for a page's own filter (Courses only). Below `md` it takes a full row; from `md` it sits in the one row at its natural width. Label "Filter by badge, top pick or phase" (section 4; v0.19: "Filter by badge, top pick, path or phase", 16.3).
- Courses copy reviewed (section 8): facts, card titles and sub lines, top-pick reasons, note placeholder, filter label and sources rewritten where needed; description and Home tile label approved as built.
- Recommended, for the lead: a locked "Always on" Courses row in Settings, so nobody looks for a switch that isn't there (section 5, `/settings`).
- More sheet: a maximum height with its own scroll, so all rows stay reachable in phone landscape now that the owner's sheet has one more row (section 3.1).
- Admin Sign-up (section 5, *Sign-up*, and section 8): leading zeros refused, an unchanged cap isn't saved, the saved notice names both values, and a "Cap" fact comes first in the facts row.

**Changes in v0.6** (M4b build review, 2026-11-26)
- Hidden sections (lead's decision): a section the person switched off **themselves** opens normally from a link, with an info banner "You've hidden {Section} from your menu." and the link "Turn it back on in Settings". A **locked** Scaler section (no access code) stays not-found. Not-found inside the app frame gets its own layout, with no second lockup (sections 5 and 6).
- Recorded as built, with copy approved or rewritten (sections 5 and 8): the Scaler access code cards (Settings and the admin Sign-up tab), the Claude export keys card, "The queue" heading, the new audit sentences, the "reactivated onto the waitlist" and "is now an admin" banners, and the Add-an-admin messages.
- Switch gains a **locked by code** state: "Locked" with a lock icon instead of a disabled switch (section 4).
- Admins: the chooser for a GitHub username several people share (section 5). The `settings.manage` permission now also sets the Scaler code, so its label becomes "Change the user cap and Scaler code" (section 8).
- Claude export keys: show the export address with a Copy button, and the time on each key row, so two keys made on the same day can be told apart (section 5).
- Accessibility: names of repeated row buttons, and where focus goes when a control removes itself (section 7).
- Audit log: two more filter options, and wording that covers people's own actions, not only admins' (sections 5 and 8).
- Privacy page: restore history stated as 6 hours (the lead read it from the Neon project settings on 2026-11-26); Vercel's log retention left without a number; the owner-access sentence rewritten; export keys, Scaler access and the audit log added to what's stored and who sees it; a rule for "Last updated" (sections 5 and 8).
- Earlier open questions that `M4-DESIGN.md` section 10 settled are written in as decisions.

**Changes in v0.5** (M4b: capped sign-up, waitlist, suspended accounts, settings, privacy page, admin dashboard)
- Principles: two rules for a multi-user app (section 1): private by default, and nothing is destroyed by one tap.
- New tokens `danger-ink` and `danger-hover` for the filled destructive button, with contrast rows (sections 2.1 to 2.3).
- Navigation (new section 3.5): hidden sections leave the sidebar and the bottom bar; the bar shows Home, the first three visible sections and More. Settings and Admin sit in a second group in the sidebar and in the More sheet; the account panel keeps Sign out only. Admin shows only to admins.
- Admin tables become cards below 1280 px (`xl`), not 1024 px (section 3.4).
- New components (section 4): Switch, Dialog (confirm and typed confirm), DataTable with its phone CardList, AdminTabs, PlaceInLine; Button gains `danger`, `danger-secondary` and `sm`; StatusChip gains a `danger` variant and the user status labels; StatTile gains a plain (not a link) variant.
- New pages (section 5): `/login` in `capped` mode (plus the suspended error and a privacy link), `/waitlist`, `/settings`, `/privacy`, and `/admin` with six tabs. Home and the section pages respect hidden sections.
- New states (section 6), accessibility rows (section 7), and all new copy, including the `capped` entry for `ACCESS_COPY` (section 8). Ideas that are not in M4 are under Later.
- Mockups (static HTML, made-up people) for the key screens; the lead has the paths.

**Changes in v0.4** (D1 phase 1: logo, sign-in page, account menu, breakpoints)
- New logo and app icon (section 9, Brand). The sidebar and the not-found page show the lockup (mark plus "FDE Journey") instead of the eyebrow and the app name.
- `/login` redesigned (section 5): a split screen from 1024 px (brand panel plus sign-in card), a compact header above the card below 1024 px. Button "Continue with GitHub". Messages move above the button. The access line lives in one constant, so open or invite-only sign-up later changes one line (section 8).
- New tokens: a fixed dark brand panel (`brand-*`, the same in both schemes), `radius-xl` (16 px), `shadow-raised` (light only, sign-in card only), and the type tokens `hero`, `title-lg` and `wordmark` (section 2).
- Motion: two allowed exceptions, both only under `motion-safe`: the example path draws in once on `/login`, and a spinner turns on loading buttons (section 2.5).
- Account area with the GitHub avatar (new Avatar and AccountMenu components, sections 3 and 4). On desktop it replaces the bare Sign out at the foot of the sidebar. On phone it sits in the More sheet, above the Sign out button.
- Responsive rules for 320 to 1920 px and phone landscape (new section 3.4). Line lengths are now capped in `em`, not `ch`: in Inter, `65ch` measured 86 characters per line and `75ch` measured 101. Certification cards go to two columns only from 1280 px. The bottom bar pads for left and right safe areas, and gets a compact form on short landscape screens.
- Button: the loading state keeps full opacity (section 4).
- After the build review (2026-11-26): the brand panel uses one left edge for the lockup, headline, points and example path (the build was better than the mockup, which offset the pitch about 20 px); not-found and the error page are top-aligned at every width, like `/login` below 1024 px; Avatar initials skip leading punctuation and words with no letter or number, and a missing name shows "GitHub user" with the user icon; new token `brand-chip`; card positions re-measured on the build (section 5).

**Changes in v0.3** (from the M2 screen review)
- Closing the note editor always closes it; anything not saved stays visible in the collapsed row with its own action (NoteEditor, "Closing with unsaved changes"). The preview shows what was typed.
- Offline: ticks stay disabled, but note and Weekly notes fields stay editable; their changes wait and save by themselves when the connection returns ("Not saved yet. Saves when you're back online."). The save-failed banner is hidden while offline (sections 4, 6, 8).
- Read-only fields (signed out) keep full-contrast text instead of the 0.5 opacity look, so notes stay readable (NoteEditor).
- "Try again" and other inline text buttons get a 44 px tall hit area; after Try again, focus moves to a control that stays on screen (shared rules, ItemRow, NoteEditor, JournalEditor).
- Live regions announce "Saved" and problems, not "Saving…" (NoteEditor).
- Phone layout: `scroll-padding-bottom` so focus never hides under the bottom bar (section 3.1).
- ResourceList is a button disclosure, as built (it replaced `<details>`). Banner actions that navigate are links.
- NotePreview grid placement spelled out; new copy for note and link limits; contrast rows for `danger` and `warn` on `sunk`.

**Changes in v0.2** (from the M1 screen review)
- Toolbar: the status filter takes its natural width; search placeholders are short enough to fit 150 px (sections 4 and 8).
- "Clear search and filter" moves focus to the search field (Toolbar, EmptyState).
- Card heads keep the chip and count in one group that never splits (Card).
- CollapsibleCard is now an `h2` with a button and a stretched hit area, replacing `<details>`/`<summary>`. The stored open state wins once anything is stored.
- Focus ring: never transitioned (no `outline-color` transitions); inset by 2 px on bottom-bar cells; the page `h1` is `w-fit` (sections 2.5, 3.1, 4).
- New SkipLink component.
- States: the first-visit banner is hidden while the read-only banner shows; the skeleton covers only the toolbar and cards (section 6).
- Reading: "This week" only during that paper's 7-day window.
- Not found uses the `/login` layout plus the app name.
- NoteButton and NoteEditor arrive in M2.
- The 44 px rule applies to controls; text links in rows follow WCAG 2.5.8.
- Copy: "Nothing marked done yet."; row meta and why lines capped at 75ch; `/login` M1 banner text and an M1-only "Go to Home" link.
- Later: open the new current Scaler module once.

**What is live when.** Every component below is built in M1 with all its states, so M2 only wires up saving. Exception: NoteButton and NoteEditor are built in M2, with all their states; M1 shows no note controls, only NotePreview.

| Milestone | Works | Shown but not working yet |
|---|---|---|
| M1 (read-only parity) | Navigation, search, status filter, open and close modules and resource lists, summary tiles, current-phase panel, next class, countdown | Tick boxes and weekly notes are shown disabled. No note buttons yet. A "read-only preview" banner explains why (section 6). The sign-in button is disabled |
| M2 (sign-in and saving) | Ticks, notes (NoteButton, NoteEditor), links, weekly notes, resource ticks, sign-in and sign-out | |

## 1. Principles

1. **Phone first, thumb first.** Most ticks happen on a phone after a class or a reading session. Navigation sits at the bottom of the screen, and every control has at least a 44 px target.
2. **Where am I, and what's next?** Home opens with the current phase, the next class and the countdown. Every section and card shows its done count.
3. **Same tracker, new home.** Keep the teal identity, the three typefaces, the card-and-list layout and today's wording. The owner should not have to relearn anything.
4. **Never lose work quietly.** Every save shows its status. A failed save is visible, says what to do, and keeps the text that was typed.
5. **Calm and dense.** About 400 items live in long lists. Keep the chrome quiet: no shadows on cards, no decoration, mono type for numbers only. The one exception is `/login`, the front door: it carries the brand (dark panel, example path, a soft card shadow in light mode) so the app reads as a product. None of that crosses into the signed-in pages.

From M4b other people sign in too, so two more rules apply to every new screen:
- **Private by default, and say so where it matters.** Each person sees only their own tracker. Admin screens show counts and dates, never notes, links, Weekly notes or email addresses, and every admin page says this in its header, so an admin never wonders what they might be seeing. The privacy page is one tap away from sign-in, Settings and the waitlist.
- **Nothing is destroyed or given away by one tap.** Deleting an account, leaving the waitlist, suspending someone, removing an admin, changing permissions and raising the cap (which lets people in) each ask for confirmation in a Dialog that says exactly what will happen. Deleting an account also asks for the GitHub username. Everyday changes (ticks, section switches, letting one person in) stay one tap, as today. v0.8.3: one exception, a nudge rather than a guard: ticking a roadmap task whose core resources are unfinished asks once (section 4, ItemRow, soft lock).

## 2. Design tokens

### 2.1 Colour
The tracker's palette is kept. Changes: light `accent-soft` is lightened so teal text on it passes (the tracker's `#dcf1ec` gives 4.46:1, below 4.5). Five tokens are new: `hover`, `line-strong`, `accent-hover`, `danger` and `danger-soft`. `page` is the tracker's `--bg`, renamed so the Tailwind class reads `bg-page`.

| Token | Light | Dark | Role |
|---|---|---|---|
| `page` | `#f3f6f5` | `#0e1412` | Page background |
| `surface` | `#ffffff` | `#151d1a` | Cards, sidebar, bottom bar, fields |
| `sunk` | `#eaefed` | `#1b2521` | Resource lists, progress track, neutral chip, skeleton |
| `hover` (new) | `#eef3f1` | `#1f2a26` | Hover background for nav items and ghost or secondary buttons |
| `ink` | `#14201c` | `#e4ece9` | Main text |
| `muted` | `#5a6a64` | `#93a39d` | Meta, descriptions, placeholders, done titles, counts |
| `line` | `#d9e1de` | `#27332f` | Card borders and row dividers (decorative only) |
| `line-strong` (new) | `#74847e` | `#667872` | Borders of fields, tick boxes and secondary buttons |
| `accent` | `#0b7a68` | `#3fcfb3` | Links, eyebrow, progress fill, focus ring, checked box, current nav |
| `accent-hover` (new) | `#096a5a` | `#5fdcc3` | Primary button on hover |
| `accent-ink` | `#ffffff` | `#06211b` | Text and tick mark on `accent` |
| `accent-soft` | `#e2f4ef` (was `#dcf1ec`) | `#143a32` | "Complete" chip, "Edit note" button, current nav item |
| `warn` | `#9a5600` | `#f0b35a` | "Behind" chip, warning banner text |
| `warn-soft` | `#fbeed8` | `#3a2b13` | Warning banner and chip background |
| `danger` (new) | `#b42318` | `#ff958a` | "Not saved", field errors |
| `danger-soft` (new) | `#fdeceb` | `#3d1915` | Error banner background; "Suspended" chip; hover of the `danger-secondary` button |
| `danger-ink` (v0.5) | `#ffffff` | `#2a0a07` | Text on a filled `danger` button |
| `danger-hover` (v0.5) | `#912018` | `#ffb1a8` | Filled `danger` button on hover |

The filled `danger` button appears only as the confirm button inside a destructive Dialog (section 4), so red stays rare. Everywhere else a destructive action is a `danger-secondary` button (red text and border on `surface`).

Dark mode follows the system setting (`prefers-color-scheme`). Set `color-scheme: light dark` so native controls match, and add `<meta name="theme-color">` for both schemes (`page` values).

**Brand panel tokens (new in v0.4).** Used only by the `/login` brand panel from 1024 px. They have **the same value in both schemes**: the panel is always dark, in light mode too, so the mint accent always sits on dark (the research pattern "dark branding sidebar"). Nothing interactive sits on the panel; if a link is ever added there, its focus ring uses `brand-accent`.

| Token | Both schemes | Role |
|---|---|---|
| `brand-panel` | `#0c1f1a` | Panel background (plus a decorative glow and dot grid, section 5) |
| `brand-card` | `#12302a` | Example-path card on the panel |
| `brand-ink` | `#e8f0ed` | Wordmark, headline, labels in the example path |
| `brand-muted` | `#a3b8b1` | Value points, caption, percentages |
| `brand-accent` | `#3fcfb3` | Logo mark, walked part of the path, check icons, chip text (same as dark `accent`) |
| `brand-faint` | `#5d7c74` | Route not walked yet (dashed), upcoming node ring |
| `brand-line` | `#2a4a42` | Example-card border (decorative) |
| `brand-chip` (as built) | `#143a32` | Background of the "Example" chip (the dark `accent-soft` value, fixed so it stays the same in light mode) |

The "Example" chip on the panel uses `brand-accent` text on `brand-chip`.

**Chart tokens (new in v0.8).** Seven `kind-*` colours for the weekly chart and five `heat-*` steps for the activity calendar, used only on `/insights` (section 10.3 has the values, contrast and the colour-blindness check).

### 2.2 Contrast
Computed with the WCAG 2.x formula (relative luminance with sRGB linearisation, ratio = (L1 + 0.05) / (L2 + 0.05)) on 2026-11-25. Text needs 4.5:1. Field borders, tick boxes, focus rings and the progress fill need 3:1 (WCAG 1.4.11).

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `page` | Page text | 15.41 | 15.50 |
| Text | `ink` | `surface` | Card text, item titles | 16.76 | 14.29 |
| Text | `ink` | `sunk` | Text in resource lists, info banner | 14.42 | 13.11 |
| Text | `ink` | `hover` | Hovered nav item | 14.94 | 12.33 |
| Text | `ink` | `accent-soft` | Current nav item | 14.70 | 10.39 |
| Text | `muted` | `page` | Descriptions, facts labels | 5.25 | 7.07 |
| Text | `muted` | `surface` | Meta, placeholders, done titles, nav labels | 5.71 | 6.52 |
| Text | `muted` | `sunk` | Meta in resource lists, neutral chip | 4.91 | 5.98 |
| Text | `muted` | `hover` | Count on hovered nav item | 5.09 | 5.62 |
| Text | `muted` | `accent-soft` | Count on current nav item | 5.01 | 4.74 |
| Text | `accent` | `page` | Eyebrow, links on the page | 4.83 | 9.57 |
| Text | `accent` | `surface` | Links on cards, current bottom-bar item | 5.25 | 8.82 |
| Text | `accent` | `sunk` | Links in resource lists | 4.52 | 8.09 |
| Text | `accent` | `accent-soft` | "Complete" chip, "Edit note" button | 4.61 | 6.42 |
| Text | `accent-ink` | `accent` | "Current" chip, primary button | 5.25 | 8.69 |
| Text | `accent-ink` | `accent-hover` | Primary button on hover | 6.52 | 10.08 |
| Text | `warn` | `warn-soft` | "Behind" chip, warning banner | 4.95 | 7.36 |
| Text | `warn` | `surface` | Warning text on cards | 5.67 | 9.24 |
| Text | `danger` | `danger-soft` | Error banner | 5.75 | 7.36 |
| Text | `danger` | `surface` | "Not saved", field error | 6.57 | 8.11 |
| Text | `danger` | `sunk` | "Not saved" and tick errors in resource lists | 5.66 | 7.44 |
| Text | `warn` | `sunk` | "Not saved yet" in resource lists | 4.88 | 8.48 |
| UI | `line-strong` | `surface` | Field and tick-box border on cards | 3.93 | 3.68 |
| UI | `line-strong` | `page` | Field border on the page | 3.61 | 3.99 |
| UI | `line-strong` | `sunk` | Tick-box border in resource lists | 3.38 | 3.37 |
| UI | `accent` | `page` | Focus ring on the page | 4.83 | 9.57 |
| UI | `accent` | `sunk` | Focus ring in lists, progress fill on its track | 4.52 | 8.09 |

Brand and logo pairs (v0.4, computed 2026-11-26 with the same formula; brand tokens are the same in both schemes, so one number):

| Kind | Foreground | Background | Used for | Ratio |
|---|---|---|---|---|
| Text | `brand-ink` | `brand-panel` | Wordmark, headline | 14.77 |
| Text | `brand-muted` | `brand-panel` | Value points | 8.19 |
| Text | `brand-ink` | `brand-card` | Path labels, card title | 12.23 |
| Text | `brand-muted` | `brand-card` | Percentages, caption | 6.78 |
| Text | `brand-accent` | `#143a32` | "Example" chip | 6.42 |
| UI | `brand-accent` | `brand-panel` | Logo mark, check icons | 8.79 |
| UI | `brand-accent` | `brand-card` | Walked path, done nodes | 7.28 |
| UI | `brand-faint` | `brand-card` | Dashed route, upcoming node (the figure is decorative and `aria-hidden`, but it still reaches 3:1) | 3.10 |
| UI | `accent` | `page` | Logo mark on the page (light / dark) | 4.83 / 9.57 |
| UI | `#ffffff` | `#0b7a68` | Mark on the app icon tile | 5.25 |
| UI | `#0b7a68` | `#dee1e6` / `#202124` / `#35363a` | App icon tile on typical light and dark browser tab strips | 4.01 / 3.06 / 2.30 (the white mark carries it on the darkest strip) |
| Text | `accent` | `accent-soft` | Avatar initials (light / dark) | 4.61 / 6.42 |

`brand-line` on `brand-card` (1.46) and `brand-panel` against the dark `page` (1.09) are decorative only.

M4b pairs (v0.5, computed 2026-11-26 with the same formula):

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `danger-ink` | `danger` | Filled destructive button ("Delete my account" in the Dialog) | 6.57 | 8.66 |
| Text | `danger-ink` | `danger-hover` | The same, on hover | 8.66 | 10.57 |
| Text | `danger` | `surface` | `danger-secondary` button text, "Leave the waitlist" | 6.57 | 8.11 |
| Text | `danger` | `danger-soft` | `danger-secondary` on hover, "Suspended" chip, Dialog error | 5.75 | 7.36 |
| Text | `danger` | `page` | Field error under a field on the page | 6.05 | 8.80 |
| Text | `warn` | `warn-soft` | "Waitlisted" chip | 4.95 | 7.36 |
| Text | `accent` | `hover` | Current AdminTabs link on hover (light / dark) | 4.68 | 7.61 |
| UI | `danger` | `surface` | `danger-secondary` button border | 6.57 | 8.11 |
| UI | `line-strong` | `surface` | Switch off: track border and thumb | 3.93 | 3.68 |
| UI | `accent` | `surface` | Switch on: track | 5.25 | 8.82 |
| UI | `accent-ink` | `accent` | Switch on: thumb and its check mark | 5.25 | 8.69 |

Courses & badges pairs (v0.7; no new tokens, values from the tables above):

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `surface` | "Badge" tag chip; "Top pick for the FDE role:" lead-in | 16.76 | 14.29 |
| Text | `muted` | `sunk` | Phase chip (neutral) | 4.91 | 5.98 |
| UI | `line-strong` | `surface` | Tag chip outline (decorative: the text carries the meaning) | 3.93 | 3.68 |

v0.19: the Claude FDE path card and the path view use only pairs from these tables; they are listed in 16.9.

Resource-list bar pairs (v0.8.1; no new tokens, values from the tables above, rechecked 2026-12-04). The bar sits on the card (`surface`), so the fill must stand out from both its track and the card:

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| UI | `accent` | `sunk` | Resource-list bar: fill on its track | 4.52 | 8.09 |
| UI | `accent` | `surface` | Resource-list bar: fill next to the card | 5.25 | 8.82 |

The track (`sunk` on `surface`, 1.16 light and 1.09 dark) only shows where the bar would end; the "x/y" text carries the number, as for every ProgressBar.

Core chip pairs (v0.8.2; no new tokens). The chip sits in the resource list box (`sunk`):

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `sunk` | "Core" tag chip | 14.42 | 13.11 |
| UI | `line-strong` | `sunk` | Tag chip outline (decorative: the text carries the meaning) | 3.38 | 3.37 |

Lowest text pair: 4.52 (light `accent` on `sunk`). Lowest UI pair: 3.10 (`brand-faint` on `brand-card`, decorative figure), then 3.37 (dark `line-strong` on `sunk`). `line` on `surface` is 1.33 (light) and 1.31 (dark); it is only used for decorative dividers and must never be the only border of a control. Disabled controls are exempt from contrast rules but must still look disabled (section 4).

### 2.3 Tailwind setup
Tokens live as CSS variables, so components never need `dark:` variants for colour. Clear Tailwind's default palette so only these colours exist.

```css
/* web/app/globals.css (sketch) */
@import "tailwindcss";
:root {
  color-scheme: light dark;
  --page:#f3f6f5; --surface:#ffffff; --sunk:#eaefed; --hover:#eef3f1;
  --ink:#14201c; --muted:#5a6a64; --line:#d9e1de; --line-strong:#74847e;
  --accent:#0b7a68; --accent-hover:#096a5a; --accent-ink:#ffffff; --accent-soft:#e2f4ef;
  --warn:#9a5600; --warn-soft:#fbeed8; --danger:#b42318; --danger-soft:#fdeceb;
  --overlay-shadow: 0 8px 24px rgb(0 0 0 / 0.14);
  --raised-shadow: 0 1px 2px rgb(16 40 34 / 0.05), 0 12px 32px rgb(16 40 34 / 0.08);   /* v0.4, sign-in card only */
  /* v0.4 brand panel: same in both schemes, so not repeated in the dark block */
  --brand-panel:#0c1f1a; --brand-card:#12302a; --brand-ink:#e8f0ed; --brand-muted:#a3b8b1;
  --brand-accent:#3fcfb3; --brand-faint:#5d7c74; --brand-line:#2a4a42; --brand-chip:#143a32;
}
@media (prefers-color-scheme: dark) { :root {
  --page:#0e1412; --surface:#151d1a; --sunk:#1b2521; --hover:#1f2a26;
  --ink:#e4ece9; --muted:#93a39d; --line:#27332f; --line-strong:#667872;
  --accent:#3fcfb3; --accent-hover:#5fdcc3; --accent-ink:#06211b; --accent-soft:#143a32;
  --warn:#f0b35a; --warn-soft:#3a2b13; --danger:#ff958a; --danger-soft:#3d1915;
  --overlay-shadow: 0 8px 24px rgb(0 0 0 / 0.5);
  --raised-shadow: none;   /* the card's border is enough on dark */
} }
@theme {
  --color-*: initial;   /* drop Tailwind's default palette */
  --font-display: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 12px; --radius-xl: 16px;
}
/* v0.4: add to @theme inline: --color-brand-panel … --color-brand-line (var() of each),
   and --shadow-raised: var(--raised-shadow). */
/* v0.5: --danger-ink:#ffffff; --danger-hover:#912018 in :root, and
   --danger-ink:#2a0a07; --danger-hover:#ffb1a8 in the dark block; add
   --color-danger-ink and --color-danger-hover to @theme inline. */
@theme inline {
  --color-page: var(--page); --color-surface: var(--surface); --color-sunk: var(--sunk); --color-hover: var(--hover);
  --color-ink: var(--ink); --color-muted: var(--muted); --color-line: var(--line); --color-line-strong: var(--line-strong);
  --color-accent: var(--accent); --color-accent-hover: var(--accent-hover); --color-accent-ink: var(--accent-ink); --color-accent-soft: var(--accent-soft);
  --color-warn: var(--warn); --color-warn-soft: var(--warn-soft); --color-danger: var(--danger); --color-danger-soft: var(--danger-soft);
  --shadow-overlay: var(--overlay-shadow);
}
```

### 2.4 Typography
Load fonts from npm in the root layout, one import per weight (`import "@fontsource/inter/400.css";` and so on), using the static `@fontsource` packages already pinned in `web/package.json` (5.3.0). Never `next/font/google` or a Google Fonts link. Load only the weights below; a missing weight makes the browser fake it.

| Role | Package | Weights to import | `font-family` | Fallback |
|---|---|---|---|---|
| Display (headings, app name) | `@fontsource/space-grotesk` | 600 | `"Space Grotesk"` | `ui-sans-serif, system-ui, sans-serif` |
| Body | `@fontsource/inter` | 400, 500, 600 | `"Inter"` | `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif` |
| Mono (numbers, counts, dates, chips) | `@fontsource/jetbrains-mono` | 500, 600 (the M1 skeleton imports only 500; add `600.css`) | `"JetBrains Mono"` | `ui-monospace, SFMono-Regular, Menlo, monospace` |

| Token | Font | Size / line height | Weight | Use |
|---|---|---|---|---|
| `display` | Display | `clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)` (28 to 36 px) / 1.1, tracking -0.01em | 600 | Page `h1` |
| `title` | Display | 18 px / 1.3 | 600 | Card `h2`, phase name in the current-phase panel |
| `body` | Body | 15 px / 1.55 | 400 | Default text |
| `body-strong` | Body | 15 px / 1.55 | 500 | Item titles, nav labels, buttons |
| `input` | Body | 16 px / 1.5 | 400 | All fields. 16 px stops iOS Safari zooming on focus |
| `small` | Body | 13 px / 1.45 | 400 | Meta, descriptions, previews, banners, "why" lines |
| `tab-label` | Body | 12 px / 1.2 | 500 | Bottom-bar labels |
| `label` | Mono | 12 px / 1.3, uppercase, tracking 0.08em | 600 | Eyebrow, kickers, chips, group labels, fact labels |
| `num` | Mono, tabular figures | 13 px / 1.4 | 500 | Counts ("3/7"), date ranges, item index |
| `num-lg` | Mono, tabular figures | 26 px / 1.2 | 600 | Tile numbers |
| `hero` (v0.4) | Display | `clamp(2rem, 1.2rem + 1.6vw, 2.5rem)` (32 to 40 px) / 1.15, tracking -0.02em, `text-wrap: balance` | 600 | `/login` headline on the brand panel only |
| `title-lg` (v0.4) | Display | 24 px / 1.25, tracking -0.01em | 600 | Sign-in card `h1` |
| `wordmark` (v0.4) | Display | 18 px (below 1024 px and in the sidebar) or 20 px (brand panel) / 1, tracking -0.01em | 600 | "FDE Journey" in the lockup (section 9) |

Nothing smaller than 12 px. Body text lines stay under about 75 characters. **v0.4: cap line length in `em`, not `ch`.** Inter's "0" (what `ch` measures) is much wider than an average letter, so on 2026-11-26 `65ch` measured 86 characters per line and `75ch` measured 101. Use `max-w-[34em]` (about 73 characters at any font size) for page descriptions, card sub lines and descriptions, row meta and why lines, note previews, the "Start here" line and the Home footer note. Titles may use the full width.

### 2.5 Spacing, radius, shadow, motion, breakpoints
- **Spacing**: Tailwind's default 4 px scale. Use 4, 8, 12, 16, 20, 24, 32, 40, 64 px only. Card padding 16 px; gap between cards 12 px; gap between page sections 20 px (phone) and 24 px (desktop).
- **Radius**: `sm` 6 px (focus ring, skeleton blocks), `md` 10 px (fields, buttons, resource list box), `lg` 12 px (cards, tiles, panels, sheet, account panel), `xl` 16 px (v0.4: sign-in card and example-path card only), `full` (chips, progress bar, avatar).
- **Shadow**: cards and tiles have none, only a 1 px `line` border. `shadow-overlay` is only for the "More" sheet, the account panel (v0.4) and the focused SkipLink. `shadow-raised` (v0.4) is only for the sign-in card, and is `none` in dark mode.
- **Motion**: 150 ms ease-out for colour changes, 200 ms for caret rotation, 300 ms for progress-bar width. v0.4 adds two exceptions, both `motion-safe` only: on `/login` the walked part of the example path draws in once (900 ms ease-out after 150 ms, `stroke-dashoffset`), and its nodes fade in (200 ms each, staggered 0.2, 0.5 and 0.9 s); a loading button shows an 18 px ring spinner (one turn per 800 ms, linear) in place of its icon. Nothing else moves. Colour transitions list their properties (`transition-[color,background-color,border-color]`), not Tailwind's `transition-colors`, which also animates `outline-color` and makes the focus ring fade in from the text colour. The focus ring always appears at once. Under `prefers-reduced-motion: reduce` all of it is off (use Tailwind's `motion-safe:`), including skeleton pulsing.
- **Breakpoints**: Tailwind defaults. Below `lg` (1024 px) is the phone layout; `md` (768 px) and `xl` (1280 px) only change grids and gutters. Layouts must also work at 320 px with no sideways scrolling. Full table in section 3.4.

## 3. Layout

### 3.1 Phone and tablet (below 1024 px)
- Set the viewport to `viewport-fit=cover` (Next.js `viewport` export, `viewportFit: "cover"`) so the safe-area insets below work on phones with a notch.
- No top bar. The page header is the first thing on screen; pad the top with `max(24px, env(safe-area-inset-top))`.
- **Bottom bar**, fixed: `surface` background, 1 px `line` top border, height 64 px plus `env(safe-area-inset-bottom)`. Five equal cells: **Home, Roadmap, Reading, Scaler, More** (v0.5: Home, the first three visible sections and More; section 3.5). Each cell is a 22 px icon above a `tab-label`, the whole cell is the target (at least 48 px tall). Default colour `muted`. Current page: icon and label `accent`, a 3 px by 24 px `accent` pill above the icon, and `aria-current="page"`. Focus ring inset (`outline-offset: -2px`) so the bottom edge of the screen never clips it.
- **More** is a button (`aria-expanded`, `aria-controls`). It opens a sheet above the bar: `surface`, `lg` top corners, `shadow-overlay`, over a scrim of `rgb(0 0 0 / 0.3)`. Rows 52 px tall: Certifications, Projects, Career (v0.5: the visible sections not in the bar, then Settings and Admin; section 3.5), then a divider and the account row (v0.4; it replaces the M2 Sign out row): Avatar, the name and "Signed in with GitHub", and a secondary "Sign out" button (AccountMenu, section 4). It closes on choosing a row, on Escape and on tapping the scrim; focus goes to the first row on open and back to More on close. When the current page is in the sheet, More takes the current style.
- v0.7, **sheet height.** The sheet never runs off the top of the screen: `max-height: calc(100dvh - {bar height} - env(safe-area-inset-bottom) - max(8px, env(safe-area-inset-top)))` (bar height 64 px, or 48 px on short screens), `overflow-y: auto`, `overscroll-behavior: contain`. Why: with Courses the owner's sheet holds Certifications, Courses, Projects, Career, Settings, Admin and the account row, about 422 px tall (estimated from the classes in `BottomBar.tsx`, not measured). On an 844×390 phone in landscape only about 342 px sit above the compact bar, so the top 80 px (Certifications and half of Courses) would be off screen and unreachable. Before Courses it overflowed by about 28 px. Opening the sheet focuses its first row, which scrolls it into view.
- Side padding `max(16px, env(safe-area-inset-left/right))`. Bottom padding 24 px plus the bar height, so the last row is never hidden.
- Set `scroll-padding-bottom: calc(64px + env(safe-area-inset-bottom) + 16px)` on `html` below `lg`, so a control reached with Tab (or scrolled to with `#item-…`) is never hidden under the bar. Without it, the M2 review found 8 of 40 Tab stops on `/roadmap` at 390 px hidden behind the bar (WCAG 2.4.11).

### 3.2 Desktop (1024 px and wider)
- **Sidebar**, fixed on the left, 248 px wide, full height, `surface` with a 1 px `line` right border, padding 24 px by 16 px.
  - Top: the lockup (v0.4, section 9): the 24 px mark in `accent` and "FDE Journey" (`wordmark`, 18 px, `ink`), padding 0 12 px so it lines up with the nav labels. It replaces the eyebrow and app name; the Home page header keeps its eyebrow.
  - Nav: Home, Roadmap, Reading, Scaler course, Certifications, Projects, Career (today's tab order). v0.5: only the visible sections, then a second group with Settings and Admin (section 3.5). v0.8: **Insights** sits right after Home, always shown, with no count (section 10.7). v0.7: **Courses** (label "Courses", the page `h1` is "Courses & badges") sits between Certifications and Projects and is always shown, like Home and Roadmap. Each link is 44 px tall, `md` radius, 20 px icon, label (`body-strong`) and a right-aligned count (`num`, `muted`) as on today's tabs. Hover: `hover` background. Current: `accent-soft` background, `ink` label, `accent` icon, `aria-current="page"`.
  - Bottom, pinned: "Readiness review · N days left" (`small`, `muted`), then a 1 px `line` divider with 8 px above and below it, then the account button (v0.4, AccountMenu, section 4). It replaces the M2 ghost "Sign out" button.
- **Main area**: left margin 248 px; content column at most 960 px wide, centred in the remaining space; padding 40 px top, 32 px sides, 64 px bottom.

Nav counts (same as today's tabs): Roadmap = roadmap tasks done (`l` ids only); Reading = papers and books done; Scaler course = classes done; Certifications = passed of 7; Courses (v0.7) = courses done of 32 (27 in v0.7, 32 from v0.19); Projects = complete of 3; Career = career milestones done. Home has none.

Icons: one set, line style, 1.75 px stroke, always next to a visible label, `aria-hidden`. Suggested `lucide-react` (1.80.0 on npm on 2026-11-25; adding it is the lead's call): house, map, book-open, graduation-cap, award, folder-git, briefcase, ellipsis; v0.7 badge-check for Courses (as built).

### 3.3 Page frame and grid
Every page: page header, banner area, then content. Content is a single column of cards. Grids: summary tiles by tile count (v0.7, section 5, Home: 2 columns below `md`; 3 or 4 from `md` or `xl`); certification cards 1 column below `xl`, 2 from `xl` (v0.4, was `md`; section 3.4); current-phase panel 1 column below `md`, 2 columns (`1.1fr 1fr`) from `md`.

```
390 px (Home)                          1280 px (Home)
+--------------------------------+     +-----------+------------------------------------------+
| AI ENGINEERING & FDE . dates   |     | AI ENG.   |   (content max 960 px, centred)          |
| FDE Journey             (h1)   |     | FDE       |   AI ENGINEERING & FDE . dates           |
| SCALER CLASSES Mon.Wed.Fri ... |     | Journey   |   FDE Journey                    (h1)    |
| NEXT CLASS  Today, 09:00 IST   |     |           |   SCALER CLASSES ..  NEXT CLASS ..  ...  |
| READINESS REVIEW  N days left  |     | > Home    |   [banner, if any]                       |
| [banner, if any]               |     |   Roadmap |   [tile]     [tile]     [tile]           |
| [tile]        [tile]           |     |   Reading |   [tile]     [tile]     [tile]           |
| [tile]        [tile]           |     |   Scaler  |   +-------------------+----------------+ |
| [tile]        [tile]           |     |   Certs   |   | ROADMAP . dates   | UP NEXT THIS   | |
| +----------------------------+ |     |   Projects|   | Phase n . Title   |  PHASE         | |
| | ROADMAP . dates            | |     |   Career  |   | x/y tasks  [bar]  | -> task        | |
| | Phase n . Title [CHIP]     | |     |           |   | SCALER . Module n | -> task        | |
| | ...  UP NEXT THIS PHASE    | |     | N days    |   +-------------------+----------------+ |
| +----------------------------+ |     | Sign out  |   footer note                            |
| Home Roadmap Reading Scaler More     +-----------+------------------------------------------+
+--------------------------------+       248 px
```

### 3.4 Responsive rules (v0.4)
Checked on 2026-11-26 with screenshots of the current app at 320, 390, 844×390, 768, 1024, 1280, 1440 and 1920 px. There was no sideways scrolling at any size; the problems were line length, cramped two-column cards on tablets, and empty space on wide screens.

| Width (example device) | Navigation | Content column | Side gutters | Grids and reflow | Toolbar |
|---|---|---|---|---|---|
| 320 (small phone) | Bottom bar | Full width | `max(16px, safe area)` | Tiles 2 columns; NowPanel 1; certification cards 1; card heads wrap the chip and count group under the title | Wraps: search on its own row, filter under it at natural width |
| 390 (phone) | Bottom bar | Full width | `max(16px, safe area)` | As 320 | One row (search plus filter) |
| 844×390 (phone landscape) | Bottom bar, compact when the screen is under 500 px tall (below) | Full width | `max(16px, safe area)`; the notch is on a side now, so the left and right insets matter | Tiles 3 (from `md`); NowPanel 2; certification cards 1 | One row |
| 768 (tablet portrait) | Bottom bar. The sidebar would leave only 520 px of content | Full width, so 720 px | 24 px from `md` (was 16) | Tiles 3; NowPanel 2; **certification cards 1** (two columns gave 362 px cards: titles on three lines, chips pushed under the sub line) | One row |
| 1024 (tablet landscape, small laptop) | **Sidebar** (248 px) from `lg` | 712 px (1024 − 248 − 2 × 32) | 32 px | As 768; certification cards still 1 (two columns would give 350 px cards) | One row |
| 1280 (laptop) | Sidebar | 960 px, centred in the space right of the sidebar | at least 32 px | **Certification cards 2 from `xl`** (474 px each) | One row |
| 1440 (desktop) | Sidebar | 960 px, centred | auto (about 116 px each side) | As 1280 | One row |
| 1920 (large desktop) | Sidebar | 960 px, centred | auto (about 356 px each side) | As 1280. No two-column dashboard yet: Home fits in about 700 px and has nothing for a second column. Revisit with M5 insights (Later) | One row |

- **Where the bar becomes the sidebar:** at 1024 px (`lg`), as today. Nothing changes at 768 except gutters and grids.
- **Content width:** one 960 px cap for every signed-in page, including on very wide screens, because rows are text and a wider column only spreads the title and its note button further apart. Text inside the column is capped at `34em` (section 2.4), so a row's title can be wide but its meta lines stay readable.
- **Cards:** always one column of cards, except tiles (2, then 3 or 4; v0.7 rule by count in section 5, Home) and certification cards (2 from `xl`). The Home NowPanel goes to 2 columns from `md`. Card heads keep the rule from section 4 (Card): the chip and count group never splits.
- **Tables:** the admin pages (v0.5) are the first. They show as a table from 1280 px (`xl`) and as one card per row below it (DataTable and CardList, section 4). Not from `lg`: at 1024 px the content column is 712 px, and the Users table needs about 900 px. Later tables (for example job applications) follow the same rule unless they fit 712 px.
- **Phone landscape (short screens):** when `(max-height: 500px)` and below `lg`, the bottom bar is 48 px tall plus the safe area, with the icon (20 px) beside the label instead of above it. It keeps the five cells and the current-page pill (on the left of the icon). `scroll-padding-bottom` follows the shorter bar. `/login` hides its tagline at this size (section 5).
- **Safe areas (notched phones):** keep `viewport-fit=cover`. Page and sheet padding already use `max(16px, env(safe-area-inset-*))`. **New:** the bottom bar's list gets `padding-left: env(safe-area-inset-left)` and `padding-right: env(safe-area-inset-right)`, so in landscape the first and last cells stay clear of the notch and the rounded corners; its background still runs to the edges. The More sheet and the account panel stay above the bar, so they inherit its inset.
- **Zoom:** at 200% text zoom on a 1280 px laptop the layout behaves like 640 px (bottom bar), which is supported.

### 3.5 Navigation with chosen sections, Settings and Admin (v0.5)
Every user chooses which sections they see (`M4-DESIGN.md` section 5). New users start with Roadmap, Reading and Certifications; the owner keeps all six. Hidden sections leave the navigation and Home; their pages still open from a direct link (section 5, "Hidden section opened directly").

**Where Settings and Admin live: the sidebar and the More sheet, not the account panel.** A new user must find Settings to turn on Scaler, Projects or Career, so it sits in plain sight with the other destinations, on both phone and desktop, in the same place relative to the sections. The account panel stays a one-action disclosure (Sign out), which keeps its simple, tested pattern (section 4, AccountMenu). The Home first-visit banner also links to Settings (section 8).

*Desktop sidebar (1024 px and wider).*
```
 [mark] FDE Journey
 Home
 Insights                           v0.8, always shown, no count
 Roadmap                4/57
 Reading                1/18
 Certifications          0/7        visible sections only, in today's order
 ------------------------------     1 px line, 8 px above and below
 Settings                           gear icon
 Admin                              shield icon, admins only
            (space)
 Readiness review · 81 days left
 ------------------------------
 (SE) Sam Example            ^      account button, unchanged
```
- The second group is a second `<ul>` inside the same `<nav aria-label="Sections">`, with a 1 px `line` top border (8 px above and below). Its links look and behave like the section links (44 px, 20 px icon, `body-strong`, `aria-current="page"`), with no count. Icons: lucide `settings` and `shield`.
- Settings is current on `/settings`; Admin is current on `/admin` and every `/admin/...` page.
- Admin appears only when the user holds at least one admin permission (section 5, `/admin`). Hiding it is not the protection; every admin page checks on the server.
- The Admin link goes to the first admin page the user may open, in tab order (Overview, Users, Waitlist, Sign-up, Admins, Audit log; v0.9: Content between Sign-up and Admins, section 11.2).
- v0.9, **Notifications** (bell icon, everyone) is the first row of the second group, above Settings, with an unread badge; see section 11.6.
- Height: the owner has seven sections plus Settings and Admin, nine links of 44 px with 4 px gaps. Below about 680 px of window height the list no longer fits with the foot, so the nav part of the sidebar scrolls (`overflow-y: auto`, `min-height: 0`) while the lockup and the foot stay put. Check at 1024×600. v0.7: with Courses the owner has ten links, so the list scrolls below about 730 px of window height. That is handled by the existing scroll (as built in `Sidebar.tsx`); nothing else changes. At 1280×900 all ten fit with room to spare (`courses-1280-light-top.png`).

*Phone and tablet (below 1024 px).*
- **Bottom bar:** Home, then the **first three visible sections** in today's order, then More. Owner: Home, Roadmap, Reading, Scaler, More (unchanged). New user with the defaults: Home, Roadmap, Reading, Certifications, More. With fewer visible sections the bar has fewer cells (at least Home, Roadmap and More); the grid takes as many equal columns as there are cells.
- **More sheet,** top to bottom: the visible sections not in the bar (52 px rows, as today); then a 1 px `line` divider; Notifications (v0.9, section 11.6); Settings; Admin (admins only); a divider; the account row (unchanged). v0.9: when something is new, the More icon carries the unread badge; the bar's cells don't change. When no section is left for the sheet, it starts with Settings. Opening it still focuses the first row.
- More takes the current style whenever the current page is in the sheet, including `/settings` and `/admin/...`.
- A section moving between the bar and the sheet when the user switches sections on or off is expected; the order of sections never changes.
- v0.7, **Courses** counts as a visible section that is always on. Because it comes after Certifications, the bar doesn't change for the owner (Home, Roadmap, Reading, Scaler, More) or for new users (Home, Roadmap, Reading, Certifications, More). Courses is the first row of the sheet for new users and the second for the owner, after Certifications. A user who turns off Reading and Certifications gets Home, Roadmap, Courses and More. None of these cases causes a layout problem except the sheet's height in phone landscape (section 3.1, sheet height). Courses never shows the hidden-section banner and isn't named in the first-visit sentence, because it can't be switched off.
- v0.8, **Insights** is not a section (it has no items and no count), so it never takes a bottom-bar cell. It is the **first row of the More sheet** for everyone, above the sections not in the bar, because it comes right after Home in the sidebar order. Opening the sheet now focuses Insights. More takes the current style on `/insights`. The owner's sheet grows by one 52 px row (about 474 px in all); the v0.7 sheet-height rule already scrolls it in phone landscape. Details in section 10.7.

- v0.14, **Jobs** (M8a) is a switchable section after Career, off for new users and on for the owner; it follows the bar and sheet rules above (the owner's bar doesn't change; Jobs is the sheet row after Career). Details in 11.15.2.
- v0.16, **Log** (M10) is a switchable section placed after Insights in the sidebar; like Insights it never takes a bottom-bar cell and is the More sheet's second row, after Insights. Details in 13.2.
- v0.18, **Plan** (M12) is a switchable section placed right after Home in the sidebar (Home, Plan, Insights, Log, Roadmap, …); it never takes a bottom-bar cell and is the More sheet's **first** row, above Insights, so opening the sheet focuses Plan. No count. Details in 15.2.

**Home and section counts.** Sidebar counts, StatTiles and the NowPanel's Scaler part follow the same choices (section 5, Home).

## 4. Components
Shared rules:
- Focus ring: `outline: 2px solid accent; outline-offset: 2px` on `:focus-visible`. Never removed, never transitioned (section 2.5). Exceptions: bottom-bar cells use `outline-offset: -2px` (section 3.1), and the Scaler card head draws the ring for its button (CollapsibleCard).
- Disabled means `opacity: 0.5`, `cursor: not-allowed`, and the native `disabled` attribute.
- Controls (buttons, fields, selects, tick boxes, summaries, nav items, tiles, the skip link) have hit areas at least 44 by 44 px, even when the visible shape is smaller (extend with padding or an inset `::before`).
- Text links inside rows or sentences (item titles, note links, the "Sign in" link in a banner) follow WCAG 2.5.8 instead: at least 24 by 24 px, or spaced so that a 24 px circle centred on each one does not overlap another target. One-line title links are about 19 px tall and pass by spacing.
- Inline text buttons ("Try again", "Fix link", "Fix note") are controls, so they get the 44 px rule: `inline-flex min-h-11 items-center` (the line that holds them grows to 44 px), underlined, `font-sans`, in the colour of their line. M2 built them 18 px tall.
- A control that disappears when it has done its job must move focus first, never leave it on the page body. Each component says where focus goes.

**SkipLink.** "Skip to content", the first focusable element on every page that has the sidebar or bottom bar; it targets `<main id="main">`. Visually hidden until focused (hidden with the `sr-only` technique, never `display: none`). When focused: fixed 12 px from the top and left, above everything (`z-50`), at least 44 px tall (`inline-flex items-center`, padding 0 16 px), `surface` background, 1 px `line-strong` border, `md` radius, `shadow-overlay`, `body-strong` in `accent`. In Tailwind, `focus:not-sr-only` resets padding to 0, so set the padding with `focus:` utilities after it. States: hidden, focused.

**PageHeader.** Optional eyebrow (`label`, `accent`), `h1` (`display`), optional description (`small`, `muted`, `max-w-[34em]`), optional facts. The `h1` gets `tabindex="-1"` so focus can move to it after navigation, and `w-fit` so the focus ring (shown after keyboard navigation only) hugs the title instead of spanning the column. States: default only.

**Facts.** A `<dl>` that wraps: `dt` in `label`/`muted`, `dd` in `small` at weight 500, `ink`. Gap 8 px by 18 px. Loading: `dd` shows "–" until the client has computed it.

**Banner.** Full-width strip, `md` radius, padding 10 px by 14 px, `small` text, optional action after the message: an underlined link at weight 600 when it goes to another page ("Sign in" goes to `/login?next={this page}`), an inline text button when it acts on the page. Variants: info (`ink` on `sunk`, `role="status"`), warning (`warn` on `warn-soft`, `role="status"`), error (`danger` on `danger-soft`, `role="alert"`). Banners have no close button: each goes away when its cause does ("Back online." hides itself after 4 s). Show at most two, highest first: error, warning, info. v0.17: one exception, the one-time "New: a short tour of the app." banner on Home, which has a "No thanks" inline text button, because a new feature never goes away by itself (14.6). A banner may hold more than one action (the first-visit banner has the "Settings" link and the "Take the tour" button, 14.5).

**StatTile.** A link card to its section: `surface`, `line` border, `lg` radius, padding 14 px by 16 px. Number (`num-lg`), label (`small`, `muted`), ProgressBar. Hover: border `line-strong`. Focus: ring. Loading: skeleton. Zero is not special: "0/57" and an empty bar.
- v0.7, **bar at the bottom.** Tiles in a row stretch to the same height, but the bar followed the label, so a two-line label ("Courses done · 0 badges earned" at 1280 px, "Scaler classes · now Module 1" at 390 px) put its bar lower than its neighbours' (`home-1280-dark.png`, `home-390-light.png`). Make the tile a column and push the bar down: tile `flex flex-col gap-1` (replacing `grid content-start gap-1`), ProgressBar `mt-auto` inside a wrapper with `pt-1.5` (so the 6 px gap above it stays when the label is the longest in the row). The `li` keeps `grid` so the tile fills its cell.
- v0.5, **plain variant** (admin Overview): the same box as a `<div>`, not a link, so no hover border and no focus. The bar is optional (only "Places taken" has one). When the admin may open the matching tab (for example Waitlist), the tile is a link to it, with the usual hover and focus. The number keeps a visually hidden full reading, for example "42 of 100 places taken".

**ProgressBar.** 6 px tall, `full` radius, `sunk` track, `accent` fill, width animates (motion rule). `aria-hidden="true"` because the number beside it already says the same. v0.8.1: built from block `<span>`s, so it may sit inside a button (ResourceList).

**StatusChip.** `label` type, padding 3 px by 8 px, `full` radius, always has text. Variants: neutral (`muted` on `sunk`), ok (`accent` on `accent-soft`), now (`accent-ink` on `accent`), warn (`warn` on `warn-soft`). Labels: phases Complete / This phase / Behind / Upcoming; modules Complete / Current / In progress / Not started; certifications Passed or their priority (First, Second, Third, Optional, When eligible, Parked), and v0.15 In progress in place of the priority while started and not passed (12.6); projects Complete / In progress / Not started.
- v0.5: new variant **danger** (`danger` on `danger-soft`). Account labels on admin pages: Active (ok), Waitlisted (warn), Suspended (danger); roles: Owner (now), Admin (neutral). A person can show one status chip and one role chip, in that order.
- v0.7: new variant **tag**, for an attribute of an item that is not its status. Outlined, not filled: `bg-transparent text-ink ring-1 ring-inset ring-line-strong` (an inset ring, so the chip keeps the same size as the filled ones; in forced-colours mode the ring disappears but the text stays, which is enough). Used for "Badge" on Courses & badges. **Rule: filled chips (ok, now, warn, danger, neutral) are statuses; outlined chips are tags.** `ok` (teal on pale teal) means Complete or Passed and `now` (solid teal) means Current or This phase, so neither may label anything else: a "Badge" in the `ok` style made a course that isn't done look done, and a solid "Top pick" looked like the current item.
- v0.7, **row chips** (chips after the meta and why lines of an ItemRow, Courses only today): `mt-1 flex flex-wrap gap-2`. Each chip is `whitespace-nowrap`; the row wraps between chips, never inside one. Labels must fit the narrowest text column, about 222 px at 320 px wide (24 characters of `label` type at about 8.2 px each, plus 16 px of padding), which is why phase chips use short names (section 5, `/courses`). Drop the `wrap` prop (`text-balance [overflow-wrap:anywhere]`) for row chips; it made "Phase 6 · AWS cloud and deployment" a two-line pill at 390 px (`courses-390-dark-filtered.png`).
- v0.19: two more `tag` labels on Courses & badges, **"Partner Academy"** and **"Claude FDE path"** (about 139 px each as a chip, estimated). Order in the row-chip line: Badge, Partner Academy, Claude FDE path, then the phase (16.4).

**Count.** `num`, `muted`, shown as "3/7"; screen readers get "3 of 7 done" (visible text `aria-hidden`, plus a visually hidden span).

**Card.** `surface`, 1 px `line` border, `lg` radius. Head: padding 14 px by 16 px, wrapping row of [title block: `h2` + sub line] [chip and count group]. The chip and the count sit in one group (`flex items-center gap-3 whitespace-nowrap`) that never splits: beside the title block it aligns with the title's first line (`self-start`), not the middle of a long sub line; when there is no room, the whole group wraps under the sub line, left-aligned. Optional description (`small`, `muted`, padding 0 16 px 12 px). Body: an item list. Empty: not possible (content files always have items); when filtered, the whole card is hidden.

**CollapsibleCard** (Scaler modules). A disclosure made of a heading and a button, not `<details>`/`<summary>`: some screen readers (reported for VoiceOver with Safari) treat a summary like a button and flatten a heading inside it, which would hide the module headings from heading navigation. Never put a heading inside a `<summary>`.

```
<section aria-labelledby="{titleId}" class="card">
  <div class="card-head relative min-h-14">           same layout as the Card head
    <span aria-hidden="true">›</span>                 caret, muted; turns 90° when open
    <div>                                             title block
      <h2 class="type-title">
        <button type="button" aria-expanded="{open}" aria-controls="{bodyId}"
                class="text-left after:absolute after:inset-0 after:content-['']">
          <span id="{titleId}">Module 3 · {title}</span>
        </button>
      </h2>
      <p>{sub line}</p>
    </div>
    [chip and count group]
  </div>
  <div id="{bodyId}" hidden={!open}>item rows</div>
</section>
```
- The button's stretched `::after` covers the whole head, so the full head (at least 56 px tall) is the target. The `h2` and button must not be positioned themselves, so the `::after` sizes to the head.
- Accessible name: the title only ("Module 3 · {title}"), with the state from `aria-expanded`. The sub line, chip and count are read as text after it.
- Focus: the head draws the ring (`.card-head:has(button:focus-visible)`: 2 px `accent`, 2 px offset, `lg` radius); the button draws none of its own.
- Open state: with nothing stored, the current module is open and the rest are closed. Once anything is stored (`localStorage`, key `fde-open-modules`, an array of module numbers, same as today), the stored list wins, including an empty list (all closed). The tracker reopened the current module when the list was empty; the app keeps the owner's choice. A search or filter match inside forces it open while the search or filter is active.
- Optional: `hidden="until-found"` on the body, so the browser's find-in-page can open a closed module (on `beforematch`, open it and store the choice).
- v0.29: roadmap phase cards use this pattern too, with their own open-state inputs, a progress bar in the chip group and an `aria-describedby` (22.2).

**ItemRow** (every task, class, resource, paper, book and milestone). Rows are separated by a 1 px `line` top border. Anchor `id="item-{itemId}"` so "Up next" can link to it.

```
+---------------------------------------------------------------+
| [ ]  Embeddings and vector databases           [ Add note ]  |   desktop: note button on the right
| 44px Embeddings . Qdrant                                     |
|      > Learning resources  x/y                               |
|        [=========---------]                                  |   v0.8.1: bar under the label, as wide as it
+---------------------------------------------------------------+
```
- Grid: `[44px] [1fr] [auto]`; padding 4 px 16 px 4 px 4 px, so the box lines up with the 16 px card padding. Below `md` the grid is `[44px] [1fr]` and the note button sits under the text, left-aligned.
- Tick box: a real `<input type="checkbox">` styled with `appearance: none`: 20 px square, 2 px `line-strong` border, 5 px radius, centred in a 44 by 44 px `<label>` cell. Checked: `accent` fill and an `accent-ink` tick. Accessible name "Mark done: {title}". It must stay visible in forced-colours mode.
- Text column: optional index (`num`, `muted`: "M1·01", "1.", "Week of 30 Nov"), title (`body-strong`; a link when the item has a URL, `accent`, underline offset 2 px, opens in a new tab with a small "↗" and visually hidden "(opens in a new tab)"), meta (`small`, `muted`), "why" line (`small`, `muted`). Meta and why lines are capped at `max-w-[34em]` (v0.4; was `75ch`); the title can use the full width.
- v0.8.3, **core hint.** On a roadmap task with core resources, while the task is not done and not every core resource is ticked, one line follows the meta, why and chip lines in the text column: "Finish the core resources first (2 of 4 done)" ("resource" when the task has one core resource). `small`, `muted`, `max-w-[34em]`, 4 px above it, no icon. It follows a core resource's tick at once (the same live count as the list's "· core x/y") and goes when every core resource is ticked or the task is ticked. Screen readers hear it once, on the tick box: the line is `aria-hidden` and the box has `aria-describedby` pointing at it ("Mark done: {title}, checkbox, not checked, Finish the core resources first (2 of 4 done)"). Not a live region: a resource tick doesn't announce it. Tasks without core resources, done tasks and every other row never show it.
- v0.8.3, **soft lock** (roadmap tasks with core resources only). A nudge, not a rule.
  - When it asks: the tick box is ticked **on** (click, tap or Space), the task is not done, and it has core resources with fewer than all of them ticked. The count is live: saved ticks plus resource ticks still saving.
  - What happens: nothing is saved and the box stays unticked; a Dialog (primary, not destructive) opens. Title "Mark “{task title}” done?", body "You've done 2 of 4 core resources for this task. Mark it done anyway?", buttons "Not yet" (secondary, in Cancel's place) and "Mark done anyway" (primary). Focus starts on "Mark done anyway", as in every non-destructive Dialog.
  - "Mark done anyway": the dialog closes, focus returns to the box, and the tick saves like any other (optimistic, with "Couldn't save this tick." and Try again if it fails; Try again doesn't ask again).
  - "Not yet" or Escape: the dialog closes, nothing is saved, the box stays unticked and focus returns to it. A click on the backdrop does nothing, as in every Dialog.
  - Never asks: when unticking; for a task with no core resources or with all of them ticked; for a learning resource's own tick; on any other page. It never changes saved data, and unticking a core resource of a task that is already done never unticks the task.
  - The server accepts every tick as before; the check lives only in the browser (`lib/core-lock.ts`).
  - The box stays a real `<input type="checkbox">`. The Dialog is rendered outside the box's `<label>`, so a click inside it never reaches the box.
- v0.20, **task description.** A roadmap task with a description shows it in full after the tag line: `small`, `muted`, `max-w-[34em]`, 4 px above; the tick box is described by it (17.2, 17.5).
- v0.15, **In progress and star.** Every row's NoteButton wrapper becomes an action cell holding the NoteButton, the In progress toggle (not on done rows) and the star: in column 3 from `md`, on the note line below `md`, wrapping when the line is too narrow. Layout in 12.3; the toggle in 12.4; the star in 12.3; ticking done clears In progress (12.4).
- States: **default**; **done**: box checked, title `muted` with a line-through (links keep their underline); **focus**: ring around the 20 px box; **read-only** (M1, offline, signed out): box disabled. M1 has no note button (NoteButton arrives in M2); offline and signed out keep the note button enabled so notes can still be read (and, offline, written; see NoteEditor); **saving**: none for ticks (they change at once); **save failed**: the tick goes back to its saved value and a line appears under the title in `small` `danger`: "Couldn't save this tick." with a "Try again" inline text button (44 px rule). Pressing Try again moves focus to the tick box first, because the line disappears once the tick saves. Ticks never retry by themselves; **filtered out**: `hidden`.

**NoteButton** (built in M2). Secondary small button: 32 px visible height inside a 44 px hit area, padding 0 12 px, `md` radius, `small` 500. Labels: "Add note" (1 px `line-strong` border, `muted` text), "Edit note" when the note or link fields hold any text, saved or not (`accent-soft` background, `accent` text, no border), "Hide note" while the editor is open. `aria-expanded`, and `aria-controls` pointing at the editor while it is open. While the collapsed row shows an unsaved line (NoteEditor), `aria-describedby` points at that line. Hover: border and text `accent`. Disabled: shared rule.

**NotePreview.** Under the title when the editor is closed and the note or link fields hold text: `small`, `muted`, keeps line breaks, first 220 characters then "…"; the link on its own line, as a link only if it starts with `https://`. It shows what was typed, so an unsaved change is never hidden behind the old text (the line under it says it isn't saved). Placement: the text column, grid column 2; from `md`, columns 2 to the end (`col-start-2 md:col-end-[-1]`). Don't combine `col-start-2` with `col-span-2`: `grid-column: span 2` resets the start, and M2 shipped the preview at the card's left edge on desktop.

**NoteEditor** (built in M2). Opens under the row. A textarea (min 96 px tall, resizes vertically) and a link field (`type="url"`, `inputmode="url"`, placeholder "https://…"), both 16 px, `surface`, 1 px `line-strong` border, `md` radius, padding 10 px 12 px, labels visually hidden: "Note for {title}" and "Link for {title}". A status line under the fields (`num`, at least 44 px tall so Try again fits): "Saving…" (`muted`), then "Saved" (`muted`, clears after 2.5 s), "Not saved." in `danger` with a "Try again" inline text button, or "Not saved yet. Saves when you're back online." in `warn`. Saves 800 ms after typing stops and on blur. Opening it focuses the textarea; Escape closes it and returns focus to the NoteButton. Field errors (link not `https://`, shown on blur when not empty; or a limit the server reports): border `danger`, message under the field (section 8), `aria-invalid` and `aria-describedby`; the other field still saves.
- **Announcements.** One polite live region per note area, present from the first render (empty when there is nothing to say), used whether the editor is open or closed. It announces "Saved", "Not saved.", field problems and "Not saved yet. Saves when you're back online.". "Saving…" is shown but not announced (render it outside the live region), so each save is one word, not two. As built: the live region holds text only and is visually hidden (`role="status"`, `aria-live="polite"`); the visible lines carry the inline buttons, with their words `aria-hidden` so they are not read twice, and each button's `aria-describedby` points at its words. Leaving a field (blur, Hide note, Escape) does not resend text whose save just failed and hasn't changed; Try again, a typing pause or the connection returning does.
- **Try again** saves the note and the link again. It moves focus to the NoteButton first (the status changes to "Saving…" and the button goes away).
- **Offline.** The fields stay editable. A change made while offline, or still unsaved when the connection drops (including a save that was in flight), shows "Not saved yet. Saves when you're back online." When the connection returns, every unsaved or failed note, link and Weekly notes change on the page saves by itself, once; after that, the usual "Saved" or "Not saved." with Try again. Text typed offline is lost if the page is closed or reloaded before then (see Later).
- **Read-only** (signed out while using): fields `readonly`, not `disabled`, so the text can still be selected and copied. Look: `sunk` background, `ink` text at full contrast (no opacity), `line-strong` border, `cursor: default`. The shared 0.5 opacity is not used here: it put note text at 3.25:1 on light and made a saved note look like placeholder text.

*Closing with unsaved changes* (decided 2026-11-26, option (b)). "Hide note" and Escape always close the editor at once, after starting a save of anything changed. The editor never stays open on its own and never reopens itself: a late jump in the layout under the owner's thumb is worse than one extra line. Instead, the collapsed row keeps the problem visible:

```
| [ ]  LLM APIs, streaming and structured outputs           [ Edit note ] |
|      API integration                                                    |
|      Read the streaming guide twice. Next: try the batch endpoint.      |   preview = typed text
|      www.example.com/demo                                               |   not https: plain text
|      Not saved.  Try again                                              |   danger, 44 px line
|      Link not saved. Links must start with https://  Fix link           |   danger, 44 px line
```

| What is not saved after closing | Line under the preview | Colour | Action |
|---|---|---|---|
| The save is still running 1 s after closing (slow first load) | "Saving…" | `muted` | None. Faster saves show no line at all, so a normal close causes no flicker |
| The save failed | "Not saved." | `danger` | "Try again": saves note and link again; moves focus to the NoteButton first; the line shows "Saving…" at once, then goes when saved |
| The link breaks a rule (client check or the server) | "Link not saved." plus the rule, e.g. "Links must start with https://" | `danger` | "Fix link": opens the editor and focuses the link field, error shown |
| The note is too long (server) | "Note not saved. Notes can be up to 10,000 characters." | `danger` | "Fix note": opens the editor and focuses the note |
| Offline | "Not saved yet. Saves when you're back online." | `warn` | None; it saves when the connection returns |
| Signed out while using | "Not saved." | `danger` | None; the error banner has "Sign in" |
| Everything saved | No line | | |

- Placement: under the NotePreview, same column; `small` (the field's own line uses `num`); at most two lines: the save line, then the field line.
- When a save succeeds the line goes without a "Saved" message; the row looking normal is the confirmation.
- Focus: Escape moves focus to the NoteButton, Hide note leaves it there; the NoteButton's `aria-describedby` reads the line ("Edit note, Not saved."). The note area's live region announces a failure that arrives after closing. The page's save-failed banner still appears, and its "use Try again next to it" is now true.
- Reopening the editor shows the typed text and the same status.

**ResourceList** (inside roadmap task rows). A disclosure made of a button and a body, as built in M1 (it replaced the `<details>` of v0.2). The open state is controlled from three places (the stored list, a search or filter that matches inside, and the owner's last click under the current filter), which a native `<details>` makes awkward because its `toggle` event also fires for changes made by code. The button follows the WAI-ARIA disclosure pattern, so nothing is lost for screen readers.
- `<button type="button" aria-expanded aria-controls={bodyId}>` holding the caret (`aria-hidden`, turns 90° when open) and "Learning resources" plus the Count. Accessible name "Learning resources 3 of 10 done". `small` 600 `accent`, at least 44 px tall, `w-fit`, focus ring with `sm` radius. Not inside a heading, and none is needed.
- v0.8.1, **progress bar** (the owner's request: each subtopic's progress at a glance). A ProgressBar for the task's learning resources (`r{phase}-{task}-{n}`, done of total), under the label, inside the button:
  - Layout: the button is a two-column grid (`grid-cols-[auto_auto] content-center items-center gap-x-2 gap-y-1`): the caret, then the label and Count; the bar sits in row 2, column 2 (`col-start-2`), so it starts under "Learning" and is as wide as the label. The button stays `w-fit` and at least 44 px tall (the label, 4 px, the 6 px bar: about 29 px, centred). So the bar is always inside the text column, never pushes the NoteButton (the list is its own grid row) and can't cause sideways scrolling. Measured 2026-12-04: the button is 172 by 44 px and the bar 156 px at every width ("4/11"); at 320 px the bar ends at x = 205 and the text column at x = 287. The bar's width follows the label, so "5/5" gives a bar about 8 px shorter than "4/11"; accepted.
  - Visible with the list closed and open; clicking it opens or closes the list like the rest of the button; the focus ring goes round label and bar.
  - Fill: done / total, not rounded, so it is full only when every resource is done. Zero is not special: an empty track, as on StatTile.
  - Optimistic: the count and the bar follow a resource's tick at once and go back with the box if the save fails ("Couldn't save this tick."). After a reload they come from the saved progress.
  - Separate from the task's tick, as the page description says: ticking resources never ticks the task, and ticking the task never changes the bar.
  - Accessibility: `aria-hidden`, so the count is announced once, in the button's name ("Learning resources 4 of 11 done"). The fill reaches 3:1 against its track and the card in both schemes (section 2.2, resource-list bar pairs). Its width transition is `motion-safe` only (ProgressBar).
- v0.8.2, **core count.** When at least one of the task's resources is core, the label reads "Learning resources 4/11 · core 3/4": " · core " in the label's style (`small` 600 `accent`, shown only, `aria-hidden`), then a Count. "· core 3/4" is one `whitespace-nowrap` unit after a normal space, so when a column is too narrow it moves whole to a second line (measured 2026-12-04: the l1-2 button, "2/13 · core 1/4", is 237 by 44 px and fits on one line at 320 px). Accessible name "Learning resources 4 of 11 done, 3 of 4 core done": the comma is part of the first Count's hidden words, because a separate visually hidden span is read as " , ". The count follows a resource's tick at once, with the bar, and goes back with the box if the save fails. The bar keeps counting every resource. No core resources: no second count, and the name is unchanged.
- v0.8.2, **Core chip.** Each core resource row shows the `tag` StatusChip "Core" in the row-chip line (`mt-1 flex flex-wrap gap-2`, `whitespace-nowrap`), after the meta and why lines, as on Courses. Resources that aren't core show no chip; nothing marks "not core". The chip is searchable.
- Body: `<div id={bodyId} hidden={!open}>`: "**Start here:** {text}" (`small`, `muted`, label in `ink`), then a list box (`sunk`, 1 px `line` border, `md` radius) of ItemRows (index "1.", linked title, meta "by · type · length · level", why line).
- Remembered per device (`fde-open-res`). Opens when a search or filter matches inside.
- v0.26: a Lab task's **Labs group** (20.2) is a second disclosure built the same way, with no bar, remembered under its own key (`fde-open-labs`).
- Optional, as for CollapsibleCard: `hidden="until-found"` on the body, so the browser's find-in-page can reach a closed list (`<details>` gave this in Chrome).

**Toolbar.** One row, gap 8 px: SearchField takes the remaining width (minimum 180 px); StatusFilter takes its natural width (`flex: none; width: auto`, about 128 px with the longest option). At 390 px (358 px of content) that leaves about 170 px for placeholder text, so every placeholder must fit in 150 px at 16 px Inter: one or two words, about 16 characters (section 8). At 320 px the row wraps and the search takes the full width.
- SearchField: `type="search"`, 44 px tall, 16 px text, magnifier icon (decorative), label "Search this page" (visually hidden), placeholder per page (section 8). Matches titles, meta, why lines, resource titles, note text and links. The placeholder is only a hint; the search still covers all of these.
- StatusFilter: native `<select>`, 44 px, label "Show" (visually hidden): All items, Not done, Done, With notes. v0.15: All items, Not done, In progress, Done, With notes, Starred (12.7).
- v0.7, **page filter** (optional third select; Courses & badges and, from v0.22, the Roadmap (18.5)). A native `<select>` like StatusFilter, 44 px, with a visually hidden label that says what it narrows by, different from "Show" so the two selects can be told apart. First option shows everything. Placement, accepted with one change from the build:
  - From `md`: in the one row, at its natural width (`md:flex-none md:basis-auto`, select `md:w-auto`). With short phase names it is about 210 px wide instead of the build's 330 px, and the row fits in 712 px (1024) and 960 px (1280) with the search taking the rest.
  - Below `md`: on its own full-width row under search and status (wrapper `basis-full`, select `w-full`). At its natural width it left a ragged gap on the right (`courses-390-light-top.png`). At 320 px the toolbar is three rows: search, status at its natural width, then the page filter at full width.
  - Stored in the URL like the others (as built), and included in "Clear search and filter".
  - v0.19: one option may also change how the page is laid out: on Courses & badges, "Claude FDE path, in order" (`?tag=claude-fde`) shows the path view instead of the provider cards (16.3). Its label is the longest option (25 characters), so the select is about 240 px wide from `md`; the 1024 px row still leaves the search more than its 180 px minimum.
- Both stored in the URL (`?q=` and `?status=`, replace, don't push) so reload and Back keep them. A visually hidden live region says "{n} items shown" 400 ms after the last change.
- "Clear search and filter" (in EmptyState) empties both, then moves focus to the search field: the button disappears with the empty state, and focus must not fall back to the page body.
- v0.29, **Roadmap only:** the Toolbar is sticky (CSS only) and ends with a "Collapse all" / "Expand all" button; below `md` the page filter shares a row with that button instead of taking a full row (22.4, 22.5).

**EmptyState.** Centred `small` `muted` text on `surface` with a 1 px dashed `line` border, `lg` radius, padding 28 px, plus an optional secondary button. Which message shows (section 8): "With notes" and no notes → the no-notes message; "Done", search empty and nothing on the page done → "Nothing marked done yet." (no button); anything else → "Nothing matches this search or filter." with "Clear search and filter". v0.15: "In progress" and nothing on the page in progress → "Nothing in progress on this page. Use In progress on an item you've started."; "Starred" and nothing starred → "Nothing starred yet. Use the star on any item." (no button; 12.7).

**Skeleton.** `sunk` blocks with `sm` radius in the shape of the content. It covers only what waits for data: the toolbar block and the cards (Home: six tiles and the panel; v0.7: seven tiles, below).
- v0.7, **Home skeleton.** The tile count depends on the person's sections, which load with the tiles, so the skeleton can't know it. It draws **7 tiles in the 7-tile layout** (the owner's Home, the screen opened most often, and on the slow first load after the database sleeps). For a new user with 5 tiles the panel then moves up by one tile row on phone; that is accepted. Build the skeleton's grid from the same helper as StatTiles (export the class and span function from `home.tsx`, for example `tileGridClass(count)` and `tileSpanClass(count, i)`), so the two can't drift apart again (the build drew 6 tiles in the old 3-column grid). The page header is static, so it renders at once, with Facts showing "–" until the client has computed them. Pulses (opacity 1 to 0.6, 1.2 s) only with `motion-safe`. The wrapper has `aria-busy="true"` and a visually hidden "Loading".

**Button.** 44 px tall, `md` radius, padding 0 16 px, `body-strong`. Primary: `accent` / `accent-ink`, hover `accent-hover`. Secondary: `surface`, 1 px `line-strong` border, `ink`, hover `hover`. Ghost: no border, `muted` text, hover `hover` background and `ink` text. Size `lg` (v0.4, the sign-in button only): 48 px tall, icon 20 px, gap 10 px. Loading: label changes (for example "Opening GitHub…"), `aria-busy`, disabled, but at **full opacity** with `cursor: progress` (v0.4: at 0.5 it looked broken, not busy; override the disabled look when `aria-busy` is set). Under `motion-safe` an 18 px ring spinner (2 px `currentColor` border, one side transparent) replaces the button's icon; with reduced motion the icon stays and the label alone says it is busy. Disabled: shared rule.
- v0.5 variants. **Danger:** `danger` background, `danger-ink` text, hover `danger-hover`; only as the confirm button of a destructive Dialog. **Danger-secondary:** `surface`, 1 px `danger` border, `danger` text, hover `danger-soft` background; it opens a destructive Dialog ("Delete my account", "Leave the waitlist", "Suspend", "Remove", "Remove as admin"). **Size `sm`:** 36 px visible height inside a 44 px hit area (as NoteButton), padding 0 12 px, `small` 500; for row actions in admin tables and cards. Loading and disabled as above, for every variant.

**BrandLockup** (v0.4). The logo mark (inline mono SVG, section 9, `aria-hidden`) beside the wordmark "FDE Journey" (`wordmark`). `flex items-center`, mark 28 px with gap 10 px (`/login` below 1024 px, not found), 32 px with gap 10 px (brand panel), 24 px with gap 10 px (sidebar, wordmark 18 px). Mark colour `accent` (`brand-accent` on the panel); wordmark `ink` (`brand-ink`). The wordmark is text, a `<p>`, never the page `h1`. Not a link on `/login` (it would go to a page that sends you back); in the sidebar it is not a link either, since Home is the first nav item.

**Avatar** (v0.4). A circle, 32 px, `full` radius, `accent-soft` background, a 1 px inset `line` ring (`box-shadow: inset 0 0 0 1px var(--line)`, so light photos keep an edge), `overflow: hidden`. Always `aria-hidden` with `alt=""`: wherever it appears, the name is next to it as text.
- **Initials, always rendered underneath:** first letter of the first and last words of the name, uppercased (`toLocaleUpperCase`); one word gives one letter. Split by grapheme (`Intl.Segmenter` or `Array.from`) so accented letters and non-Latin names work. If the name has no letter or number, show a 18 px line "user" icon instead. Type: Inter 600, 13 px, `accent` on `accent-soft` (4.61 light, 6.42 dark).
  - As built and approved (2026-11-26, `lib/account.ts`): in each word, the first letter or digit counts, so leading punctuation is skipped ("(Sam) Example" gives "SE", "@sam" gives "S"). Words with no letter or digit (an emoji, a dash) are dropped before picking the first and last, so "Sam Example" followed by an emoji still gives "SE". A missing or blank name shows the text "GitHub user" and the user icon, not "GU": made-up initials would look like someone's real ones. Known and accepted: "Sam (she/her)" gives "SS".
- **Photo, on top:** a plain `<img>` (decision below), `position: absolute; inset: 0; object-fit: cover`, `width` and `height` 32, `alt=""`, `decoding="async"`, `referrerPolicy="no-referrer"`. While it loads, the initials show, so there is no blank circle and no layout shift. On `error`, remove the `<img>` (client state); the initials stay.
- **Which URL:** the `user.image` column, used only if it parses as a URL with protocol `https:` and host `avatars.githubusercontent.com`; anything else (null, another host) shows initials. Set the size with `url.searchParams.set("s", "64")` (64 = 32 px at 2x), which keeps GitHub's existing `v=4` parameter. Build the URL on the server, where the session is read.
- **`<img>`, not `next/image` (recommended).** GitHub's avatar service already resizes (`s=64`) and caches the image, so `next/image` would add nothing but cost: it would fetch the photo through the app's own server, use the host's image-optimisation allowance, and keep a copy of a personal photo in the server's image cache. No `next.config.ts` change is needed. ESLint's `@next/next/no-img-element` rule will warn: disable it on that one line with the reason ("tiny external avatar, already sized by GitHub"). If `next/image` is ever wanted, it needs `images.remotePatterns` for hostname `avatars.githubusercontent.com`, pathname `/u/**`.
- States: loading (initials), loaded (photo), failed or missing (initials), no letters (icon).
- Tests and screenshots: made-up names ("Sam Example") and initials, or an abstract generated image served by the test itself; never a real photo or a real GitHub URL.

**AccountMenu** (v0.4). Who is signed in, and Sign out. It reads the session, so it streams in: wrap it in `Suspense` with a skeleton of the same size (a 32 px `sunk` circle plus a 96 by 12 px `sunk` bar in a 52 px row), so nothing jumps when it arrives.

*Desktop (sidebar foot).* A disclosure button and a panel, not an ARIA `menu`: with one action, the menu role's arrow-key model adds nothing, and a disclosure is announced plainly.
```
                        +----------------------------+
                        | Signed in with GitHub as   |   small, muted
                        | Sam Example                |   small 500, ink, wraps
                        |----------------------------|
                        | [->] Sign out              |   44 px row
                        +----------------------------+
 Readiness review · 81 days left
 --------------------------------
 (SE) Sam Example              ^                        52 px account button
```
- Button: full width of the sidebar's inner column, at least 52 px tall, `md` radius, padding 0 10 px, gap 10 px: Avatar, the name (`body-strong`, one line, `truncate`), and a 16 px chevron-up icon (`muted`, decorative; it points down while open). `type="button"`, `aria-expanded`, `aria-controls` = the panel id, and `aria-label="Account: {name}"` (it contains the visible name, so speech input works). Hover and open: `hover` background. Focus: shared ring.
- Truncation needs room to shrink: the foot's grid column must be `minmax(0, 1fr)` and the name `min-w-0 flex-1`. Without it the button grows past the 248 px sidebar (seen in the mockup). The full name shows in the panel and in the accessible name.
- Panel: opens above the button with an 8 px gap, as wide as the button, `surface`, 1 px `line` border, `lg` radius, `shadow-overlay`, padding 6 px, `z-30`. Content: "Signed in with GitHub as" (`small`, `muted`) with the name under it (`small` 500, `ink`, `overflow-wrap: anywhere`), padding 6 px 10 px 8 px, a 1 px `line` divider, then a "Sign out" row: a submit button for the existing sign-out action, 44 px tall, `md` radius, padding 0 10 px, 20 px log-out icon (`muted`) and `body-strong` label, hover `hover`.
- Behaviour: opening moves focus to Sign out. Escape closes and returns focus to the account button. A click outside, or Tab moving focus out of the panel, closes it (as the More sheet does). While signing out: the row reads "Signing out…", `aria-busy`, disabled, full opacity.
- States: default, hover, focus, open, signing out, loading (skeleton). Signed out never shows: those pages redirect to `/login`.
- v0.5: unchanged. Settings and Admin live in the sidebar and the More sheet (section 3.5), not here.

*Phone (More sheet).* Chosen over a header avatar: the More sheet already holds Sign out, and a header avatar would add chrome to every page and need a second menu. The account row sits under the divider, after Career:
```
 (avatar) Sam Example                      [ -> Sign out ]
          Signed in with GitHub
```
- Row at least 60 px tall, padding 8 px 4 px 8 px 12 px, gap 12 px: Avatar (32 px), a text column (name in `body-strong`, up to two lines then an ellipsis with `line-clamp-2`, because a phone has no hover to reveal more; "Signed in with GitHub" in `small` `muted`), then a secondary Button "Sign out" (44 px, 18 px log-out icon, natural width).
- The row itself is not interactive; only the button is. Focus order: Certifications, Projects, Career, Sign out. The sheet's existing rules (focus to the first row on open, Escape, scrim) are unchanged. Signing out: the button reads "Signing out…" (Button loading).

**GroupLabel.** `label`, `muted`, 8 px top margin ("Core modules", "Elective modules"). Hidden when nothing under it matches the filter.

**NowPanel** (Home). A card with two parts. Left: kicker "Roadmap · {phase dates}" (`label`, `muted`), `h2` "Phase {n} · {title}" plus StatusChip, "x/y tasks done" (`num`), ProgressBar; then kicker "Scaler · Module {n}", "{title}: {subtitle}", "x/y classes · next: {class}". Right: kicker "Up next this phase" and the first three tasks not yet done, each a link to `/roadmap#item-{id}` with an `accent` "→". Empty: "All tasks in this phase are done."

**JournalEditor** (Weekly notes on Career). Card head "Weekly notes" with its sub line; one textarea (min 160 px) labelled by the card heading; status line, announcements, offline and read-only behaviour as in NoteEditor (the status line is in the DOM from page load). It never closes, so there is no collapsed state. Try again moves focus to the textarea first.

**SignInCard** (`/login`). See section 5.

**JourneyPreview** (v0.4, `/login` brand panel from 1024 px). A decorative "example path" card: `<figure aria-hidden="true">`, `brand-card` background, 1 px `brand-line` border, `xl` radius, padding 18 px 20 px 16 px, max width 30 rem. Head: "Example path" (Display 600, 15 px, `brand-ink`) and the "Example" chip (StatusChip shape, `brand-accent` on `#143a32`). Then the SVG below, at 100% width. Then the caption "Illustration only. Your own progress shows after you sign in." (`small`, `brand-muted`), so nobody takes the numbers for real progress. The stages and percentages are fixed, made-up and generic; never fill them from the database. Motion as in section 2.5; the screenshot and reduced-motion state is the fully drawn path.
```svg
<svg viewBox="0 0 480 196" font-family="Inter, system-ui, sans-serif">
  <!-- whole route, dashed -->
  <path d="M20 170C70 166 92 150 128 142S200 112 240 102 312 74 348 64 420 38 452 30"
        fill="none" stroke="var(--brand-faint)" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
  <!-- walked part: draws in (pathLength about 260) -->
  <path d="M20 170C70 166 92 150 128 142S200 112 240 102"
        fill="none" stroke="var(--brand-accent)" stroke-width="4" stroke-linecap="round"/>
  <circle cx="20" cy="170" r="7" fill="var(--brand-accent)"/>                 <!-- done -->
  <circle cx="128" cy="142" r="7" fill="var(--brand-accent)"/>                <!-- done -->
  <circle cx="240" cy="102" r="14" fill="var(--brand-accent)" opacity=".18"/> <!-- current: halo -->
  <circle cx="240" cy="102" r="7" fill="var(--brand-card)" stroke="var(--brand-accent)" stroke-width="3"/>
  <circle cx="348" cy="64" r="6" fill="var(--brand-card)" stroke="var(--brand-faint)" stroke-width="2"/> <!-- upcoming -->
  <path d="M452 16l2.9 6.6 6.6 2.9-6.6 2.9L452 35l-2.9-6.6-6.6-2.9 6.6-2.9z" fill="var(--brand-accent)"/> <!-- the logo's spark -->
  <!-- labels: 13 px Inter 500 brand-ink; percentage as a tspan dx="6", JetBrains Mono 500 12 px brand-muted -->
  Foundations 100% at (34,190) · Retrieval 100% at (142,166) · Agents 60% at (258,126) · Evals 0% at (362,88) · Ship at (440,56), text-anchor end
</svg>
```

### M4b components (v0.5)

**Switch** (Settings, section choices). A real `<input type="checkbox" role="switch">`, so Space toggles it and screen readers say "on" or "off".
- Look: `appearance: none`, track 44 by 24 px, `full` radius, inside a 44 by 44 px hit area. Off: `surface` track, 2 px `line-strong` border, 16 px `line-strong` thumb on the left. On: `accent` track (no visible border), 16 px `accent-ink` thumb on the right with a 10 px check mark in `accent`, so "on" is not colour alone. Thumb slides 150 ms (`motion-safe` only). Forced colours (Windows high contrast): draw the track with a real `border` and the thumb with a border too, never with a box-shadow alone, so both stay visible; in that mode the on state uses `Highlight` for the track.
- Row: a grid `[1fr] [auto]`, min height 64 px, padding 10 px 16 px, 1 px `line` top border between rows. Left: the `<label>` (`body-strong`) and a description (`small`, `muted`, `max-w-[34em]`), linked with `aria-describedby`. Right: the switch. The whole label is clickable.
- Saving: like a tick (section 4, ItemRow). It changes at once and saves; nothing shows while saving. **Save failed:** it goes back to its saved value and a line appears under the description in `small` `danger`: "Couldn't save this change." with a "Try again" inline text button (44 px rule; focus moves to the switch first). **Offline:** disabled, like ticks. **Locked** (Roadmap): no switch at all; the right column shows "Always on" (`small`, `muted`), so nothing looks broken or disabled.
- v0.6, **locked by code** (Scaler course before the access code is entered): the same idea as Always on. No switch, and not a disabled one: at 0.5 opacity it looked broken, and a disabled control can't say why it's disabled. The right column shows a 16 px lock icon (decorative) and "Locked" (`small`, `muted`), `min-h-11`, aligned like "Always on". Under the description, a second `small` `muted` line: "Enter your access code below to unlock it." Once the code is accepted the row gets its switch, already on, and focus moves to it (as built).
- States: off, on, hover (track border `ink` when off, `accent-hover` when on), focus (shared ring around the track), disabled (offline: shared rule), failed, locked (Always on), locked by code.

**Dialog** (every confirmation in M4b). A native `<dialog>` opened with `showModal()`, so the page behind is inert and Escape works.
```
 +------------------------------------------+
 | Suspend Sam Example?               (h2)  |   title, Display 600 18 px
 |                                          |
 | They're signed out at once and can't     |   body, `body`, ink
 | sign in until someone reactivates them.  |
 | Their progress and notes are kept.       |
 |                                          |
 | [error line, only after a failure]       |   small, danger, role="alert"
 |                       [Cancel] [Suspend] |   secondary + danger
 +------------------------------------------+
```
- Box: width `min(440px, 100% - 32px)`, `surface`, 1 px `line` border, `lg` radius, `shadow-overlay`, padding 24 px (20 px below `md`), grid with 16 px gaps, `max-height: calc(100dvh - 32px)` with its own scroll. Backdrop: `::backdrop { background: var(--scrim) }`. v0.6: `--scrim` is `rgb(0 0 0 / 0.3)` in light and should be `rgb(0 0 0 / 0.6)` in dark; at 0.3 the dark page behind a Dialog barely dims (`m4b-review/settings-revoke-dialog-1280-dark.png`), so the box relies on its 1 px border alone.
- Position: centred. **Typed-confirm dialogs below `md` sit at the top** (`margin-top: max(16px, env(safe-area-inset-top))`), so the on-screen keyboard never covers the field or the buttons.
- Labels: `aria-labelledby` the `h2`, `aria-describedby` the body. The title is a question that names the person or thing ("Suspend Sam Example?"), and the confirm button repeats the verb ("Suspend"), never "OK" or "Yes".
- v0.8.3: the cancel button may carry another label when the question is "now or later" rather than "do or undo": "Not yet" in the soft lock on task ticks (ItemRow). It behaves exactly as Cancel. A dialog may also name where focus returns (`returnFocusTo`), for openers that don't hold focus after a click (a tick box in Safari).
- Buttons: DOM order Cancel, then the confirm button. From `md`: one row, right-aligned, gap 8 px. Below `md`: stacked, full width, in DOM order. Confirm is `danger` for destructive actions (delete, leave, suspend, remove, take away permissions) and primary otherwise (raise the cap, let people in, give permissions).
- Focus: on open, to the field if there is one; otherwise to **Cancel** in destructive dialogs (so a stray Enter does nothing harmful) and to the confirm button in others. Tab stays inside the dialog (native modal behaviour; check in Safari and Firefox, and add a focus loop if either lets Tab reach the page). Escape or Cancel closes and returns focus to the button that opened it. If that button is gone after success (a removed row), focus goes to the next row's first control, or, if there is none, to the card's `h2` (`tabindex="-1"`). A click on the backdrop does nothing (no accidental cancels or confirms).
- **Pending:** the confirm button shows its loading label ("Suspending…"), Cancel is disabled and Escape is ignored until the answer arrives.
- **Error:** the dialog stays open; a line above the buttons in `small` `danger` (`role="alert"`) says what happened (section 8); both buttons work again; focus stays on the confirm button.
- **Success:** the dialog closes, the page updates, and an info banner (`role="status"`) states the result, for example "Sam Example is suspended."
- **Typed confirm** (Delete my account only). Under the body: a label "To confirm, type your GitHub username: **sam-example**" (the username in `num` type, `ink`), then a 16 px text field (`autocomplete="off"`, `autocapitalize="none"`, `spellcheck="false"`). The confirm button stays enabled (a disabled button can't explain itself); pressing it with a mismatch shows the field error "That doesn't match your username. Type sam-example." (`aria-invalid`, `aria-describedby`) and keeps focus in the field. Wherever a username appears in running text (label, error, audit sentences), wrap it in `white-space: nowrap`: in the mockup at 390 px the error broke "sam-example" at its hyphen. Compare trimmed and case-insensitive (GitHub usernames are case-insensitive). Enter in the field presses the confirm button.

**DataTable** (admin pages, 1280 px and wider) and **CardList** (below 1280 px). Render both from the same rows and show one with CSS (`hidden xl:block` / `xl:hidden`), so only one is in the accessibility tree; ids come from `useId`, and tests use role locators.
- Table: inside a Card, full width, `border-collapse: collapse`. `<caption class="sr-only">` that states what is shown, for example "People, newest sign-up first. 3 of 42 shown." Header cells `<th scope="col">` in `label` type, `muted`, left-aligned (numbers right-aligned), padding 10 px 12 px, 1 px `line` bottom border. The person cell of each row is `<th scope="row">`. Rows at least 56 px, 1 px `line` dividers, padding 8 px 12 px, `vertical-align: middle`. Numbers and dates in `num` (tabular). No row hover and no clickable rows: actions are real buttons in the last column.
- Person cell (used in every admin list): Avatar 32 px, then the name (`body-strong`, wraps, `overflow-wrap: anywhere`) and, under it, "@{username}" (`small`, `muted`) as a link to the GitHub profile (opens a new tab, "↗", WCAG 2.5.8 spacing). Never the email.
- CardList: `<ul>` with a visually hidden label matching the caption; each `<li>` is a card (`surface`, 1 px `line`, `lg` radius, padding 14 px 16 px, 12 px gap between cards). Card head: Avatar, name as an `h3` (`body-strong`), "@{username}", and the chips (they wrap under the name when there is no room, as Card heads do). Body: a `<dl>` in two columns from 360 px (`label`/`muted` terms, `small` values), one column below. Actions last, in a wrapping row, `sm` buttons.
- More rows: 50 per page, then a secondary "Show 50 more" button under the list; after it loads, focus moves to the first new row's person link (or its `h3` in CardList).
- States: **loading** (skeleton of the toolbar and five 56 px rows, or five 120 px cards); **empty** (EmptyState with the page's message, section 8); **no matches** (EmptyState "Nobody matches this search or filter." with "Clear search and filter"); **error** (the page error card, section 6); **row pending** (the row's button shows its loading label; other rows stay usable); **row failed** (the Dialog error, or for one-tap actions a `small` `danger` line under the person with "Try again").

**AdminTabs** (top of every `/admin` page). A `<nav aria-label="Admin pages">` with a wrapping row of links, gap 8 px, 16 px under it. Each link: 44 px hit area with a 36 px visible pill, padding 0 14 px, `md` radius, `body-strong`, `ink`; hover `hover`; current `accent-soft` background, `accent` text and `aria-current="page"`. Only the tabs the user has permission for are shown. The Waitlist tab carries a Count of people waiting ("Waitlist 7", `num`, `muted`; read as "Waitlist, 7 waiting"). At 390 px the six tabs wrap to two rows; at 1280 px they fit one.

**PlaceInLine** (`/waitlist`). A `sunk` panel, `md` radius, padding 14 px 16 px: kicker "Your place in line" (`label`, `muted`), the number (`num-lg`, `ink`), and a line under it (`small`, `muted`): "11 people are ahead of you." or "You're next." The number has a visually hidden "Number" before it so it reads "Your place in line: number 12". Loading: skeleton of the same size.

## 5. Pages
Each page has its own `<title>`: "{Page} · FDE Journey" ("FDE Journey" on Home). Order is the same at 390 px and 1280 px unless stated; at 390 px everything is one column.

**`/` Home**
1. PageHeader: eyebrow "AI Engineering & FDE · 24 Nov 2026 – 30 Apr 2027"; `h1` "FDE Journey"; facts "Scaler classes: Mon · Wed · Fri, 09:00–11:30 IST", "Next class: {value}", "Readiness review: 15 Feb 2027 · N days left". At 1280 px the facts sit on one line.
2. Banners. v0.17: the first-visit banner ends with "Not sure where to start? Take the tour." (14.5); existing users see the one-time "New: a short tour of the app." banner (14.6). On a person's first visit to Home the welcome tour opens over the page once (section 14).
3. Six StatTiles, in today's order: Roadmap milestones (percent; label "x of y roadmap milestones"), Technical learning, Learning resources studied, Scaler classes (label "Scaler classes · now Module n"), Certifications passed (x/7), Portfolio projects complete (x/4 since M30). Links: the first three go to `/roadmap`, then `/scaler`, `/certs`, `/projects`. 2 by 3 at 390 px, 3 by 2 at 1280 px. v0.7: a seventh tile, **Courses done** ("0/32" from v0.19, label "Courses done · 2 badges earned", "1 badge earned" for one), between Certifications and Projects, linking to `/courses`; always shown. Grid in the tile-count rule below.
3a. v0.8: the **Insights link** line, "This week: 5 done · 3-week streak  Insights →", between the tiles and the NowPanel (section 10.7). v0.11: with a weekly goal, "This week: 5 of 8 done · 3-week streak" (10.10.5).
4. NowPanel. Stacked at 390 px, side by side at 1280 px.
4a. v0.16: the **Revision due** card, only when the learning log is on and something is due (13.11), then
4b. v0.15: the **Starred** card, only when something is starred; and in the NowPanel's Up next, " · In progress" after a started task (12.11).
5. Footer note (`small`, `muted`): "15 Feb 2027 is a portfolio and job-readiness milestone, not a deadline to pass every certification."

Next class (Mon, Wed and Fri, 09:00 to 11:30 IST): "In class now (until 11:30 IST)", "Today, 09:00 IST", or "Mon 30 Nov, 09:00 IST". Countdown: "15 Feb 2027 · N days left", "Today", or "15 Feb 2027 (passed)". Work out "today" and both values in Asia/Kolkata time (the server runs in UTC), and refresh them every minute on the client.

**`/roadmap`**
1. PageHeader: `h1` "Roadmap"; description "Nine phases from 24 Nov 2026 to 30 Apr 2027. A phase's count covers its tasks only: learning resources, labs, certifications and badges are counted on their own." (v0.28, 21.6.)
2. Banners. 3. Toolbar.
4. Nine phase Cards in order (v0.28, 21.2): `h2` "Phase {n} · {title}", sub line date range (`num`), StatusChip, Count. Rows: tasks with their tag as meta; a ResourceList under each task that has resources.
   - v0.8.2: arriving with `#item-{id}` (Home's "Up next" links) scrolls to that row once the cards are in, after a client navigation too (a small client part after the cards, `ScrollToHash`; it only acts on `/roadmap`'s own address, as hidden pages stay mounted).
   - v0.13: each open resource list ends with the link "Suggest a resource for this task" to `/suggest?task={id}` (11.14.3).
   - v0.28: each card ends with its "Certifications & badges" group when the phase has any (21.3).
   - v0.29: the Toolbar is sticky and holds "Collapse all" / "Expand all"; each phase card is a disclosure (CollapsibleCard), only the current phase open on first visit, remembered under `fde-open-phases` (section 22).
5. EmptyState when the filter hides everything.

**`/reading`**
1. PageHeader: `h1` "Reading"; description "One core paper a week, plus books. Tracked separately from roadmap progress."
2. Banners. 3. Toolbar.
4. Card "Research papers" (sub line as today, Count): rows with index "Week of {date}", linked title, meta "{authors} · Core or Optional", and the why line. Add " · This week" to the meta only while today (Asia/Kolkata) falls within the 7 days that start on that paper's week date. Outside those windows no paper is marked. The tracker kept marking the latest past week, even after the last paper week had ended.
5. Card "Books" (sub line as today, Count): linked title, meta "{by} · Core or Optional", why line.
- v0.13: the description ends "Missing a good one? Suggest a paper or book.", the last four words a link to `/suggest` (11.14.3).

**`/scaler`**
1. PageHeader: `h1` "Scaler course"; description "14 modules: 10 core and 4 electives."; facts "Classes: Mon · Wed · Fri, 09:00–11:30 IST" and "Next class: {value}".
2. Banners. 3. Toolbar.
4. GroupLabel "Core modules", CollapsibleCards for modules 1 to 10; GroupLabel "Elective modules", modules 11 to 14. Card head: `h2` button "Module {n} · {title}", sub "{subtitle} · {months} mo · {k} classes", StatusChip, Count. Rows: index "M{n}·{01}", title, no meta.

**`/certs`**
1. PageHeader: `h1` "Certifications"; description "In the order to take them. A certification counts as passed when its last step is ticked."
2. Banners. 3. Toolbar.
4. Cards in rank order (today's `CERT_ORDER`), 1 column below 1280 px, 2 columns from 1280 px (`xl`). Head: `h2` name, sub "{date} · {status}", StatusChip, Count; description; step rows without meta. v0.15: the chip reads "In progress" while the certification is started and not passed (12.6).

**`/courses`** (v0.7; `<title>` "Courses & badges · FDE Journey"; content from `COURSES.md`, ids `cr{n}`). Always shown; no Settings switch (lead's decision, 2026-11-26). Built like Reading. Order is the same at 390 px and 1280 px.
1. PageHeader: `h1` "Courses & badges"; description (section 8); facts **"Done" "3 of 32"**, **"Badges earned" "1 of 22"**, **"Stated length" "47–52 h (21 of 32 courses)"** (v0.19: 32 courses, 21 of them with a stated length; cr30 to cr32 give none and no confirmed badge, so the hours and the 22 don't change). The v0.7 build's "Courses 27" fact stays dropped: "Done" already gives the total, and three facts fit one line at 390 px instead of two. Done and Badges earned show "–" until progress loads (as built).
2. Banners.
2a. v0.19: the **Claude FDE path card** (16.2). Not affected by search or the filters.
3. Toolbar: search ("Search courses…"), the status filter, and the page filter (Toolbar, v0.7) labelled **"Filter by badge, top pick, path or phase"** (v0.19), options "All courses", "With a badge", "Top picks", **"Claude FDE path, in order"** (v0.19, 16.3), then one per phase that has a course, in phase order, with the **short phase labels** below.
4. Three Cards, one per provider, in `COURSE_GROUPS` order: `h2` title, sub line, Count (no StatusChip in the head). Rows in list order (the id order), each an ItemRow. v0.19: while the path option is on, the **path view** (16.3) shows here instead.
   - linked title (new tab, "↗");
   - meta: "{length} · {level}" when the provider gives them ("2–4 h · Intermediate", "67 lessons · 9 h"); v0.19: a course whose length isn't confirmed shows its length note instead ("Length: see the path page", 16.5); no meta line when there is neither;
   - why line, top picks only: "**Top pick for the FDE role:** {reason}." The lead-in is `font-semibold text-ink`, the reason `muted` (the "**Start here:**" pattern of ResourceList). It replaces both the build's "TOP PICK" chip and its "For the FDE role: …" line, which said the same thing twice. v0.19: cr29 (not a top pick) has the path's step 4 note as its why line (16.4);
   - row chips (StatusChip, v0.7 row rule): **Badge** (`tag` variant) when the provider awards one, v0.19 **Partner Academy** and **Claude FDE path** (`tag`, 16.4), then the **phase** (`neutral`, short label). There is no status chip in a course row; the tick, the line-through and the card Count carry done-ness;
   - NoteButton and NoteEditor, with the course note placeholder (section 8).
5. EmptyState when the filters hide everything.
6. Small print under the cards (`small`, `muted`, `max-w-[34em]`, as built): the "checked on" sentence; v0.19 the path sentence (16.5); then "Sources:" with one link per provider, ending "Claude FDE path: Claude Forward Deployed Engineer path." (a link). Link labels match the card titles (section 8).
- **Short phase labels** (chips and filter options; the same words in both so a chip can be matched to its option): "Phase 1 · Foundations", "Phase 2 · RAG", "Phase 4 · Agents", "Phase 5 · Project 2", "Phase 6 · AWS", "Phase 7 · Evaluation", "Phase 8 · Portfolio". The longest, "Phase 1 · Foundations", is about 187 px as a chip and fits the 222 px text column at 320 px. A card's search still matches the full roadmap phase name if the engineer adds it to the row's search text (recommended: keep the full name in `searchExtra`).
- 390 px: the chip row usually fits on one line ("BADGE" plus a phase chip is at most about 252 px of the 292 px column); at 320 px the phase chip moves under Badge as a whole. The NoteButton sits under the text (ItemRow rule). 1280 px: the NoteButton is on the right, chips on one line.
- States: loading (ListSkeleton: toolbar and three cards, as built; v0.19 with the path card's block first, 16.7), offline and signed out as on every section page. First visit: zeros, nothing special (the path card shows "0/11", "0/9" and "0/2" with empty bars).

**`/projects`**
1. PageHeader: `h1` "Projects"; description "Four portfolio projects. A project is complete when every step is ticked."
2. Banners. 3. Toolbar.
4. Four Cards: `h2` name, sub line subtitle, StatusChip, Count, description, step rows.

**`/career`**
1. PageHeader: `h1` "Career".
2. Banners. 3. Toolbar.
4. Card "Career milestones" (sub "Apply while learning; don't wait for every certification." until v0.28, then "Apply in two waves: a short list after AIF-C01 and SAA-C03, the full push after AIP-C01." (21.2), Count): rows with meta "{date} · {description}".
5. JournalEditor card "Weekly notes" (sub "Blockers, next actions, exam dates, weekly reflections."). It shows under the filters "All items" and "With notes" only, as today.

**`/login`** (no sidebar, bottom bar or skip link; `<title>` "Sign in · FDE Journey"). Redesigned in v0.4. A static mockup with screenshots exists for the owner's review (the lead has the paths); build only after approval.

One DOM for every size; CSS changes how the brand part looks. No text is duplicated between phone and desktop.
```
<main id="main" class="login">
  <div class="brand">                         compact header < 1024 px; dark panel >= 1024 px
    BrandLockup                               <p> wordmark, not a heading
    <div class="pitch">
      <p class="statement">                   tagline (phone) / hero headline (panel)
      <ul class="points">                     panel only
    <figure aria-hidden="true">               JourneyPreview, panel only
  <div class="side">
    <div class="card">                        SignInCard
      <h1>Sign in</h1>
      <p class="sub">                          muted
      <p id="access" class="access">          lock icon + access line (section 8)
      [message banner, only when there is one]
      <form><button aria-describedby="access">Continue with GitHub</button></form>
      <p class="fine">                         what GitHub shares
```

*Below 1024 px (320, 390, 768, phone landscape).* One column, max 400 px, centred. Page `page` background.
1. BrandLockup (mark 28 px, `wordmark` 18 px).
2. Tagline, 8 px below: "From AI engineer to Forward Deployed Engineer, one milestone at a time." (`body`, `muted`, `max-w-[34em]`).
3. SignInCard, 24 px below.
- Padding: top `max(32px, env(safe-area-inset-top))` (64 px from `md`), sides `max(16px, env(safe-area-inset-left/right))`, bottom 40 px. The card is 288 px wide at 320, and nothing scrolls sideways at any width (checked in the mockup at 320, 390, 768 and 844×390).
- Short landscape (`max-height: 500px`): hide the tagline and use 24 px top padding, so the card starts at about y = 90 on an 844×390 screen instead of y = 139, and the button is fully on screen without scrolling.
- The points and the JourneyPreview are `display: none` here (not just visually hidden: they are decoration, and the figure is `aria-hidden` anyway).

*1024 px and wider.* Equal split: `grid-template-columns: minmax(0,1fr) minmax(0,1fr)`, at least `100dvh` tall.
- **Brand panel (left):** `brand-panel` background, padding `clamp(40px, 4.5vw, 64px)`. Decoration, behind the content and `pointer-events: none`: a radial glow (`radial-gradient(60% 50% at 15% 0%, rgb(63 207 179 / .18), transparent 70%)`) and a 24 px dot grid (`rgb(232 240 237 / .09)` 1 px dots), both faded out towards the bottom with a mask (`linear-gradient(to bottom, #000 30%, transparent 95%)`). Content sits in one column, `width: 100%; max-width: 34rem; margin-inline: auto` (so at 1920 px it is centred in the 960 px panel, not stuck to its left edge), flex column with 32 px gaps:
  1. BrandLockup (mark 32 px, `wordmark` 20 px, `brand-ink`, mark `brand-accent`).
  2. Pitch (`margin-top: auto`): the statement in `hero` (`brand-ink`), then 20 px below, three points (`body`, `brand-muted`, 10 px apart, each with an 18 px check icon in `brand-accent`): "Roadmap, classes and certifications in one place", "A note and a link on every step", "Made for your phone and your laptop".
  3. JourneyPreview (`margin-bottom: auto`), so the pitch and the preview sit together in the middle of the panel, under the lockup.
  - **One left edge** (decided 2026-11-26 in the build review): the lockup, the headline, the points and the JourneyPreview all start at the column's left edge. The headline fills the column (no extra max width; it sets in three lines at 1280 and 1920 px). The JourneyPreview is capped at 30 rem and stays left-aligned, so it is narrower than the headline on wide panels. The mockup centred the pitch and preview about 20 px right of the lockup; that offset read as a mistake, and one edge is calmer.
- **Sign-in side (right):** `page` background. `position: sticky; top: 0; height: 100dvh; display: grid; place-items: center; padding: 48px 32px`, so the card stays centred in the window even if the panel is taller than the screen (for example 1024×600).
- Measured in the mockup: card top at 201 px (1024×768), 267 px (1440×900) and 357 px (1920×1080); the panel content fits in 768 px of height. Measured on the build (2026-11-26 screenshots): card top at 276 px (1280×900) and 365 px (1920×1080). The build's card is 16 px shorter than the mockup's because it renders no empty message cell (the mockup doubled the gap above the button), so it sits 8 px lower; that is correct.

*SignInCard.* `surface`, 1 px `line` border, `xl` radius, `shadow-raised` (light only), padding 24 px below 1024 px and 32 px from 1024 px, full width up to 400 px, grid with 16 px gaps.
1. `h1` "Sign in" (`title-lg`).
2. Sub line, 6 px under the heading (a −10 px top margin on the 16 px gap): "Pick up where you left off." (`body`, `muted`).
3. Access line: `small`, `muted` on `sunk`, `md` radius, padding 10 px 12 px, a 16 px lock icon (decorative) and the text from the `ACCESS_NOTE` constant (section 8). It has an `id`; the button's `aria-describedby` points at it, so screen readers hear the rule with the button.
4. Message banner (section 4, Banner), **above the button** (v0.4; it was under it), so the problem is read before the action and stays in view on a phone. Render nothing when there is no message (no empty grid cell, or the gap doubles). `?error=not_owner` gives the "not allowed" error; any other `?error=` gives "Sign-in didn't finish. Try again."; `?status=signed-out` gives the info banner "You're signed out.".
5. Primary Button, size `lg`, full width: the GitHub mark (20 px) and "Continue with GitHub". "Continue" works for signing in today and for a first sign-in once others can join. Loading: "Opening GitHub…" (Button, loading). While the part of the page that reads the address streams in, the button shows disabled at 0.5 with no message (a split second).
6. Fine print under a 1 px `line` divider (padding-top 14 px): "GitHub shares your profile and email address with FDE Journey. It can't post or change anything on GitHub." (`small`, `muted`). This matches Better Auth's default GitHub scopes, `read:user` and `user:email`, which are read-only (checked in `@better-auth/core` on 2026-11-26; `lib/auth.ts` adds no scopes). If scopes are ever added, update this line.

*Light and dark.* The brand panel is dark in both schemes; the right side and the card follow the scheme. In dark mode the card has no shadow, and the panel is told apart from the page by its glow and its slightly greener tone.

*Focus.* Tab order: the GitHub button, then nothing else (the panel has no controls). Focus ring: the shared 2 px `accent` ring (5.25:1 on light `surface`, 8.82:1 on dark). No focus is moved on load, even with an error: the error banner is `role="alert"`, and it is the first thing after the access line. v0.5: the privacy link (below) comes after the button in the Tab order.

*v0.5: `capped` mode (M4b).* The layout does not change. Three things do:
1. **Access line:** "New here? Continue with GitHub to start your own tracker. Places are limited; if they're full you'll join the waitlist." (`ACCESS_COPY.capped`, section 8). At 390 px it sets in four lines in the access box; that is fine. Nobody is turned away for not being allowed, so `capped` has no not-allowed error.
2. **Privacy link** (in every mode, once `/privacy` exists): a line under the fine print, inside the card: "Privacy: what's stored and who sees it" as a `small` link in `accent`, to `/privacy` (same tab). It is the only way to read the privacy page before signing up.
3. **New messages** in the message banner above the button: `?error=suspended` (error, with a link to the GitHub issue page; section 6, Suspended), `?status=deleted` and `?status=left-waitlist` (info). Copy in section 8.
- Where people go after "Continue with GitHub": an active account goes to `next` as today; a new account that gets a place goes to Home (first-visit state); a new account past the cap, or a waitlisted one, goes to `/waitlist`; a suspended one comes back to `/login?error=suspended`. The button and its "Opening GitHub…" state are the same in every case.
- Google sign-in comes after M4 (owner decision, 2026-11-26); see Later for where its button would go.

**Not found** (`not-found.tsx`; no sidebar or bottom bar; `<title>` "Page not found · FDE Journey")
- One centred column, max 400 px (the phone layout of `/login`, at every width; no brand panel). Top-aligned, not centred vertically (decided 2026-11-26): top padding `max(32px, env(safe-area-inset-top))`, 64 px from `md`, gap 24 px between the lockup and the card. The lockup then sits where it sits on `/login` below 1024 px, and a short card floating mid-screen on a laptop added nothing. The top-level error page (`app/error.tsx`) uses the same frame (`CenteredPage`).
- BrandLockup (mark 28 px, wordmark 18 px; v0.4, replacing the eyebrow and app name), so the owner can tell they are still in the app. The top-level error page uses the same header.
- A card with `h1` "This page doesn't exist." (`title` size) and a primary "Go to Home" button.
- **v0.6, inside the app frame.** When a signed-in page calls `notFound()` (a locked Scaler section, an `/admin` page without its permission), the sidebar or bottom bar is already on screen. Today the CenteredPage frame renders inside the content column, so at 1280 px a second lockup appears 120 px right of the sidebar's, and at 390 px the top padding doubles (about 70 px above the lockup). Instead: no lockup, no CenteredPage; the same card (max 400 px) at the top-left of the content column, where a PageHeader would start, with the usual page padding. Same copy, same `<title>` "Page not found · FDE Journey". Screens: `m4b-review/hidden-scaler-1280-light.png`, `hidden-scaler-390-light.png`.

**Home and the section pages with hidden sections (v0.5)**
- **StatTiles:** the three Roadmap tiles always show. The Scaler, Certifications and Projects tiles show only when their section is on. Grid: the v0.7 rule below (it replaces the v0.5 grids for 3 to 6 tiles).
- **Tile grid by count (v0.7).** The three Roadmap tiles and Courses always show, so Home has 4 to 7 tiles: the owner 7; new users 5 (three Roadmap tiles, Certifications, Courses); 4 with Scaler, Certifications and Projects all off; 6 with two of them on. **Rule: with an odd count, the first tile (roadmap milestones, the headline number) spans two columns, so every row fills; with an even count, no tile spans.**

| Tiles | Who | Below `md` (390 px) | From `md` | From `xl` (1280 px) | Classes (`ul`; span on the first `li`) |
|---|---|---|---|---|---|
| 7 | The owner | 2 columns: milestones across both, then 3 rows of 2 | 4 columns: milestones across two plus 2, then 4 | as `md` | `grid-cols-2 md:grid-cols-4`; first `col-span-2` |
| 6 | Two optional sections on | 2 by 3 | 3 by 2 | as `md` | `grid-cols-2 md:grid-cols-3`; no span |
| 5 | New users (default) | 2 columns: milestones across both, then 2 rows of 2 | 3 columns: milestones across two plus 1, then 3 | as `md` (4 columns would leave a hole) | `grid-cols-2 md:grid-cols-3`; first `col-span-2` |
| 4 | All optional sections off | 2 by 2 | 2 by 2 | 4 in a row | `grid-cols-2 xl:grid-cols-4`; no span |

  - Checked on the build's screenshots for 7 (`home-390-light.png`, `home-1280-dark.png`): rows fill, nothing scrolls sideways. At 768 and 1024 px, 4 columns give tiles about 170 px wide; the longer labels set in two lines, which is fine once the bars sit at the bottom (StatTile).
  - **Remove the 3-tile branch** of `TILE_GRID` and `tileSpan`: 3 tiles can't happen while Courses is always on. If a Courses switch is ever added, 3 tiles come back: then milestones across both columns below `md` (the odd rule), one row of 3 from `md` (`md:col-span-1`).
  - The fallback for an unknown count is the 6-tile row (`grid-cols-2 md:grid-cols-3`, no span).
- **NowPanel:** the Scaler part (kicker, module, classes) shows only when Scaler is on; the left column is then the roadmap part alone.
- **Facts:** "Scaler classes" and "Next class" show only when Scaler is on. The readiness review fact stays (it is the roadmap's end date; see open questions about dates for other users).
- **First-visit banner:** when any section is off, it adds a sentence with a link to Settings (section 8).
- **Hidden section opened directly** (v0.6, lead's decision; the M4b build shows not-found for every switched-off section, and the front end changes it):
  - **Switched off by the person themselves** (Reading, Certifications, Projects, Career, and Scaler once unlocked): the page opens and works as usual (ticks, notes, search). Nothing is blocked, because nothing is secret; the choice only tidies the navigation.
  - **Banner:** info variant (`ink` on `sunk`, `role="status"`), in the banner area: under the PageHeader, above the Toolbar, on both widths. Text "You've hidden {Section} from your menu." then the link "Turn it back on in Settings" (underlined, weight 600, to `/settings`). `{Section}` is the nav label: "Reading", "Scaler course", "Certifications", "Projects", "Career". Calm, not a warning: nothing is wrong, the person is only reminded why the page isn't in their menu. It follows the banner order (error, warning, info; at most two), so an offline or save-failed banner comes first. No close button: it goes when the section is switched back on.
  - Because the banner sits in the streamed part (it needs the person's settings), render it as the first thing inside the content's Suspense boundary, above the Toolbar, so the PageHeader still shows at once and nothing jumps above the header.
  - **Navigation:** no nav item is current (the page isn't in the menu), and on a phone More doesn't take the current style either. That's expected; the banner explains it.
  - **Locked Scaler** (no access code entered; never the owner): stays not-found, because the section can't be switched on without the code. It uses the in-app not-found layout above.


**`/waitlist`** (signed in with `status = waitlisted`; `<title>` "Waitlist · FDE Journey"). Every other app page, and Home, redirects a waitlisted user here; `/privacy` and sign-out still work. No sidebar, bottom bar or skip link: the CenteredPage frame of not-found (lockup on top, one column, max 400 px, top-aligned at every width), so 390 px and 1280 px show the same column.
```
 [mark] FDE Journey
 +--------------------------------------+
 | You're on the waitlist         (h1)  |   title-lg
 | +----------------------------------+ |
 | | YOUR PLACE IN LINE               | |   PlaceInLine (sunk)
 | | 12                               | |
 | | 11 people are ahead of you.      | |
 | +----------------------------------+ |
 | FDE Journey has a limited number of  |   body, ink
 | places, and they're all taken. ...   |
 | We don't send email, so check back   |   body, ink
 | here. ...                            |
 | Joined the waitlist on 30 Nov 2026.  |   small, muted
 |--------------------------------------|
 | (SE) Sam Example        [Sign out]   |   account row, as in the More sheet
 |      Signed in with GitHub           |
 |--------------------------------------|
 | [Leave the waitlist]                 |   danger-secondary, natural width
 +--------------------------------------+
   Privacy: what's stored and who sees it      small link, under the card
```
- Card: as SignInCard (`surface`, 1 px `line`, `xl` radius, `shadow-raised` in light only, padding 24 px, 32 px from `lg`), grid with 16 px gaps, dividers as 1 px `line` with 16 px of space each side.
- Order and copy (section 8): `h1`; PlaceInLine; the explanation (they get in when a place opens or the owner adds places, in the order people joined); the check-back line (no email is sent; signing in shows the latest place, and once they're in they go straight to their tracker); the joined date; the account row (Avatar, name, "Signed in with GitHub", secondary "Sign out"); "Leave the waitlist" (`danger-secondary`).
- The place is worked out when the page loads (one plus the number of waitlisted people who joined earlier). The page does not refresh itself; a reload or a later sign-in shows the new place, or goes to Home once they have a place.
- **Leave the waitlist** opens a Dialog (destructive, no typed confirm: only a place in line is lost): title "Leave the waitlist?", body "This deletes your account and your place in line. If you sign in again later, you'll join at the back.", buttons "Cancel" and "Leave the waitlist" (loading "Leaving…"). On success: signed out, `/login?status=left-waitlist`.
- States: loading (PlaceInLine skeleton; the rest is static), offline (warning banner above the card; Leave disabled; Sign out still tries), leave failed (Dialog error).

**Suspended** (no page of its own). A suspended account can't sign in, and its sessions end at once (`M4-DESIGN.md` section 2), so the person only ever sees `/login` with an error banner above the button: "This account is suspended, so it can't sign in. If you think this is a mistake, open an issue on GitHub." The banner's action is a link "Open an issue" to the public repo's new-issue page (opens a new tab, "↗"). The same banner shows after any later sign-in attempt. If a suspension lands while they are using the app, their next save fails with the existing "signed out while using" banner (section 6), and its Sign in link leads to this message.

**`/settings`** (every active user; `<title>` "Settings · FDE Journey"). The usual app frame (sidebar or bottom bar). The content column is capped at **640 px**, left-aligned in the 960 px column: switch rows across 960 px would put each label far from its switch.
1. PageHeader: `h1` "Settings"; description "Choose your sections, download your data or delete your account." (v0.10: "Choose your sections and notifications, download your data or delete your account."; v0.11: "Choose your sections, weekly goal and notifications, download your data or delete your account."; v0.12: "Choose your sections, weekly goal, time zone and notifications, download your data or delete your account.", 10.11.3)
2. Banners (offline, save failed, action results).
3. Card **Sections**: `h2` "Sections", sub line "Choose what shows in your menu and on Home. Hidden sections keep their progress, so you can turn them back on any time." Then six Switch rows in today's order: Roadmap (locked, "Always on"), Reading, Scaler course, Certifications, Projects, Career, each with its description (section 8). Changes apply to the navigation at once. v0.6: until the Scaler access code is entered, the Scaler course row is **locked by code** (Switch, section 4), not a disabled switch. v0.7, recommended (the lead decides; the build has no row): a seventh row, **Courses & badges**, between Certifications and Projects, locked like Roadmap ("Always on", no switch), with the description "Courses from OpenAI and Anthropic, by roadmap phase." The card says it chooses "what shows in your menu and on Home", and Courses is in both, so without a row people may look for a switch that isn't there. It needs no database change. v0.14: a **Jobs** switch row after Career, "Job applications: where each one stands and the next step." (11.15.2). v0.16: a **Learning log** switch row after Jobs, the last row (13.2).
3a. Card **Unlock Scaler course** (v0.6, as built, `M4-DESIGN.md` 10.2; shown only until Scaler is unlocked, never to the owner). `h2` "Unlock Scaler course" (the build says "Scaler course", the same words as the switch row just above it, so the two read as duplicates). Text (`small`, `muted`, `max-w-[34em]`, also the field's description): "The Scaler course section is for people taking the Scaler course. If you were given an access code, enter it here. You only need to do it once." A label "Access code" (`body-strong`), a 16 px text field (`autocomplete="off"`, `autocapitalize="characters"`, `spellcheck="false"`, max 64 characters) and a secondary Button "Unlock" (loading "Checking…") on one row that wraps. Enter in the field presses Unlock.
   - **Field width:** at most `20em` (about 320 px). As built it stretches to 510 px at 1280 px, which suggests a long text is wanted. The same rule applies to the code field on the admin Sign-up tab.
   - Errors under the field (`small`, `danger`, `aria-invalid`, `aria-describedby`), focus stays in the field: empty, wrong code with the tries left, too many tries, no code set yet, connection (copy in section 8). Five tries an hour; the server counts them.
   - **Success:** the card goes, the Scaler course row gets its switch (on), focus moves to that switch, and the info banner "Scaler course is unlocked and on." shows at the top. The navigation updates at once.
   - Offline: Unlock disabled (shared rule).
4. Card **Your data**: `h2` "Your data"; text "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices and activity history. It comes as a JSON file (a plain text format other apps can read)."; a secondary Button with a download icon, "Download my data" (loading "Preparing…"); then the line "Read what's stored and who can see it on the privacy page." with "privacy page" linking to `/privacy`.
   - The file downloads as `fde-journey-data-{YYYY-MM-DD}.json` (date in IST; v0.12: in the person's time zone, 10.11.3). Failure: a `small` `danger` line under the button, "Couldn't prepare your download. Try again.", with Try again (focus to the button). Offline: the button is disabled.
4a. Card **Claude export keys** (v0.6, as built; `M4-DESIGN.md` 10.4 placed it under Your data). `h2` "Claude export keys" (`tabindex="-1"`, the focus target when the last key goes).
   - Text (`small`, `muted`, `max-w-[34em]`), rewritten (section 8): what a key lets Claude read, that it can't change anything, that a key is shown once, and to revoke unused keys.
   - **Export address** (v0.6, should-fix): the build tells people to use "the export address" but never shows it. Under the text: the label "Export address" (`small`, `muted`), the full address (`https://{host}/api/export`, `num`, `ink`, `overflow-wrap: anywhere`) and a secondary `sm` "Copy" button (accessible name "Copy the export address"; "Copied" for 2 s; on failure select the text and say "Couldn't copy. The address is selected: copy it yourself."). Build the address from the request's host on the server. This is help text for the export endpoint already in the plan, not a new feature; the lead decides.
   - **Key list:** one row per key, 1 px `line` dividers, wrapping: 18 px key icon (`muted`, decorative); "Key created {date}, {time} IST" (`body-strong`) over "Last used today" / "Last used yesterday" / "Last used on 3 Dec" / "Never used" (`small`, `muted`); a `danger-secondary` `sm` "Revoke" (accessible name "Revoke the key created {date}, {time} IST"). **v0.6: add the time.** Two keys made on the same day showed as two identical rows, and the Revoke dialog couldn't say which key it meant (`m4b-review/settings-revoke-dialog-1280-dark.png`). No keys: "No keys yet." (`small`, `muted`).
   - **Create a key:** secondary Button with the key icon, "Create a key" (loading "Creating…"). At the limit the server's message shows under it in `small` `danger`: "You already have {N} keys. Revoke one first."
   - **The new key, shown once:** a `sunk` panel (`md` radius, 1 px `line`, padding 12 px) under the list: label "Your new key" (`body-strong`), the line "Copy it now and keep it somewhere safe. It won't be shown again.", a read-only field holding the key (`num`, selects all on focus, gets focus when the panel opens), a secondary "Copy" ("Copied" after) and a ghost "Done" (closes the panel, focus to Create a key). A status line (`role="status"`) says "Copied to the clipboard." or "Couldn't copy. The key is selected: copy it yourself."
   - **Revoke** opens a destructive Dialog: "Revoke this key?" / "The key created {date}, {time} IST stops working at once, so any Claude session using it can't read your data any more. This can't be undone." / "Cancel", "Revoke" (loading "Revoking…"). Result banner "Key revoked. Anything using it can't read your data any more." Focus moves to the next key's Revoke, or the card's `h2` when none is left.
   - Offline: Create, Copy and Revoke disabled; the list stays readable.
4b. Card **Help** (v0.17): `h2` "Help", "A one-minute tour of what's where in the app." and a secondary "Take the welcome tour again"; focus returns to it when the tour closes (14.7). v0.17 also gives the Sections card `id="sections"`, the target of the tour's "Show me in Settings" (14.4).
5. Card **Delete account**: `h2` "Delete account"; text "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings and sign-ins. It can't be undone, so download your data first if you want a copy."; a `danger-secondary` Button "Delete my account".
   - It opens a typed-confirm Dialog: title "Delete your account?"; body "This deletes your progress, notes, links, Weekly notes, settings and sign-ins at once. It can't be undone."; the typed field (Dialog); buttons "Cancel" and "Delete my account" (`danger`, loading "Deleting…"). On success the person is signed out and lands on `/login?status=deleted`.
   - **The owner** (super admin) sees the card with the text "The owner's account can't be deleted here." and no button (`M4-DESIGN.md` section 2: the owner can't be deleted from the app).
- **Not in M4b:** the weekly target and time zone (for M5) are left out, not shown as "coming soon"; see Later. v0.11: the weekly goal is specified in 10.10 (M5b); the time zone is still Later (M5c). v0.12: the time zone is specified in 10.11 (M5c). (v0.6: the per-user Claude export key is in M4b and has its card, 4a.)
- Card order (v0.6, as built): Sections, Unlock Scaler course (until unlocked), Your data, Claude export keys, Delete account. v0.10: **Notifications on this device** goes after Unlock Scaler course, before Your data (11.13), and the Your data and Delete account texts name notification devices (11.13, "Download my data, and the other Settings cards"). v0.11: **Weekly goal** goes after Unlock Scaler course, before Notifications on this device, so the order is Sections, Unlock Scaler course (until unlocked), Weekly goal, Notifications on this device, Your data, Claude export keys, Delete account (10.10.2). v0.12: **Time zone** goes after Weekly goal, before Notifications on this device (10.11.2). v0.17: **Help** goes after Claude export keys, before Delete account, so the order is Sections, Unlock Scaler course (until unlocked), Weekly goal, Time zone, Notifications on this device, Your data, Claude export keys, Help, Delete account (14.7). Card heads: the Sections card sets its sub line right under the `h2`, the other cards leave 12 px between the `h2` and their first paragraph; both are fine, since Sections' sub line is a sub line and the others' text is body.
- 390 px: cards full width, switch rows as specified (the description wraps under the label, the switch stays top-right, aligned with the label's first line). 1280 px: the 640 px column beside the sidebar.

**`/privacy`** (public, no sign-in; `<title>` "Privacy · FDE Journey"). Same page for everyone, with no sidebar or bottom bar, because signed-out visitors and waitlisted users read it too.
- Frame: like CenteredPage, but the column is 640 px wide (text capped at `34em`), top-aligned, same paddings. BrandLockup on top, then the content straight on the page (no card: it is a document), then a "Back to FDE Journey" link (to `/`, which sends signed-out visitors to `/login`).
- Type: `h1` "Privacy" (`display`), "Last updated {date}." (`small`, `muted`), `h2` per section (`title`), `body` paragraphs and lists (disc bullets, 4 px between items), 24 px between sections. Links in `accent`, underlined.
- Content, in this order (exact copy in section 8): In short; What's stored; Where it's stored; Notifications on your devices (v0.10, 11.13); Who can see it; What isn't done with it; Download or delete your data; Questions. The "Questions" section ends with a link "Open an issue on GitHub" (new tab, "↗") and the warning that issues are public.
- **"Last updated" (v0.6).** The date the wording last changed, not the build date: change `LAST_UPDATED` in the same commit as any change to the page's text, and set it to the launch date when the reviewed text goes live. Format "Last updated 30 Nov 2026." (the app's date style).
- **Numbers on the page (v0.6).** State only numbers someone has checked, and keep each tied to its source: the 6-hour restore history is Neon's `history_retention_seconds` (21,600) on the production project, read by the lead on 2026-11-26. If that setting changes, the page changes with it. Vercel's log retention has no published number for Hobby, so the page gives none.
- 390 px and 1280 px: the same single column; at 1280 it is centred on the page.

**`/admin`** (admins only). The usual app frame; Admin is current in the navigation. Pages, one per tab, each with its own permission (checked on the server for every request and action):

| Tab | Route | Permission | `<title>` |
|---|---|---|---|
| Overview | `/admin` | `metrics.view` | "Overview · Admin · FDE Journey" |
| Users | `/admin/users` | `users.view` (actions need `users.manage`) | "Users · Admin · FDE Journey" |
| Waitlist | `/admin/waitlist` | `waitlist.manage` | "Waitlist · Admin · FDE Journey" |
| Sign-up | `/admin/sign-up` | `settings.manage` | "Sign-up · Admin · FDE Journey" |
| Admins | `/admin/admins` | `admins.manage` | "Admins · Admin · FDE Journey" |
| Content (v0.9, section 11) | `/admin/content`, `/admin/content/new`, `/admin/content/{id}`; v0.13: `/admin/content/suggestions` (11.14.4) | `content.manage` | "Content · Admin · FDE Journey" (add and edit pages: section 11.2; Suggestions: "Suggestions · Admin · FDE Journey") |
| Audit log | `/admin/audit` | `audit.view` | "Audit log · Admin · FDE Journey" |

The tab for the user cap is called "Sign-up", not "Settings", so it is never confused with the person's own `/settings`.

Every admin page, top to bottom: AdminTabs; PageHeader with eyebrow "Admin", `h1` the tab name, and the description "Counts and dates only. Notes, links, Weekly notes and email addresses are never shown here."; banners; the tab's content. A user without the page's permission gets the not-found page (a plain "forbidden" would confirm the page exists). `/admin` without `metrics.view` redirects to the first allowed tab.

*Overview* (`metrics.view`)
1. Tiles (StatTile, plain variant): **Places taken** "42/100" with a ProgressBar and the label "places taken · 58 free" (the owner isn't counted); **Waitlist** "7", "people waiting" (a link to the Waitlist tab when allowed); **Active, 7 days** "18", "used the app in the last 7 days"; **Active, 30 days** "35", "used the app in the last 30 days"; **Completed this week** "214", "items marked done since Monday, all users". Grid: below `md` 2 columns with Places taken spanning both; from `md` 3 columns with Places taken spanning two.
2. Card **Sign-ups per week**, sub line "Last 8 weeks. Weeks start on Monday (IST). Includes people who joined the waitlist." A small table (no CardList needed; it fits 358 px): columns "Week of" (`num`, "Mon 23 Nov") and "Sign-ups" (`num`, right-aligned), rows 44 px tall (it is read-only, so the 56 px DataTable rows would only add length), plus a third cell with a decorative bar (`accent` on a `sunk` track, 6 px tall, width relative to the busiest week, `aria-hidden`). Column widths: "Week of" 140 px, "Sign-ups" 96 px, the bar the rest (in the mockup, letting the columns share the width put the number about 430 px from its week at 1280). Newest week first. Caption (visually hidden) "Sign-ups per week, last 8 weeks, newest first".
- 390 px: tiles 2 columns, then the table card. 1280 px: tiles 3 columns (Places taken across two), then the card at full width.
- Empty (nobody else has signed up): the numbers are zeros, and the card shows "No sign-ups yet." instead of the table.

*Users* (`users.view`)
1. Toolbar: SearchField (placeholder "Search people…"; matches name and username) and a "Show" select: All people, Active, Waitlisted, Suspended, Admins. Both in the URL (`?q=`, `?status=`), as on other pages, with the "{n} people shown" live region.
2. DataTable or CardList, newest sign-up first. Columns: **Person** (person cell); **Status** (status chip, plus Owner or Admin chip); **Signed up** ("30 Nov 2026"); **Last active** ("Today", "Yesterday", "3 Dec", or "Never"); **Done** (total in `num`, and under it a `small` `muted` line by section, listing only sections with at least one: "Roadmap 12 · Resources 30 · Reading 3"; nothing done: "0" and "Nothing yet"); **Actions** (`users.manage` only). Column widths at 1280 (960 px card, `table-layout: fixed`): Person the rest (about 270 px), Status 130, Signed up 112, Last active 120 (narrower wraps its header), Done 210, Actions 116. Checked in the mockup: with Person at 220 px a long made-up name wrapped to three lines.
3. Actions: active user: `danger-secondary` `sm` "Suspend"; suspended user: secondary `sm` "Reactivate"; waitlisted user: none here (Waitlist tab). No actions on the owner's row or on your own row.
   - **Suspend** opens a destructive Dialog: "Suspend {name}?" / "They're signed out at once and can't sign in until someone reactivates them. Their progress and notes are kept." / "Cancel", "Suspend" (loading "Suspending…"). Result banner "{name} is suspended."
   - **Reactivate** is one tap (it restores access; nothing is lost). Loading "Reactivating…". Result banner "{name} can sign in again." v0.6, as built (`M4-DESIGN.md` 10.4: reactivating never goes over the cap): when every place is taken, the person goes to the back of the waitlist instead, and the banner says "{name} is reactivated. All places are taken, so they joined the waitlist." Their status chip becomes Waitlisted, so under a "Suspended" filter the row leaves the list; focus then goes to the next row's action, or to the search field when the list is empty.
   - Focus after either: to the row's new button (Reactivate replaces Suspend in the same place, and the other way round).
4. "Show 50 more" when there are more.
- Empty: impossible (the owner is always there). No matches: EmptyState as in DataTable.

*Waitlist* (`waitlist.manage`)
1. Card **Let people in**: line "{free} places free · {waiting} waiting" (`num`); a number field "How many" (16 px, 96 px wide, `inputmode="numeric"`, min 1, max the smaller of free places and people waiting, default the smaller of 5 and that max) and a primary Button "Let them in". It opens a Dialog (primary confirm): "Let in the next 5 people?" / "They get a place in the order they joined. They'll see it the next time they sign in." / "Cancel", "Let them in" (loading "Letting in…"). Result banner "5 people were let in." (the server's count; it can be lower if the queue changed).
   - **No free places:** the line reads "All 100 places are taken." with "Raise the cap in Sign-up to let more people in." ("Sign-up" links to the tab when allowed; otherwise "Ask an admin who can change the cap."). The field and button are disabled.
   - Field error (not a whole number, or out of range): "Enter a number from 1 to {max}."
2. The queue, in order (DataTable or CardList), under the `h2` "The queue" (v0.6, as built and approved: plain, and short enough for a heading; `tabindex="-1"`, the focus target when the list empties). It sits on the page, not in a card, so the CardList cards aren't nested in another card. In CardList the place is the number at the top right of each card; v0.6 nit: show it as "Place 1" (`num`, `muted`), so a lone "1" isn't mistaken for a count. Columns: **Place** (`num`, "1"), **Person**, **Joined** ("30 Nov 2026, 14:05 IST"), **Actions**: secondary `sm` "Let in" (one tap, loading "Letting in…", disabled when no places are free) and `danger-secondary` `sm` "Remove". Caption "Waitlist, in order. 7 people."
   - **Remove** opens a destructive Dialog: "Remove {name} from the waitlist?" / "This deletes their account and their place. If they sign in again, they join at the back." / "Cancel", "Remove" (loading "Removing…"). Result banner "{name} was removed from the waitlist."
   - After Let in or Remove, the row goes; focus moves to the next row's Let in button, or to the card's `h2` when the list is empty.
- Empty: EmptyState "Nobody is waiting."

*Sign-up* (`settings.manage`)
1. Card **User cap**: Facts "Places taken 42", "Free 58", "Waiting 7"; a number field "User cap" (16 px, 120 px wide, `inputmode="numeric"`) with the hint "How many people can have a place. The owner isn't counted. 0 stops new places; everyone new joins the waitlist." (`small`, `muted`, linked with `aria-describedby`); a primary Button "Save cap" (disabled until the value changes; loading "Saving…").
   - **Raising it while people wait** opens a Dialog (primary confirm): "Raise the cap to 120?" / "This lets in the next 7 people from the waitlist, in the order they joined." / "Cancel", "Raise cap". (7 = the smaller of the new free places and the people waiting.)
   - **Lowering it below the places taken** opens a Dialog (primary confirm, nothing is destroyed): "Lower the cap to 30?" / "42 people already have places. Nobody loses theirs, but new sign-ups join the waitlist until fewer than 30 people have places." / "Cancel", "Lower cap".
   - Any other change saves without a Dialog. Result banners (v0.7, replacing "Cap saved: 120 places."): "Cap changed from 100 to 120 places." and, when people were let in, "Cap changed from 100 to 120 places. 7 people were let in." ("1 place", "1 person was let in." for one.) Naming both values makes a wrong save visible at once, and matches the audit sentence "Changed the cap from 100 to 120 …".
   - Field error: "Enter a whole number from 0 to 1,000." (1,000 decided in `M4-DESIGN.md` 10.4).
   - **v0.7, why these changes:** the owner typed 0 into the field holding 100; the cursor was at the start, the field read "0100", it was accepted as 100 and saved, and the banner said "Cap saved: 100 places.", so the mistake wasn't noticed.
   - **Facts (v0.7):** "Cap 100" first, then "Places taken 42", "Free 58", "Waiting 7" (one Facts `<dl>`, which wraps at 390 px). The saved cap always shows beside the field being edited, and taken plus free reads as the cap. It updates from the server after each save. When the cap is below the places taken, Free reads 0.
   - **Checks on Save, in this order** (on the client, which sees the typed text; `saveUserCap` receives a number, so the server keeps only its range check):
     1. **Leading zero:** more than one character and starting with 0 ("0100", "00"): field error "Type the number without a leading 0." (`small`, `danger`, `aria-invalid`, `aria-describedby`; focus stays in the field). A lone "0" is valid.
     2. **Not a whole number from 0 to 1,000:** "Enter a whole number from 0 to 1,000." (unchanged).
     3. **Same as the current cap** (for example "+100" or " 100 "): nothing is saved; the line under the field reads "The cap is already 100." in `small` **`muted`** (not `danger`: nothing is wrong), in a polite live region (`role="status"`), with no `aria-invalid`. It clears when the field changes. The Save button stays disabled until the text differs from the saved value, as built, so this is a fallback; keep comparing the raw text, so "0100" enables Save and reaches check 1 instead of being ignored.
     4. Otherwise the raise or lower Dialog, or a plain save, as above.
2. Card **Scaler access code** (v0.6, as built; `M4-DESIGN.md` 10.2; same `settings.manage` permission). `h2` "Scaler access code". A status line (`small`, `muted`): "A code is set (last changed 26 Nov 2026). Scaler learners enter it in their Settings to unlock the Scaler section." or "No code is set yet, so nobody else can unlock the Scaler section." Then a label "New access code" ("Access code" when none is set), a hint (`small`, `muted`, `aria-describedby`): "6 to 64 letters, numbers or symbols; capitals don't matter. It's stored scrambled and can't be shown again. Changing it doesn't lock out anyone who already unlocked Scaler.", a text field (at most `20em` wide, as in Settings) and a secondary "Save code" (disabled while the field is empty; loading "Saving…"). No Dialog: a new code takes nothing away from anyone.
   - Field error: "Use 6 to 64 letters, numbers or symbols." On success the field empties and the banner "Scaler access code saved. People who already unlocked Scaler keep it." shows.
   - The code is never shown again, so the card has no "current code" line; the admin keeps it where they share it.

*Admins* (`admins.manage`; at first only the owner)
1. Card **Add an admin**: field "GitHub username" and a secondary "Find" button. Found (an active user): a person cell and the permission checkboxes below (all off), with a primary "Make admin" button (disabled until at least one box is ticked). Not found: field error "No active user has that username." Waitlisted or suspended users can't be made admins ("Only people with a place can be admins.").
   - v0.6, the other answers to Find, as built, shown as the field's message (`small`, `danger`, `aria-invalid`; focus stays in the field). Copy in section 8: empty field; the owner; someone who is already an admin (their card is further down); someone waitlisted or suspended (named, so the admin knows they typed the right username).
   - **Several people share the username** (v0.6, back end in `components/admin/AdminsView.tsx`). Usernames are refreshed at each sign-in, so if someone renamed their GitHub account and another person later took the old name, both can hold it until the first signs in again. Only eligible people are listed (active, not the owner, not already admins). As built (`m4b-review/admins-chooser-390-light.png`, `admins-chooser-1280-dark.png`): a divider, the line "Several people have this username. Choose one:", then per person a person cell, "Signed up {date}, {time} IST" and a secondary "Choose" button; at 1280 the date floats in the middle of the row, at 390 it wraps under the name.
     - **Rows** (should-fix): a `<ul>` with 1 px `line` dividers between people. Each row: Avatar, then a text column with the name (`body-strong`), "@{username}" as **plain text, not a link** (the GitHub profile belongs to whoever holds the name today, so the link would open the same page for both and mislead), and "Signed up 26 Aug 2026 · Last active 3 Dec" (`small`, `muted`; last active as on the Users tab); then a secondary `sm` "Choose" on the right (wraps under the text below 360 px). Sort by last active, newest first. `FoundPerson` has `createdAt` but no last-active date today, so this needs a small back-end addition; if the lead skips it, keep "Signed up {date}" and the sign-up order.
     - **Line above** (should-fix): "{n} people have this username. One of them changed it on GitHub and hasn't signed in since. The one who was active most recently probably holds it now." (`small`, `muted`). The person cell alone can't tell two "Pat Example" rows apart; the dates can.
     - **Choose:** accessible name "Choose {name}, signed up {date}" (the build's "Choose {name}" reads the same twice). After choosing, the list goes and the found person shows as usual, with the "Signed up … · Last active …" line kept under their name so the admin can see which one they picked, plus a ghost `sm` "Choose someone else" that brings the list back.
     - **Focus (must-fix):** the build leaves focus on the page body after Choose, because the button it was on is removed. Move focus to the chosen person's first permission checkbox. "Choose someone else" returns focus to the first Choose button.
2. **The owner's card first**, locked: person cell, Owner chip, a 16 px lock icon and "Has every permission. This can't be changed here." No controls.
3. One card per other admin (cards at every width; seven checkboxes don't make a readable table). Head: person cell and an Admin chip. Body: a `<fieldset>` with the legend "Permissions for {name}" (visually hidden; the head shows the name) and seven checkboxes (the 44 px tick cell from ItemRow, label `body-strong`, description `small` `muted`), one column below `md`, two from `md`. Footer: primary "Save changes" (disabled until something changes) and `danger-secondary` "Remove as admin".
   - The permissions, in this order, with plain labels: "See the overview" (`metrics.view`), "See users" (`users.view`), "Suspend and reactivate users" (`users.manage`), "Manage the waitlist" (`waitlist.manage`), "Change the user cap" (`settings.manage`), "See the audit log" (`audit.view`), "Manage admins" (`admins.manage`; shown only to the owner, decided in `M4-DESIGN.md` 10.4). Descriptions in section 8.
   - Ticking "Suspend and reactivate users" also ticks "See users" and disables it while ticked, with the description "Needed to suspend and reactivate users."
   - **Save changes** opens a Dialog that lists the change: "Change {name}'s permissions?" / "Give: See users, Manage the waitlist. Take away: See the audit log." The confirm is `danger` when anything is taken away, primary otherwise; label "Save changes" (loading "Saving…"). Unticking every box and saving is the same as Remove as admin.
   - **Remove as admin** opens a destructive Dialog: "Remove {name} as an admin?" / "They lose every admin permission at once. Their own tracker isn't affected." / "Cancel", "Remove as admin". Their card goes; focus to the next card's first checkbox, or to the "Add an admin" heading.
   - **Make admin** opens a Dialog (primary): "Make {name} an admin?" / "They can: See users, Manage the waitlist." / "Cancel", "Make admin".
- Empty (only the owner): the owner's card, then "No other admins yet." (`small`, `muted`).

*Audit log* (`audit.view`)
1. A "Show" select: All actions, Let in, Removed from waitlist, Suspended, Reactivated, Cap changed, Permissions changed. In the URL (`?action=`). v0.6: add **"Scaler access code"** (`scaler_code_set`, `scaler_code_failed`) and **"Accounts deleted"** (`account_deleted`) after "Permissions changed". The build logs them but has no way to filter them.
2. DataTable or CardList, newest first. Columns: **When** ("3 Dec 2026, 14:05 IST", `num`), **Who** (who did it: name and @username, no avatar, to stay dense), **What** (one plain sentence, section 8, naming the person affected by @username). CardList: the sentence (`body`), then "{who} · {when}" (`small`, `muted`). Caption "Actions, newest first." (v0.6; was "Admin actions, newest first.").
   - v0.6: the log now also records what people do to their own account: a wrong Scaler access code (Who is that person) and deleting an account (Who is "a deleted account", `muted`). The tab keeps its name; the caption and empty text drop "admin" so they stay true.
3. "Show 50 more".
- A person who later deleted their account shows as "a deleted account" (`M4-DESIGN.md` 10.4). No note text, link, email or access code ever appears here (`M4-DESIGN.md` section 3).
- Empty: EmptyState "Nothing recorded yet." (v0.6; was "No admin actions yet.").

*Admin page states:* loading (AdminTabs and PageHeader at once; skeleton for tiles, toolbar and rows); page error (the page error card); offline (warning banner; every action button disabled; lists stay readable); action failed (Dialog error, or the row's failed line); permission removed while the page is open (the action fails with the error banner "You no longer have permission to do this." and the page shows not-found on the next visit).

## 6. States

| State | When | What the owner sees | Behaviour |
|---|---|---|---|
| Read-only preview | M1 only | Info banner on every page: "Read-only preview. Ticks and notes can't be saved yet." | Tick boxes and weekly notes disabled; no note buttons (they arrive in M2). The first-visit banner is not shown. Search, filter, open and close, tiles and countdown work |
| Signed out | Any page without a valid sign-in | Nothing from the page; goes straight to `/login?next={path}` | After sign-in, return to `next`. No flash of content |
| Not the owner | Sign-in with another GitHub account | `/login` with the "not allowed" error above the button | No account is kept for that user |
| Signing in (v0.4) | After pressing "Continue with GitHub" | "Opening GitHub…" with a spinner (motion-safe), full opacity | Button disabled and `aria-busy` until the browser leaves for GitHub |
| Avatar missing or broken (v0.4) | `user.image` empty, not a GitHub avatar URL, or fails to load | Initials on `accent-soft` (Avatar) | No error shown; nothing to fix for the owner |
| Signed out while using | A save is refused for sign-in reasons | Error banner with a "Sign in" link | Write controls disabled; note fields read-only but readable (NoteEditor), so typed text can be copied before leaving. Typed note text stays in place until the page is left |
| First visit, no progress | No progress saved yet | Zeros and empty bars; NowPanel shows today's phase with its first three tasks; info banner on Home only, and not while the read-only banner shows (it asks for ticks that can't be saved yet) | Banner disappears once anything is saved (based on data, not a dismiss) |
| Loading | A page is waiting for data | The page header renders at once (facts show "–" until computed). Skeleton for the rest: toolbar block, then three cards of four rows (Home: six tiles and the panel). After 3 s add the "still loading" line | Navigation stays usable. The free database sleeps after 5 idle minutes, so the first load can be slow |
| Saving | Tick or note change | Ticks change at once; notes show "Saving…" (in a closed row only after 1 s) | Ticks are optimistic |
| Save failed | A save errors while online | Inline message with Try again on the item (in the collapsed row too, NoteEditor) and one error banner for the page | Tick goes back to its saved value; note text is kept and shown. Banner stays until every failed item is saved or the page is left |
| Offline | Browser reports offline | Warning banner. Unsaved notes show "Not saved yet. Saves when you're back online." | Tick boxes disabled; note and Weekly notes fields stay editable and their changes wait. Reading, search and filter work. The save-failed banner is hidden while offline (Try again can't work; the offline banner explains). Back online: info banner for 4 s, tick boxes enabled, waiting and failed note changes save by themselves once; failed ticks keep their Try again |
| Page error | Server error while rendering | Card "This page didn't load." with "Try again" (primary) and "Go to Home" (secondary) | `error.tsx` per route group |
| Not found | Unknown address | The `/login` layout with the app name, then "This page doesn't exist." and "Go to Home" (section 5). v0.6: inside the app frame (signed in), the same card at the top-left of the content column with no second lockup | `not-found.tsx` |
| New user, first visit (v0.5) | First sign-in that gets a place | Home with zeros, Roadmap, Reading and Certifications in the navigation, and the first-visit banner with its Settings sentence | Same as "First visit, no progress"; the banner goes once anything is saved |
| Waitlisted (v0.5) | Signed in with `status = waitlisted` | `/waitlist` only (section 5) | Every app page and Server Action refuses; `/privacy` and sign-out work. Admitted later: the next page load goes to Home |
| Suspended (v0.5) | An admin suspended the account | `/login` with the suspended error and "Open an issue" | Sessions end at once; any sign-in attempt comes back here. Mid-use: the next save shows the "signed out while using" banner |
| Account deleted (v0.5) | After "Delete my account" | `/login` with the info banner "Your account and data are deleted." | Signed out; nothing is left to sign back into. Signing in again creates a new account (and may join the waitlist) |
| Left the waitlist (v0.5) | After "Leave the waitlist" | `/login` with "You've left the waitlist and your account is deleted." | As above |
| Hidden section opened directly (v0.6) | A link to a section the person switched off themselves | The page as usual, with the info banner "You've hidden {Section} from your menu." and the link "Turn it back on in Settings", under the page header (section 5) | Nothing blocked; ticks, notes and search work. No nav item is current. The banner goes when the section is switched back on |
| Locked section opened directly (v0.6) | A link to `/scaler` before the access code is entered (never the owner) | Not found, in the in-app layout (section 5, Not found) | The section can't be switched on without the code, so there is nothing to show or explain here; Settings explains the code |
| Switch save failed (v0.5) | A section choice doesn't save | The switch goes back; "Couldn't save this change." with Try again under it | As a failed tick. The page's save-failed banner shows too |
| Star or In progress save failed (v0.15) | A star or In progress change doesn't save | The control goes back; "Couldn't save this star.", "Couldn't mark this in progress." or "Couldn't clear In progress." with Try again under the title, and the page's save-failed banner | As a failed tick (12.5). Offline, signed out and read-only: both are disabled, like ticks |
| Confirm pending, confirm failed (v0.5) | Any Dialog action | Loading label on the confirm button; on failure the Dialog stays open with an error line | Section 4, Dialog |
| Not allowed (admin, v0.5) | An `/admin` page without its permission | The not-found page | The Admin nav item is absent when the user has no permission at all |
| Permission removed mid-use (v0.5) | An admin action is refused for permission | Error banner "You no longer have permission to do this." | The Dialog closes; next visit shows not-found |
| No free places (v0.5) | Places taken equals the cap | Waitlist tab: "All 100 places are taken." with a link to Sign-up; Let in disabled | New sign-ups go to the waitlist |
| Offline (v0.5 pages) | Browser reports offline | The usual warning banner | Settings switches, Download, Delete, Unlock, Create a key, Revoke, and every admin action are disabled; lists and text stay readable. v0.10: the notification card's buttons and Remove too (11.13) |
| Welcome tour (v0.17) | First visit to Home, `tourSeenAt` empty, not read-only | The tour over Home (bottom sheet below `md`, card from `md`) | Opens once; any close marks it seen; replay from Settings or the first-visit banner. Existing users get the one-time "New" banner instead (section 14) |
| Insights with little or no history (v0.8) | A new user, or nothing done in the chart's window | Each block's own empty text, never an empty or all-zero chart (section 10.2) | Tiles show zeros with a hint; charts are replaced by a sentence; the page never looks broken |
| Scaler code wrong or limited (v0.6) | A wrong access code, or five wrong tries in an hour | The field error under "Access code" (section 8) with the tries left | Focus stays in the field. Each wrong try is counted in the audit log, never the code |

## 7. Accessibility
The conventions checklist, applied:

| Check | How it applies here |
|---|---|
| Text contrast at least 4.5:1 | Every text pair in 2.2 passes in both schemes; lowest 4.52. Field borders, tick boxes, focus ring and progress fill are 3:1 or more |
| Visible focus | 2 px `accent` ring with 2 px offset on every interactive element, including disclosure buttons, tiles, nav links, the tick box and the Scaler card heads. It appears at once (no `outline-color` transition), is inset on bottom-bar cells, and hugs the `h1` (`w-fit`) after navigation. Never `outline: none` without a replacement. Below `lg`, `scroll-padding-bottom` keeps the focused control above the bottom bar (section 3.1) |
| Full keyboard use | SkipLink "Skip to content" first on every page, at least 44 px tall when focused. Tab order follows reading order; in a row: tick, title link, note button, In progress and star (v0.15), note link, Learning resources. Space ticks; Enter and Space open and close disclosure buttons; Escape closes the More sheet and the note editor (focus back to the note button). After client navigation, focus moves to the page `h1`. After "Clear search and filter", focus moves to the search field. After Try again: tick line to the tick box, note to the note button, Weekly notes to its textarea. Focus never falls to the page body |
| Labelled controls | Tick boxes "Mark done: {title}" (contains the visible title). Search, filter, note and link fields have labels (visually hidden is fine). Icon-only controls do not exist, except the star (v0.15): its name is "Star: {title}" and its state `aria-pressed` (12.3). The In progress toggle (v0.15) shows its words and is named "In progress: {title}" (12.4). Bottom-bar icons sit above visible labels |
| Touch targets at least 44 px | Applies to controls: tick cell 44 by 44; star 44 by 44 and In progress 44 px tall (v0.15); note button, disclosure buttons, fields, select, buttons, inline text buttons (Try again, Fix link, Fix note), nav links, skip link 44 px; Scaler card heads 56 px; bottom-bar cells 48 px; More sheet rows 52 px. v0.5: switches, `sm` row buttons, AdminTabs links, Dialog buttons and number fields 44 px; the "@username" profile links and the privacy links follow WCAG 2.5.8. Text links in rows and sentences follow WCAG 2.5.8 (24 px, or spaced so a 24 px circle on each does not overlap another target); one-line title links pass by spacing |
| Reduced motion | All transitions and the skeleton pulse are off under `prefers-reduced-motion`. So are the v0.4 `/login` path draw-in (shown fully drawn) and the button spinner (the icon stays) |
| Brand and account (v0.4) | Logo marks next to the wordmark are `aria-hidden`; the wordmark is text. The JourneyPreview is `aria-hidden` (its numbers are fake and must not be read out). Avatar images have `alt=""` because the name is beside them. The account button's name is "Account: {name}"; the panel is a disclosure (`aria-expanded`, `aria-controls`), with Escape returning focus to the button. The sign-in button is described by the access line (`aria-describedby`) |
| Structure | Landmarks: `nav` (sidebar or bottom bar, "Sections"), `main`. One `h1` per page; cards use `h2`. On Scaler the `h2` holds the disclosure button; never put a heading inside a `<summary>`. `<html lang="en">` |
| Status messages | Save status, filter result count and banners are announced (`aria-live="polite"`; error banner `role="alert"`). Save status announces "Saved" and problems only, never "Saving…", and never per keystroke (saves wait for an 800 ms pause). Each "Try again" gets `aria-describedby` pointing at its message, so a list of buttons reads "Try again, Couldn't save this tick." rather than many identical "Try again". Counts read as "3 of 7 done" |
| Not colour alone | Chips always carry text; done items have a checked box and a line-through; the current nav item also has a shape (pill or background), not just colour |
| Reflow and zoom | Works at 320 px wide and at 200% text size with no sideways scrolling. Long titles wrap (`overflow-wrap: anywhere` for links and notes) |
| Links that open new tabs | Small "↗" plus visually hidden "(opens in a new tab)"; `rel="noopener noreferrer"` |
| Errors | Field errors are linked with `aria-describedby` and say how to fix them |
| Tables (v0.5) | Every admin table has a `<caption>` (visually hidden, stating what is shown and how it is sorted), `<th scope="col">` headers and a `<th scope="row">` person cell. Below 1280 px the same rows are a `<ul>` of cards with an `h3` per person, and only one of the two is rendered into the accessibility tree. Numbers are right-aligned with tabular figures. Actions are buttons whose names include the person: visible "Suspend", accessible name "Suspend Sam Example" (visually hidden suffix), so a list of buttons is not a list of identical "Suspend" |
| Dialogs (v0.5) | Native `<dialog>` with `showModal()`: background inert, focus kept inside (check Safari and Firefox), Escape closes (except while pending), focus returns to the opener or the documented fallback. `aria-labelledby` the title, `aria-describedby` the body. Initial focus: the field, else Cancel for destructive actions. Errors in the dialog are `role="alert"` |
| Soft lock and core hint (v0.8.3) | The tick box stays a real checkbox; Space ticks it and, when the lock asks, opens the Dialog with focus on "Mark done anyway". Escape is "Not yet". Focus returns to the box after either answer. The hint line is read once, as the box's description, and is not a live region |
| Switches (v0.5) | `<input type="checkbox" role="switch">` with a visible `<label>` and its description linked by `aria-describedby`; the state is announced as on or off; "on" also shows a check mark in the thumb, so it is not colour alone. 44 px hit area |
| Admin navigation (v0.5) | AdminTabs is a `nav` labelled "Admin pages" with `aria-current="page"`; the current tab also has a background, not just colour. Each admin page has its own `h1` (the tab name) and `<title>`; focus moves to the `h1` after navigation, as elsewhere |
| Results of actions (v0.5) | Each admin or Settings action ends with an info banner (`role="status"`) that says what happened, and focus goes to a control that is still on the page (section 5 says which). The Users and Audit log filters announce "{n} people shown" or "{n} actions shown" as the Toolbar does |
| Status chips (v0.5) | Active, Waitlisted, Suspended, Owner and Admin always carry text; colour only repeats it |
| Buttons in repeated rows (v0.6) | A button's accessible name must tell its row apart from the others: "Choose Pat Example, signed up 26 Aug 2026" (two people can share a name), "Revoke the key created 26 Nov 2026, 14:05 IST" (two keys can share a day). When a control removes itself (Choose, Unlock, Revoke, Done), focus moves first: Choose to the first permission checkbox, Unlock to the Scaler switch, Revoke to the next Revoke or the card `h2`, Done to "Create a key" |
| Charts (v0.8) | Each chart is one `role="img"` with a short name, followed by a visually hidden summary sentence, and a "Show as table" disclosure with the same numbers. Colour is never the only carrier: bar segments have fixed order and 2 px gaps, the legend lists kinds in stack order, the heatmap has a numeric legend and an outlined "today", and the tables hold everything. No hover, tooltips or focusable marks; no animation in any motion setting. Chart text is HTML, so it stays at least 12 px and follows text zoom (section 10.5) |
| Typed confirm (v0.5) | The username to type is shown as text inside the label, so screen readers hear it with the field. The confirm button stays enabled and explains a mismatch with a field error, instead of being disabled with no reason |

Each check is part of the M1 screen review at 390x844 and 1280x900, light and dark. From D1, screen reviews also cover 320, 768, 1024, 1440 and 1920 px wide and 844×390 (phone landscape), as the plan requires.

## 8. UI copy

**Rules**
1. Plain English, sentence case everywhere (headings, buttons, chips are uppercased only by CSS).
2. Short. Buttons are one to three words and start with a verb: "Add note", "Try again", "Sign in with GitHub".
3. Messages say what happened, then what to do. No blame, no "Oops", no exclamation marks, no emoji.
4. No internal words: not "sync", "session", "database", "server", "request", "item id" or error codes. Say "saved", "signed in", "connection".
5. Define jargon once, where it first appears: the sign-in page spells out "Forward Deployed Engineer" beside the name "FDE Journey" (v0.4 tagline), so later screens can say "FDE". Course and roadmap content keeps its own wording.
6. Dates like the tracker: "Mon 30 Nov", "24 Nov – 1 Dec 2026", "15 Feb 2027". Times in 24-hour IST: "09:00 IST". Numbers as digits. (v0.12: dates about a person's own journey, such as "today", "this week" and days left, are worked out in their time zone, with no label; times that say "IST" stay IST, 10.11.3.)
7. Keep the tracker's labels for anything that already exists, so the owner recognises it.

**Examples** (made-up content where content is needed)

| Situation | Copy |
|---|---|
| Search placeholder, Roadmap (each must fit 150 px at 16 px; see Toolbar) | "Search tasks…" |
| Search placeholder, Reading | "Search papers…" |
| Search placeholder, Scaler | "Search classes…" |
| Search placeholder, Certifications and Projects | "Search steps…" |
| Search placeholder, Career | "Search milestones…" |
| Search placeholder, Courses & badges (v0.7, as built) | "Search courses…" |
| Note placeholder, task | "What did you build or learn? Key takeaways, questions, links…" (today's text; other placeholders also stay as today) |
| Note placeholder, course (v0.7) | "What did you learn? Key points, questions… Put your badge link in the link field." (build: "What did you learn? Key points, and where the badge or certificate lives…": "lives" is vague, it reads oddly on the 6 courses with no badge, and the editor already has a link field for exactly this) |
| Link placeholder | "https://…" |
| No matches | "Nothing matches this search or filter." Button: "Clear search and filter" |
| "With notes" and no notes yet | "No notes yet. Use Add note on any item." (M1, with no note buttons: "No notes yet.") |
| "Done", search empty, nothing on the page done | "Nothing marked done yet." No button |
| First visit banner (Home) | "Nothing ticked yet. Tick items as you finish them and your progress will show here." v0.17: it ends "Not sure where to start? Take the tour." ("Take the tour" is a button that opens the welcome tour, 14.5) |
| Read-only preview (M1) | "Read-only preview. Ticks and notes can't be saved yet." |
| Still loading (after 3 s) | "Still loading. The first load after a quiet spell can take a few seconds." |
| Note status | "Saving…" / "Saved" / "Not saved." + "Try again" (the full stop makes it read as two parts: "Not saved. Try again") |
| Note waiting for the connection | "Not saved yet. Saves when you're back online." |
| Collapsed row, link problem | "Link not saved." + the rule, e.g. "Links must start with https://". Button: "Fix link" |
| Collapsed row, note too long | "Note not saved. Notes can be up to 10,000 characters." Button: "Fix note" |
| Note too long (under the field) | "Notes can be up to 10,000 characters." |
| Link too long, or with a user name | "Links can be up to 2,000 characters." / "Links can't include a user name or password." |
| Tick failed (inline) | "Couldn't save this tick." + "Try again" |
| Star or In progress failed (inline, v0.15) | "Couldn't save this star." / "Couldn't mark this in progress." / "Couldn't clear In progress." + "Try again". All copy for section 12 in 12.12 |
| "In progress" or "Starred", nothing on the page matches (v0.15) | "Nothing in progress on this page. Use In progress on an item you've started." / "Nothing starred yet. Use the star on any item." No button |
| Core hint (v0.8.3, task row) | "Finish the core resources first (2 of 4 done)"; one core resource: "Finish the core resource first (0 of 1 done)" |
| Soft lock dialog (v0.8.3) | Title "Mark “{task title}” done?"; body "You've done 2 of 4 core resources for this task. Mark it done anyway?" ("1 core resource" when there is one); buttons "Not yet" and "Mark done anyway" |
| Save failed (banner) | "A change wasn't saved. Check your connection, then use Try again next to it." |
| Link not https | "Links must start with https://" |
| Offline | "You're offline. You can read and search, but changes won't save until you're back online." |
| Back online | "Back online." |
| Signed out while using | "You were signed out, so that change wasn't saved." Action: "Sign in". When a note or Weekly notes change is unsaved on the page: "You were signed out, so that change wasn't saved. Copy any text you typed, then sign in." (signing in leaves the page) |
| Login: heading and sub line (v0.4) | "Sign in" / "Pick up where you left off." |
| Login: tagline and headline (v0.4) | "From AI engineer to Forward Deployed Engineer, one milestone at a time." |
| Login: value points (v0.4, panel only) | "Roadmap, classes and certifications in one place" / "A note and a link on every step" / "Made for your phone and your laptop" |
| Login: button (v0.4) | "Continue with GitHub"; loading "Opening GitHub…" |
| Login: fine print (v0.4) | "GitHub shares your profile and email address with FDE Journey. It can't post or change anything on GitHub." |
| Login: example path (v0.4) | Title "Example path", chip "Example", caption "Illustration only. Your own progress shows after you sign in." |
| Login: not the owner | "This GitHub account can't sign in. FDE Journey is private to its owner for now." (v0.4 wording; v0.3 said "The app is private to its owner.") |
| Login: GitHub failed | "Sign-in didn't finish. Try again." |
| Login: after sign-out | "You're signed out." |
| Account button, accessible name (v0.4) | "Account: {name}" |
| Account panel (v0.4) | "Signed in with GitHub as" + name; "Sign out"; while pending "Signing out…" |
| More sheet account row (v0.4) | Name; "Signed in with GitHub"; button "Sign out" |
| Login: M1 only (sign-in not built yet) | "Sign-in isn't available yet. It comes with saving progress." Link-button: "Go to Home" |
| Not found | "This page doesn't exist." Button: "Go to Home" |
| Example note in screenshots or tests | "Finished the quickstart. Next: try hybrid search on the sample set." with link "https://example.com/demo" |
| Example account in screenshots or tests (v0.4) | Name "Sam Example" (initials "SE"); a long-name case "Samantha Example-Longname"; no image, or an abstract image the test generates |

**Courses & badges copy (v0.7; v0.19 rows for the Claude FDE path).** Reviewed on the build; "as built" means approved unchanged. The v0.19 rows are the lead's final copy (2026-12-11); where they differ from the code of that day, these strings win.

| Where | Copy |
|---|---|
| Page title and nav | `h1` and `<title>` "Courses & badges" (as built; the content plan's name); nav label "Courses" (as built: short enough for the sidebar and the More sheet) |
| Description | "32 courses from OpenAI and Anthropic, each placed in the roadmap phase where it fits. Tracked separately from roadmap progress." (as built; it mirrors Reading's description; the number follows the list: 32 from v0.19) |
| Facts | "Done" "3 of 32"; "Badges earned" "1 of 22"; "Stated length" "47–52 h (21 of 32 courses)". v0.7 build: "Courses 27" (dropped, it repeats "of 27") and "Stated length 44–49 h · 19 courses", which read as if there were only 19 courses; the brackets say it is the total for the 19 that state a length |
| Card 1 | `h2` "OpenAI developer tracks" (as built); sub "Self-paced tracks on OpenAI's developer site, each with a length and a level. No badge." (build: "… Each gives a length and a level; no badge is mentioned.") |
| Card 2 | `h2` "OpenAI Academy" (build: "OpenAI Academy · Build with AI"; "Build with AI" isn't in the content plan or its sources, so the title names the provider only, like the other two); sub "Every course ends with an assessment and an official badge from Accredible, a service that issues digital certificates. No lengths are given." (defines Accredible, and explains why these rows have no meta line) |
| Card 3 | `h2` "Anthropic Claude Academy" (as built); sub, v0.19: "Most courses give their lessons and length, and most award a completion badge, marked Badge. Partner Academy marks a course on Anthropic's partner site, where registration is for Claude Partner Network members." It defines the new "Partner Academy" chip where the chip first appears, and no longer says every course gives its length (cr30 to cr32 don't). v0.7: "Each course gives its lessons and length. Most award a completion badge, marked Badge." (build: "A completion badge where the course page lists one.", which didn't say which ones; the chip does) |
| Top-pick line (why line) | "**Top pick for the FDE role:** {reason}." Reasons, rewritten from the content plan's notes so they read as one sentence each and define "evals" once: cr4 "scoping a customer's problem into a solution plan." / cr5 and cr26 "evals, the tests that show whether an AI app's answers are good enough." / cr25 "it pairs with the AWS certifications." / cr27 "rolling Claude out at a customer." (build: "For the FDE role: evals." and "For the FDE role: lines up with the AWS certifications.") |
| Chips | "Badge" (tag); v0.19 "Partner Academy" and "Claude FDE path" (tag); phases "Phase 1 · Foundations", "Phase 2 · RAG", "Phase 4 · Agents", "Phase 5 · Project 2", "Phase 6 · AWS", "Phase 7 · Evaluation", "Phase 8 · Portfolio" (neutral). No "Top pick" chip |
| Page filter | Hidden label "Filter by badge, top pick, path or phase" (v0.19; v0.7 "Filter by badge, top pick or phase"; build: "Badge, pick or phase": "pick" alone is unclear when read out); options "All courses", "With a badge", "Top picks" (as built), "Claude FDE path, in order" (v0.19, value `claude-fde`), then the short phase labels |
| Small print | "Lengths and badges from the providers' pages, checked 26 Nov 2026. Providers change their catalogues, so check before relying on them." (as built); v0.19 "The Claude FDE path and its three newest courses come from search results of 11 Dec 2026, as the path page couldn't be opened. Where a length or badge isn't confirmed, the row doesn't give one."; "Sources:" then "OpenAI developer tracks", "OpenAI Academy", "Anthropic Claude Academy" (build: "OpenAI Academy courses", "Claude Academy courses"; the labels now match the card titles), then v0.19 "Claude FDE path:" and the link "Claude Forward Deployed Engineer path" |
| Home tile | Value "2/32"; label "Courses done · 2 badges earned" / "Courses done · 1 badge earned" / "Courses done · 0 badges earned" (as built). Screen readers: "2 of 32 done, Courses done · 2 badges earned" (as for the other tiles) |
| Path card (v0.19, 16.2) | `h2` "Claude FDE path"; sub "Anthropic's learning path for Forward Deployed Engineers: 11 courses, about 9.5 h in all. A learning path, not a certification."; Count "3/11" ("3 of 11 done"); parts "Build" "2/9" ("2 of 9 done") and "Deliver" "1/2" ("1 of 2 done"); note "Deliver covers qualifying use cases, pilots, baselines and adoption."; note "Step 4, “Choosing the right Claude model”, is tracked by the tutorial “Choosing a Claude model for work”; the path may use a different version."; link line "Open the path page ↗ (on Anthropic's Partner Academy; registration is for Claude Partner Network members)." (link text "Open the path page", then the hidden "(opens in a new tab)"); button "Show the path in order" / "Show all courses" |
| Path view (v0.19, 16.3) | `h2` "Claude FDE path, in order"; sub "Build first, then Deliver. Use Show all courses to see every course by provider." (16.12, question 2); Count "3/11"; `h3` "Build · steps 1 to 9", "Deliver · steps 10 and 11" (shown in capitals by the `label` style); row index "1." to "11." |
| View switch, announced (v0.19, 16.6) | "Showing the Claude FDE path in order." / "Showing all courses by provider." (as built) |
| Length notes (v0.19, meta line, 16.5) | cr30 "Length: see the path page"; cr31 "About 40 min by third-party accounts; see the path page"; cr32 "Length: see the course page" |
| cr29 why line (v0.19, 16.4) | "In the path as “Choosing the right Claude model”. This Academy tutorial stands in for it; the path may use a different version." |

**Who can sign in: one constant (v0.4).** Keep everything that depends on the sign-up mode in one place (for example `lib/login.ts`, `ACCESS_COPY[mode]`), with the mode set in one line. Only the access line changes on the default screen; the not-allowed error changes with it. The rest of the page (heading, tagline, button, fine print) is the same in every mode.

| Mode | Access line (under the sub line) | Not-allowed error (`?error=not_owner` or its later equivalent) |
|---|---|---|
| `owner-only` (now) | "Private for now: only the owner's GitHub account can sign in." | "This GitHub account can't sign in. FDE Journey is private to its owner for now." |
| `capped` (M4b, v0.5) | "New here? Continue with GitHub to start your own tracker. Places are limited; if they're full you'll join the waitlist." | Not needed: past the cap, people join the waitlist instead (`null`, as for `open`) |
| `open` (later) | "New here? Continue with GitHub to start your own tracker." | Not needed |

Checked against `web/lib/login.ts` on 2026-11-26: `AccessMode` is `"owner-only" | "invite-only" | "open"`, and `ACCESS_COPY` has those three entries. For M4b:
- Add `"capped"` to `AccessMode` and this entry to `ACCESS_COPY`: `capped: { access: "New here? Continue with GitHub to start your own tracker. Places are limited; if they're full you'll join the waitlist.", notAllowed: null }`. Its first sentence is the `open` line word for word, so the two modes read as one family.
- Remove `"invite-only"`: the owner replaced invites with the cap and waitlist on 2026-11-26 (`M4-DESIGN.md`), so its copy would never show. `M4-DESIGN.md` section 2 names the modes `owner-only`, `capped` and `open`.
- `loginMessage` already falls back to "Sign-in didn't finish. Try again." when `notAllowed` is `null`; keep that.
- The suspended error and the two new info messages are not mode copy; they are notices like `signed-out` (`LoginNotice` gains `"suspended"`, `"deleted"` and `"left-waitlist"`). Copy below.
- The comment on `ACCESS_MODE` says the real gate is `ownerGate` and `isOwnerUser`; in `capped` mode the gate is the cap and the status, so update that comment with the code.

**M4b copy (v0.5).** `{name}` is the GitHub display name (or the username when there is none); `@{username}` the GitHub username. Examples use made-up people only.

| Where | Copy |
|---|---|
| Login: suspended (error banner, `?error=suspended`) | "This account is suspended, so it can't sign in. If you think this is a mistake, open an issue on GitHub." Link: "Open an issue" (new tab) |
| Login: after deleting the account (info, `?status=deleted`) | "Your account and data are deleted." |
| Login: after leaving the waitlist (info, `?status=left-waitlist`) | "You've left the waitlist and your account is deleted." |
| Login: privacy link (under the fine print) | "Privacy: what's stored and who sees it" |
| Waitlist: heading | "You're on the waitlist" |
| Waitlist: place | Kicker "Your place in line"; number "12"; line "11 people are ahead of you." / "1 person is ahead of you." / "You're next." |
| Waitlist: explanation | "FDE Journey has a limited number of places, and they're all taken right now. You'll get in when a place opens or the owner adds more places, in the order people joined." |
| Waitlist: check back | "We don't send email, so check back here. Sign in any time to see your place; once you're in, you'll go straight to your tracker." |
| Waitlist: joined | "Joined the waitlist on 30 Nov 2026." |
| Waitlist: actions | "Sign out" / "Leave the waitlist" |
| Waitlist: leave dialog | Title "Leave the waitlist?"; body "This deletes your account and your place in line. If you sign in again later, you'll join at the back."; buttons "Cancel" / "Leave the waitlist"; loading "Leaving…" |
| Waitlist: leave failed (dialog) | "Couldn't leave the waitlist. Check your connection and try again." |
| Navigation | "Settings" / "Admin"; bar and sheet as today |
| First-visit banner, when any section is off | Today's text, then: "Want Scaler, Projects or Career too? Turn them on in Settings." ("Settings" is the link; list only the sections that are off, joined with commas and "or"). v0.17: then "Not sure where to start? Take the tour." (14.5) |
| Hidden section opened directly (info banner, v0.6) | "You've hidden Career from your menu." Link: "Turn it back on in Settings" (to `/settings`). Only for sections the person switched off; a locked Scaler section is not-found |
| Settings: header | `h1` "Settings"; description "Choose your sections, download your data or delete your account." (v0.12, current: "Choose your sections, weekly goal, time zone and notifications, download your data or delete your account.", 10.11.7) |
| Settings: Sections card | `h2` "Sections"; sub "Choose what shows in your menu and on Home. Hidden sections keep their progress, so you can turn them back on any time." |
| Settings: section descriptions | Roadmap "Phases, tasks and learning resources." + "Always on"; Reading "Research papers and books."; Scaler course "Classes for the Scaler course. Turn on if you're taking it."; Certifications "Certifications in a suggested order."; Projects "Four portfolio projects, step by step."; Career "Career milestones and your Weekly notes." |
| Settings: switch failed | "Couldn't save this change." + "Try again" |
| Settings: Scaler row while locked (v0.6) | Right column "Locked" (lock icon); line under the description "Enter your access code below to unlock it." The build's "Needs the Scaler access code first (below)." is rewritten: it starts with what to do, and drops the bracket |
| Settings: Unlock Scaler course card (v0.6) | `h2` "Unlock Scaler course" (build: "Scaler course"); text "The Scaler course section is for people taking the Scaler course. If you were given an access code, enter it here. You only need to do it once." (build: "The Scaler section is for people taking the Scaler course. Enter the access code you were given to unlock it. You only need to do this once."; rewritten so it doesn't assume everyone reading has a code); label "Access code"; button "Unlock", loading "Checking…" (approved) |
| Settings: Scaler code messages (v0.6, approved as built) | Empty "Enter the access code." / wrong "That code isn't right. 4 tries left this hour." ("1 try left this hour.") / last wrong "That code isn't right. Try again in an hour." / limited "Too many tries. Try again in an hour." / no code set "There's no Scaler access code yet. Ask the owner for one." / connection "Couldn't check the code. Check your connection and try again." / success banner "Scaler course is unlocked and on." |
| Settings: Claude export keys card (v0.6) | (v0.11: the first sentence adds "and weekly goal", 10.10.9; v0.12: "…, weekly goal and time zone", 10.11.7.) `h2` "Claude export keys" (approved). Text, rewritten: "An export key lets Claude (the AI assistant) read your progress: ticks, notes, links and section choices. It can't change anything. Give Claude the key and the export address below. Each key is shown once, so copy it when you create it, and revoke any key you no longer use." (build: "A key lets a Claude session read your progress (ticks, notes, links and section choices) from the export address, and nothing else. Each key is shown once, so copy it when you create it. Revoke a key you no longer use."; it named an address it never showed, and "Claude session" is undefined for people who don't use Claude Code). Address: label "Export address", button "Copy" ("Copied"; failed "Couldn't copy. The address is selected: copy it yourself.") |
| Settings: export key rows (v0.6) | "Key created 26 Nov 2026, 14:05 IST" (build drops the time; add it); "Last used today" / "Last used yesterday" / "Last used on 3 Dec" / "Never used" (approved); button "Revoke" (accessible "Revoke the key created 26 Nov 2026, 14:05 IST"); none "No keys yet."; button "Create a key", loading "Creating…"; limit "You already have 5 keys. Revoke one first." (approved) |
| Settings: new export key (v0.6, approved as built) | Label "Your new key"; line "Copy it now and keep it somewhere safe. It won't be shown again."; buttons "Copy" ("Copied") and "Done"; status "Copied to the clipboard." / "Couldn't copy. The key is selected: copy it yourself." |
| Settings: revoke a key (v0.6) | Title "Revoke this key?"; body "The key created 26 Nov 2026, 14:05 IST stops working at once, so any Claude session using it can't read your data any more. This can't be undone." (approved, with the time added); buttons "Cancel" / "Revoke"; loading "Revoking…"; result "Key revoked. Anything using it can't read your data any more." (approved) |
| Settings: Weekly goal card (v0.11) | All copy in 10.10.9 |
| Settings: Your data card | (v0.11 text in 10.10.9; v0.12 text in 10.11.7.) `h2` "Your data"; text "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices and activity history. It comes as a JSON file (a plain text format other apps can read)."; button "Download my data", loading "Preparing…"; failed "Couldn't prepare your download. Try again."; line "Read what's stored and who can see it on the privacy page." |
| Settings: Delete card | `h2` "Delete account"; text "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings and sign-ins. It can't be undone, so download your data first if you want a copy."; button "Delete my account". Owner: "The owner's account can't be deleted here." |
| Settings: delete dialog | Title "Delete your account?"; body "This deletes your progress, notes, links, Weekly notes, settings and sign-ins at once. It can't be undone."; label "To confirm, type your GitHub username: sam-example"; mismatch "That doesn't match your username. Type sam-example."; empty "Type your GitHub username to confirm."; buttons "Cancel" / "Delete my account"; loading "Deleting…"; failed "Couldn't delete your account. Nothing was deleted. Try again." |
| Admin: header (every tab) | Eyebrow "Admin"; `h1` the tab name; description "Counts and dates only. Notes, links, Weekly notes and email addresses are never shown here." |
| Admin: tabs | "Overview", "Users", "Waitlist", "Sign-up", "Admins", "Audit log" |
| Admin Overview: tiles | "42/100" "places taken · 58 free"; "7" "people waiting"; "18" "used the app in the last 7 days"; "35" "used the app in the last 30 days"; "214" "items marked done since Monday, all users" |
| Admin Overview: sign-ups card | `h2` "Sign-ups per week"; sub "Last 8 weeks. Weeks start on Monday (IST). Includes people who joined the waitlist."; columns "Week of", "Sign-ups"; empty "No sign-ups yet." |
| Admin Users | Search placeholder "Search people…"; filter "All people", "Active", "Waitlisted", "Suspended", "Admins"; columns "Person", "Status", "Signed up", "Last active", "Done", "Actions"; last active "Today" / "Yesterday" / "3 Dec" / "Never"; done line "Roadmap 12 · Resources 30 · Reading 3", or "Nothing yet"; "Show 50 more"; no matches "Nobody matches this search or filter." + "Clear search and filter" |
| Admin Users: suspend | Button "Suspend" (accessible "Suspend Sam Example"); dialog title "Suspend Sam Example?"; body "They're signed out at once and can't sign in until someone reactivates them. Their progress and notes are kept."; buttons "Cancel" / "Suspend"; loading "Suspending…"; result "Sam Example is suspended." |
| Admin Users: reactivate | Button "Reactivate"; loading "Reactivating…"; result "Sam Example can sign in again." When every place is taken (v0.6, approved as built): "Sam Example is reactivated. All places are taken, so they joined the waitlist." |
| Admin Waitlist | Line "58 places free · 7 waiting"; field "How many"; button "Let them in"; dialog "Let in the next 5 people?" / "They get a place in the order they joined. They'll see it the next time they sign in." / "Cancel", "Let them in"; loading "Letting in…"; result "5 people were let in." (one person: "Sam Example was let in.") |
| Admin Waitlist: full | "All 100 places are taken." + "Raise the cap in Sign-up to let more people in." (without the permission: "Ask an admin who can change the cap.") |
| Admin Waitlist: field error | "Enter a number from 1 to 7." |
| Admin Waitlist: queue | Heading "The queue" (v0.6, approved as built); columns "Place", "Person", "Joined", "Actions"; card place "Place 1"; buttons "Let in" / "Remove"; empty "Nobody is waiting." |
| Admin Waitlist: remove | Title "Remove Sam Example from the waitlist?"; body "This deletes their account and their place. If they sign in again, they join at the back."; buttons "Cancel" / "Remove"; loading "Removing…"; result "Sam Example was removed from the waitlist." |
| Admin Sign-up | `h2` "User cap"; facts "Cap", "Places taken", "Free", "Waiting" (v0.7: "Cap" added, first); field "User cap"; hint "How many people can have a place. The owner isn't counted. 0 stops new places; everyone new joins the waitlist."; button "Save cap"; errors "Type the number without a leading 0." (v0.7) / "Enter a whole number from 0 to 1,000."; unchanged (v0.7, `muted`, not an error) "The cap is already 100." |
| Admin Sign-up: raise dialog | Title "Raise the cap to 120?"; body "This lets in the next 7 people from the waitlist, in the order they joined."; buttons "Cancel" / "Raise cap" |
| Admin Sign-up: lower dialog | Title "Lower the cap to 30?"; body "42 people already have places. Nobody loses theirs, but new sign-ups join the waitlist until fewer than 30 people have places."; buttons "Cancel" / "Lower cap" |
| Admin Sign-up: results | v0.7: "Cap changed from 100 to 120 places." / "Cap changed from 100 to 120 places. 7 people were let in." / "Cap changed from 0 to 1 place." / "… 1 person was let in." (was "Cap saved: 120 places.") |
| Admin Sign-up: Scaler access code card (v0.6, approved as built) | `h2` "Scaler access code"; status "A code is set (last changed 26 Nov 2026). Scaler learners enter it in their Settings to unlock the Scaler section." / "No code is set yet, so nobody else can unlock the Scaler section."; label "New access code" ("Access code" when none is set); hint "6 to 64 letters, numbers or symbols; capitals don't matter. It's stored scrambled and can't be shown again. Changing it doesn't lock out anyone who already unlocked Scaler."; button "Save code", loading "Saving…"; error "Use 6 to 64 letters, numbers or symbols."; result "Scaler access code saved. People who already unlocked Scaler keep it." |
| Admin Admins: add | `h2` "Add an admin"; field "GitHub username"; button "Find"; not found "No active user has that username."; not active "Only people with a place can be admins."; button "Make admin"; dialog "Make Sam Example an admin?" / "They can: See users, Manage the waitlist." / "Cancel", "Make admin"; loading "Saving…"; result "Sam Example is now an admin." (v0.6, approved as built) |
| Admin Admins: other Find answers (v0.6) | Empty "Type a GitHub username." (approved) / the owner "That's the owner, who already has every permission." (build: "…who has every permission already."; word order only) / already an admin "Sam Example is already an admin. Change their permissions below." (approved) / waitlisted "Sam Example is on the waitlist. Only people with a place can be admins." / suspended "Sam Example is suspended. Only people with a place can be admins." (build: "Only people with a place can be admins." alone; naming the person and their status confirms the admin typed the right username) |
| Admin Admins: shared username (v0.6) | Line "2 people have this username. One of them changed it on GitHub and hasn't signed in since. The one who was active most recently probably holds it now." (build: "Several people have this username. Choose one:"); row "Signed up 26 Aug 2026 · Last active 3 Dec"; button "Choose" (accessible "Choose Pat Example, signed up 26 Aug 2026"); after choosing, ghost button "Choose someone else" |
| Admin Admins: owner card | "Has every permission. This can't be changed here." |
| Admin Admins: permissions | "See the overview": "Numbers of places, sign-ups and activity." / "See users": "Names, usernames, status, dates and done counts." / "Suspend and reactivate users": "Stop someone signing in, or let them back." / "Manage the waitlist": "Let people in or remove them from the queue." / "Change the user cap": "Set how many people can have a place." (v0.6: the same permission also sets the Scaler access code; change the label to "Change the user cap and Scaler code" and the description to "Set how many people can have a place, and the Scaler access code.") / "See the audit log": "Every admin action and account change, newest first." (v0.6; was "Every admin action, newest first.") / "Manage admins": "Make people admins and change their permissions." Implied: "Needed to suspend and reactivate users." |
| Admin Admins: change dialog | Title "Change Sam Example's permissions?"; body "Give: See users, Manage the waitlist. Take away: See the audit log." (omit an empty part); buttons "Cancel" / "Save changes"; result "Sam Example's permissions are saved." |
| Admin Admins: remove | Button "Remove as admin"; title "Remove Sam Example as an admin?"; body "They lose every admin permission at once. Their own tracker isn't affected."; buttons "Cancel" / "Remove as admin"; result "Sam Example is no longer an admin."; empty "No other admins yet." |
| Admin Audit log | Filter "All actions", "Let in", "Removed from waitlist", "Suspended", "Reactivated", "Cap changed", "Permissions changed", "Scaler access code", "Accounts deleted" (v0.6: last two added); columns "When", "Who", "What"; caption "Actions, newest first."; empty "Nothing recorded yet." (v0.6; was "No admin actions yet.") |
| Admin Audit log: sentences | "Let in @sam-example." / "Let in 5 people from the waitlist." / "Removed @sam-example from the waitlist." / "Suspended @sam-example." / "Reactivated @sam-example." / "Changed the cap from 100 to 120 and let in 7 people." / "Changed the cap from 120 to 100." / "Made @alex-example an admin: See users, Manage the waitlist." / "Changed @alex-example's permissions. Gave: See the audit log. Took away: Manage the waitlist." / "Removed @alex-example as an admin." A deleted person: "a deleted account" in place of "@username" |
| Admin Audit log: sentences added in the build (v0.6) | Reactivated when full: "Reactivated @sid-example. No place was free, so they joined the waitlist." (approved) / code set: "Set a new Scaler access code." (approved) / wrong code: "Entered a wrong Scaler access code (try 2 of 5 this hour)." (build: "(try 2 this hour)"; "of 5" says how close the limit is) / account deleted, with a place: "Deleted their account." (build: "Deleted their own account."; Who already says "a deleted account", so "own" adds nothing) / account deleted from the waitlist: "Left the waitlist, which deleted their account." (approved) / first cap: "Set the cap to 100." (approved) / unknown kind: "Made a change." (approved fallback) |
| Admin: generic failures | In a Dialog or a row: "That didn't work, and nothing was changed. Try again." Permission gone: "You no longer have permission to do this." |
| Privacy page | See "Privacy page text" below |

**Privacy page text (v0.6).** v0.10: add the section "Notifications on your devices" after "Where it's stored", and name devices in the Download and Delete bullets; exact text in 11.13. v0.14: job applications, exact text in 11.15.9. Plain words; "the owner" is the one person who runs FDE Journey. v0.6 replaces the v0.5 draft and the built page's text. Changes from the build, and why:
- Restore history: "removed automatically after a while" becomes 6 hours (Neon `history_retention_seconds` = 21,600 on the production project, read by the lead on 2026-11-26).
- Vercel logs: no number (Hobby's retention isn't published as one); the page says they're kept for a short time on Vercel's schedule, and promises only what the app controls: it never writes notes, links, email addresses or keys to its logs. It no longer says "logs of visits" or implies the logs hold nothing personal: request logs can hold page addresses, which include search text.
- Owner access: says plainly that the owner can reach everything, including notes, and when they would. Approved by the owner as written on 2026-11-26: it is a promise about their own behaviour, so change it only with their approval.
- Added what M4b stores that the v0.5 draft didn't know about: export keys, Scaler access, admin actions about you, and wrong Scaler codes (visible to admins in the audit log).
- "Download" now lists what the file holds; the build said "everything listed above", but the file has no sign-ins, keys or audit entries.
- Items in braces are still to be filled at launch.

> **Privacy**
> Last updated {the date this text goes live}.
>
> **In short**
> - FDE Journey keeps your GitHub profile and the progress you record, so you can track your journey.
> - Nothing is sold, shared or used for ads.
> - Admins see counts and dates, never your notes, links, Weekly notes or email address.
> - You can download or delete your data at any time in Settings.
>
> **What's stored**
> - From GitHub, when you sign in: your name, profile picture, username, email address, and your GitHub account number (it stays the same if you rename your account).
> - What you add: what you mark done and when, your notes and links, your Weekly notes, and which sections you show.
> - Activity: a record of each change you make (which item, what kind of change, and when). It never includes the text of a note.
> - Sign-ins: when each sign-in started and ends, and the browser and internet (IP) address used. These keep you signed in and help stop misuse. They're deleted when the sign-in ends or your account is deleted.
> - Claude export keys, if you create any: a scrambled form of each key (the key itself can't be read back from it), when it was created and when it was last used.
> - Scaler course: whether and when you unlocked it. If you type a wrong access code, that a wrong try happened and when, never what you typed.
> - If you're on the waitlist: when you joined.
> - Admin actions about you: if an admin lets you in, suspends or reactivates you, or makes you an admin, that action and its date are recorded.
>
> **Where it's stored**
> - The database is hosted by Neon, in Singapore.
> - The app runs on Vercel, in Singapore. Vercel keeps server logs of requests to the app for a short time and deletes them on its own schedule. The app never writes your notes, links, email address or keys to these logs.
> - Everything travels over encrypted connections (HTTPS).
>
> **Who can see it**
> - You.
> - Admins, on the admin pages: your name, profile picture and username; whether your account is active, waitlisted or suspended; when you signed up and were last active; how many items you've marked done in each section; and, in the audit log, the admin actions about you and any wrong Scaler access codes you tried. Never your notes, links, Weekly notes or email address.
> - Anyone you give one of your Claude export keys to (for example a Claude session): your ticks, notes, links and section choices, until you revoke the key in Settings.
> - The owner runs FDE Journey and its database, so they can reach everything stored, including notes. They only do that to keep the app running or to fix a problem, and they don't read your notes, links or Weekly notes. (Approved by the owner, 2026-11-26.)
>
> **What isn't done with it**
> - Nothing is sold or shared with anyone.
> - No ads, and no tracking cookies. The only cookie keeps you signed in.
> - No email is sent. Your email address is stored because GitHub shares it, and it isn't used for anything else.
>
> **Download or delete your data**
> - Download: Settings → "Download my data" gives you your GitHub profile details, ticks, notes, links, Weekly notes, section choices and activity history, as a JSON file (a plain text format other apps can read).
> - Delete: Settings → "Delete my account" removes your account, progress, notes, activity, settings, export keys and sign-ins at once. The audit log keeps its entries, but they show "a deleted account" instead of your name.
> - Neon keeps a restore history of the database for 6 hours, so for up to 6 hours after you delete your account it could still be brought back from there. After that, it's gone.
> - On the waitlist: "Leave the waitlist" deletes your account too.
>
> **Questions**
> Open an issue on the project's GitHub page. Issues are public, so don't include your email address or anything private. You don't need to ask before downloading or deleting your data; you can do both yourself in Settings.
> [Open an issue on GitHub ↗]
>
> [Back to FDE Journey]

## 9. Brand (v0.4)

**The mark.** A path that climbs through milestones and ends in a spark, drawn as a lowercase "j" for Journey: the round start node is where the path begins, the bowl is the work, the stem is the climb, and the spark at the top is the goal (it also reads as the dot of the "j" at 16 px). Built on a 32-unit grid: the J is a 4-unit stroke with round caps (`M8 21.5a7 7 0 0 0 14 0V15`), the start node a circle of radius 4 at (8, 19.5), and the spark a four-point star centred at (22, 5.5) with 5-unit arms. The gap between the spark and the stem (2.5 units) keeps them apart at 16 px. The stem sits on whole pixels at 16 and 32 px.

**Files** (each has a `viewBox`, a `<title>`, and no editor metadata)
| File | What | Size |
|---|---|---|
| `web/public/brand/logo-mark.svg` | Colour mark: `#0b7a68` in light, `#3fcfb3` in dark (through `prefers-color-scheme` inside the SVG, which browsers apply to SVGs shown with `<img>`). For places outside the app's CSS: README, social preview, docs | 442 bytes |
| `web/public/brand/logo-mark-mono.svg` | One colour, `currentColor`. The source for the inline React component | 331 bytes |
| `web/app/icon.svg` | App icon and favicon: a `#0b7a68` tile (radius 7 of 32) with the mark in white at 80% size. Next.js turns `app/icon.svg` into `<link rel="icon" type="image/svg+xml" sizes="any">` (checked in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/app-icons.md`) | 420 bytes |

**In the app,** use the mark as an inline SVG component (paths from `logo-mark-mono.svg`, `fill`/`stroke="currentColor"`, `aria-hidden`), coloured with `text-accent` (or `text-brand-accent` on the panel), so the colour tokens and dark mode drive it. Don't load the colour file with `<img>` inside the app.

**Wordmark.** "FDE Journey" in Space Grotesk 600 (`wordmark`), tracking -0.01em, one colour (`ink`, or `brand-ink` on the panel). Never all caps, never in two colours, never set in another font.

**Lockup.** The mark left of the wordmark, centred vertically, gap 10 px. The mark is about 1.5 times the wordmark size: 24/16, 28/18, 32/20.

**Minimum size and clear space.** The bare mark down to 20 px; below that (favicons) use the tile, which is drawn for 16 px. The lockup down to a 14 px wordmark. Keep clear space of a quarter of the mark's height on every side (8 px around a 32 px mark).

**Don't:** recolour it outside the tokens, add shadows or gradients, rotate or stretch it, or put the teal mark on a teal background (use the mono mark in `accent-ink` there).

**Favicon and app icon.**
- `app/icon.svg` is the favicon in current browsers and the app icon tile. It is checked at 16 and 32 px on light and dark tab strips.
- `app/favicon.ico` is still the Next.js default "N" from the scaffold. Replace it with the matching ICO (16, 32 and 48 px, rendered from `icon.svg`) for browsers that only read `.ico`. Otherwise the two disagree.
- Add `app/apple-icon.png`, 180 by 180, full bleed with no rounded corners and no transparency (iOS rounds it), for "Add to Home Screen".
- The lead has candidate files for both and decides whether to add them.
- The installable app (PWA manifest icons) comes later, with that feature. v0.10: M6b adds two notification PNGs in `public/brand/` and may need a manifest for iPhone Home Screen notifications (11.13, open question 2).

## 10. Insights (M5a, v0.8)

Route `/insights`, `<title>` "Insights · FDE Journey". Behind the same gate as every app page; usual app frame. Scope and counting rules are `M5-DESIGN.md` (weeks start Monday in IST, v0.12: in the person's time zone, 10.11; a completion is an item done **now**, in the week of its `done_at`; activity comes from `progress_event`, and up to and including 26 Nov 2026 also from `done_at` (the larger of the two per day); hidden or locked sections are left out everywhere). This section decides how it looks and reads.

**Kinds.** One list, used in the same order everywhere (stack order bottom to top, legend order, "By kind" order). A kind shows only while its section is on; Scaler only once unlocked.

| # | Kind | Ids | Label (legend, table, summaries) | Shown when |
|---|---|---|---|---|
| 1 | Roadmap tasks | `l`, and `lb` from v0.24 (20.5) | "Roadmap tasks" (v0.24: "Roadmap tasks and labs") | Always |
| 2 | Learning resources | `r` | "Learning resources" | Always |
| 3 | Reading | `pp`, `bk` | "Reading" | Reading on |
| 4 | Scaler classes | `s` | "Scaler classes" | Scaler on (so unlocked) |
| 5 | Certification prep | `c` | "Certification prep" | Certifications on |
| 6 | Courses | `cr` | "Courses" | Always |
| 7 | Projects and career | `p`, `k` | "Projects and career"; "Projects" or "Career" when only that one is on | Projects or Career on |

### 10.1 Page layout

Order is the same at every width (and in the DOM):

1. **PageHeader**: `h1` "Insights"; description "How your learning is going, week by week. Weeks run Monday to Sunday in India Standard Time (IST)." (v0.12: "… in your time zone, {zone name}.", 10.11.3); facts **"This week" "Mon 23 Nov – Sun 29 Nov"** (one fact; `formatWeekdayDate` both ends). The fact depends on today, so it streams like Home's facts (Suspense, "–" until ready). The header renders at once.
2. **Banners** (offline etc., as on every page).
3. **At a glance**: three plain tiles, then the streak definition line and, if any section is hidden, the hidden-sections line (10.2 A).
4. **Done per week** card (10.2 B).
4a. v0.15: **In progress** card (12.8).
5. **Active days** card (10.2 C).
6. **Current phase** card (10.2 D) and **This month** card (10.2 E): one row from `xl`.
7. **Certifications** card (10.2 F), only while Certifications is on.

Everything below the header waits for one data load (`M5-DESIGN.md`, Speed), so it sits in **one** Suspense boundary with one skeleton (10.6). Gaps: 12 px between cards and tiles, as elsewhere. Use `MidnightRefresh` (already in the app layout) so "this week" and "today" move on at midnight IST.

| Width | Navigation | Column | At a glance | Cards |
|---|---|---|---|---|
| 320 | Bottom bar | 288 px (card inside 254 px) | 2 columns: "This week" across both, then the two streak tiles | One column. Bar chart columns 21 px, bars 13 px. Heatmap cells 7 px (it shrinks; all 26 weeks stay) |
| 390 | Bottom bar | 358 px (inside 324 px) | As 320 | One column. Bars 16 px; heatmap cells 9.4 px |
| 768 | Bottom bar | 720 px (inside 686 px) | 3 in a row | One column. Bars 34 px; chart plot 200 px tall from here; heatmap at its 520 px cap (cells 15.6 px), left-aligned |
| 1024 | Sidebar | 712 px (inside 678 px) | 3 in a row | As 768 |
| 1280 | Sidebar | 960 px (inside 926 px) | 3 in a row | Done per week and Active days full width (bars 46 px). **Current phase and This month side by side** (`xl:grid-cols-2`, 474 px each, equal height). Certifications full width with its rows in **two columns** (`xl:grid-cols-2 xl:gap-x-6`) |
| 1440, 1920 | Sidebar | 960 px, centred (as 3.4) | As 1280 | As 1280. No right-hand column |

**Why no second page column.** Every page is one 960 px column (3.4); the two charts read best at full width (a 12-bar chart in a 474 px half gets 22 px bars and cramped totals); and two independent stacks would put the cards in a different order on screen than in the DOM. The pairs above fill the only rows that would otherwise leave a half-empty line. Wrapper for the pair: `grid gap-3 xl:grid-cols-2`; when either card is absent, the other spans the row (it can't be: both always render, with their empty text when needed).

```
390 px                                  1280 px (content 960)
+-------------------------------+       +------------------------------------------------+
| Insights               (h1)   |       | Insights                                (h1)   |
| How your learning is going... |       | How your learning is going, week by week. ...  |
| THIS WEEK Mon 23 Nov – Sun 29 |       | THIS WEEK  Mon 23 Nov – Sun 29 Nov             |
| [ 5  done this week · 7 last ]|       | [5 done this week] [3 current streak] [6 long] |
| [ 3 streak ]  [ 6 longest ]   |       | A streak counts the weeks in a row ...         |
| A streak counts the weeks ... |       | +--------------------------------------------+ |
| +---------------------------+ |       | | Done per week                              | |
| | Done per week             | |       | |  ▁ ▃ ▂ ▅ ▇ ▆ ▃ ▅ ▆ ▄ ▇ █ (stacked, totals) | |
| | stacked bars, 12 weeks    | |       | |  key · Show as table                       | |
| | key · Show as table       | |       | +--------------------------------------------+ |
| +---------------------------+ |       | | Active days   LAST 30 DAYS 12 ...          | |
| | Active days  facts        | |       | | [26 x 7 calendar, 520 px]                  | |
| | [26 x 7 calendar]         | |       | +--------------------------------------------+ |
| +---------------------------+ |       | +----------------------+ +-------------------+ |
| | Current phase             | |       | | Current phase        | | This month        | |
| +---------------------------+ |       | +----------------------+ +-------------------+ |
| | This month                | |       | | Certifications: rows in two columns        | |
| +---------------------------+ |       | +--------------------------------------------+ |
| | Certifications            | |       +------------------------------------------------+
+-------------------------------+
```

### 10.2 Blocks: content, empty state, skeleton

Cards use Card and CardHead (section 4): `h2` in `title`, sub line `small` `muted`, body padding `px-4 pb-4`. Numbers in `num` or `num-lg`.

**A. At a glance** (`<section>` with a visually hidden `h2` "This week at a glance").
- Three **plain StatTiles** (StatTile, plain variant, v0.5: a `<div>`, no bar, no hover). The admin Overview's local `Tile` already draws exactly this; move it to `components/` and reuse it. Grid: `grid grid-cols-2 gap-3 md:grid-cols-3`, first tile `col-span-2 md:col-span-1` (the odd-count rule of 5, Home).
  1. **This week**: value "5"; label "done this week · 7 last week". Hidden full reading "5 items done this week, 7 last week". v0.11: with a weekly goal, "5 of 8", a bar and "3 to go" / "Goal met"; without one, a "Set a weekly goal" link (10.10.3).
  2. **Current streak**: value "3"; label "weeks in your current streak" ("week" for 1). Under it, a second `small` `muted` line only when it applies: this week has nothing yet but the streak is alive: "Mark something done this week to keep it going."; streak 0: "Mark something done this week to start one."
  3. **Longest streak**: value "6"; label "weeks in your longest streak" ("week" for 1).
- Under the tiles (`small`, `muted`, `max-w-[34em]`), the **streak definition**, the only place it is defined: "A streak counts the weeks in a row, Monday to Sunday, in which you marked at least one item done. This week joins your streak as soon as you do."
- Then, only when the person has switched sections off (never for a locked Scaler, which they never had): "Hidden sections aren't counted here: Scaler course and Projects." plus the link "Show them in Settings" (`/settings`). List the nav labels, joined with commas and "and". The link is `whitespace-nowrap`, so it moves to the next line whole instead of splitting ("Show them / in Settings" at 1280 px in the build).
- Empty: zeros are fine here (they are numbers, not a chart); the hint lines say what to do.
- Skeleton: three tiles in the same grid, each a 28 by 48 px block and a 14 px line at 75%; then one 14 px line at 80% for the definition. v0.11: the first tile gets a third block, a 14 px line at 60% (10.10.3).

**B. Done per week** (card).
- Head: `h2` "Done per week"; sub "Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart." (v0.11: a longer sub line with a weekly goal, 10.10.4.)
- Body: the bar chart (10.4), its key, the summary sentence and "Show as table" (10.5).
- Empty (no completions of any shown kind in the 12 weeks): no chart, no key, no table. A paragraph (`small`, `muted`): "Nothing marked done in the last 12 weeks. Tick your first item to start your weekly chart." and a link "Go to the Roadmap" (`accent`, underlined, `/roadmap`).
- Skeleton: head blocks (20 px at 33%, 14 px at 66%), then a 160 px (200 px from `md`) area holding 12 bottom-aligned `sunk` bars, 60% of their column wide, at fixed heights (35, 55, 45, 70, 60, 85, 50, 65, 90, 60, 75, 40 % of the area), then a 14 px line at 50% for the key.

**C. Active days** (card).
- Head: `h2` "Active days"; sub "Last 26 weeks. A day is active when you tick or untick an item, or save a note or link."
- Body, in order:
  1. Facts (the existing Facts component): "Last 30 days" "12 active days"; "Last 26 weeks" "48 active days" ("1 active day" for one).
  2. The calendar heatmap (10.4), 12 px below.
  3. Its key (10.4).
  4. While the 26 weeks reach back to 26 Nov 2026 or earlier (until the week of Mon 24 May 2027): the estimate line (`small`, `muted`, `max-w-[34em]`): "Days up to 26 Nov 2026 are estimated from when items were marked done, so they may show less than you did." (26 Nov itself is estimated too: ticks made that morning, before the release, have no events; the back end takes the larger of a day's saves and its completions.)
  5. Summary sentence and "Show as table" (10.5).
- Empty (no activity in the 26 weeks): no facts, chart, key or table. Paragraph: "No activity in the last 26 weeks yet. Each day you tick an item or save a note fills in a square here."
- Skeleton: head blocks; a 14 px line at 60% (facts); one block `aspect-[26/7] w-full max-w-[488px]` with a 32 px left margin (the calendar); a 14 px line at 40% (key).

**D. Current phase** (card).
- Head: `h2` "Current phase"; sub "Phase 2 · RAG and retrieval" (`small`); chip-and-count group: StatusChip from the phase model ("This phase", `now`) and Count "3/9" ("3 of 9 done").
- Body: ProgressBar (full width), then Facts, 12 px below:
  - "Ends": "Tue 15 Dec · 6 days left" / "Tue 15 Dec · last day" (today is the end date).
  - "Projected finish" (only while tasks are left): "Sat 12 Dec · 3 days before it ends" / "Tue 15 Dec · on its last day" / "Fri 18 Dec · 3 days after it ends" ("1 day"); or, with fewer than 2 recent completions, "Not enough recent activity".
  - Under the facts (`small`, `muted`): "At your pace over the last 4 weeks: 6 roadmap tasks done." or, without a projection, "Mark at least 2 roadmap tasks done within 4 weeks to see a projected finish."
  - All tasks done: no "Projected finish" and no pace line; instead "All tasks in this phase are done." (Home's existing words).
- Projection (for the back end; pure function in `lib/insights.ts`): `pace` = roadmap tasks (`l`) done now whose `done_at` falls in the last 28 days including today (IST). Shown only when `pace >= 2`. Days needed = `ceil(remaining × 28 / pace)`; projected date = today + days needed. See 10.9 for the "roadmap tasks only" choice.
- No phase includes today: before the first phase, "The roadmap starts on 24 Nov 2026."; after the last, "The roadmap's last phase ended on 30 Apr 2027." (`small`, `muted`), each followed by the link "Go to the Roadmap". No chip, count or bar.
- Skeleton: head blocks plus a 6 px bar and two 14 px lines.

**E. This month** (card).
- Head: `h2` "This month"; sub "Since 1 Nov" (the 1st of the current IST month).
- Body: a `<dl>` in two equal columns at every width (`grid grid-cols-2 gap-3`). Each pair shows the number first (`num-lg`, `ink`) and the label under it (`small`, `muted`); keep `dt` before `dd` in the DOM and order them visually with `flex flex-col-reverse`.
  - "4" / "items with a note saved" ("1" / "item with a note saved"). Each item counts once a month, however many times it was saved; the back end counts distinct items with a note-saved event since the 1st. Link saves are **not** counted, so the label never says "or link" (lead's decision, 2026-11-26). The Active days card still counts link saves as activity; that's a different measure.
  - "7" / "learning resources finished" (`r` items done now with `done_at` this month).
- In November 2026 only, a line under them (`small`, `muted`): "Notes are counted from 26 Nov 2026, when the app started recording them."
- Both zero: a line under them: "Notes you save and learning resources you finish this month will show here."
- Skeleton: head blocks and two 28 by 32 px blocks with 14 px lines under them.

**F. Certifications** (card; only while Certifications is on).
- Head: `h2` "Certifications"; sub "Prep steps done, in the order to take them."; Count "1/7" (passed of all), as the nav count.
- Body: a `<ul>` in rank order (today's `CERT_ORDER`). Each `<li>`: padding 12 px 16 px, 1 px `line` top border, a grid of:
  1. The name (`body-strong`, wraps) and, on the right, Count "2/4" (prep steps done), or the StatusChip "Passed" (`ok`) once the last step is done. Same chip-and-count rule as Card heads. The name wraps only between words, never inside the exam code: render a trailing "(CODE)" in `<span class="whitespace-nowrap">` (the build broke "(NCA-GENL)" and "(AIP-C01)" at the hyphen at 320 and 1280 px). Keep `[overflow-wrap:anywhere]` as the last resort for a code wider than the column.
  2. A `small` `muted` line: the certification's `date` text exactly as on `/certs` ("December 2026", "After joining a Claude partner company"). **Passed** (lead's decision, 2026-11-26): the same date text, with no days left; the "Passed" chip says the rest. Not "Passed on {date}": the data has no completion date for a certification yet (the last prep step's `done_at` is when it was ticked, not when the exam was passed). Revisit if a pass date is ever stored.
  3. ProgressBar.
  - **Days left**: append " · 35 days left" (" · today", " · date passed") when the back end gives the certification a target date (`targetDate` and `daysLeft`, parsed from the date text; 10.9). Text that names no date ("After joining…") shows alone, and so does a passed certification.
- From `xl` the rows sit in two columns, filled **row by row** in rank order (the default `grid-flow-row`: row 1 is ranks 1 and 2, row 2 is ranks 3 and 4), so reading order and DOM order match. With 13 certifications the last row has one card on the left; that's fine.
- The head's Count is passed of all, so its hidden text reads "1 of 13 passed", not the default "done" (give Count an optional word, for example `word="passed"`).
- Empty: not possible (the section always has 13 certifications (M27)). Zeros are "0/3" with an empty bar, as on Home.
- Skeleton: head blocks and four rows of a 16 px line and a 6 px bar.

### 10.3 Chart colours (new tokens)

Add to `globals.css` like the other tokens (variables in `:root` and the dark block, then `--color-kind-*` and `--color-heat-*` in `@theme inline`, so `fill-kind-roadmap` and `bg-heat-2` work). `kind-roadmap` is the `accent` value in both schemes, so the main kind keeps the brand colour.

| Token | Light | Dark | On `surface` light / dark | On `sunk` light / dark |
|---|---|---|---|---|
| `kind-roadmap` | `#0b7a68` (= `accent`) | `#3fcfb3` (= `accent`) | 5.25 / 8.82 | 4.52 / 8.09 |
| `kind-resources` (blue) | `#2f7ddb` | `#3f86f0` | 4.14 / 4.81 | 3.56 / 4.41 |
| `kind-reading` (orange) | `#923d00` | `#ec742c` | 7.27 / 5.81 | 6.25 / 5.33 |
| `kind-scaler` (violet) | `#61409e` | `#c8ccf4` | 7.68 / 10.96 | 6.61 / 10.05 |
| `kind-certs` (yellow) | `#867d00` | `#e6d14a` | 4.24 / 11.11 | 3.65 / 10.19 |
| `kind-courses` (rose) | `#d64592` | `#c0698a` | 4.10 / 4.60 | 3.53 / 4.22 |
| `kind-projects` (slate) | `#455766` | `#969cbd` | 7.48 / 6.37 | 6.43 / 5.84 |

- Every kind passes 3:1 (WCAG 1.4.11) on the card (`surface`) and on `sunk` (the current-week band behind a bar) in both schemes; lowest 3.53 (light `kind-courses` on `sunk`).
- **Colour-blind check** (computed 2026-11-26; Machado 2009 simulation at full severity for protanopia, deuteranopia and tritanopia, then CIEDE2000 between every pair). Any two kinds can touch in a bar, because a kind with nothing that week leaves no segment, so every pair was checked. Smallest difference across all four kinds of vision: **11.3 light, 10.4 dark** (about 2.3 is a just-noticeable difference; above 10 is clearly different side by side). Typical vision: 12.0 light, 13.4 dark. Hard pairs, for review: light `courses`/`projects` (protan) and `roadmap`/`projects` (deutan), 11.3; dark `reading`/`courses` (tritan), 10.4.
- Seven colours can't all be told apart by name for every reader, so colour is never the only way in: fixed stack order matching the key, 2 px gaps between segments, totals as text, and the table.
- Hue families match across schemes (teal, blue, orange, violet, yellow, rose, slate), so a kind looks like itself in dark mode.

**Heatmap steps.** One teal ramp at the accent's hue, stepped in lightness only, so it reads the same with any colour vision. More activity is darker in light mode and brighter in dark mode.

| Token | Saves that day | Light | Dark | On `surface` light / dark | Against the step below, light / dark |
|---|---|---|---|---|---|
| `heat-0` | None | `#eaefed` (= `sunk`) | `#27332f` (= `line`) | 1.16 / 1.31 (decorative: an empty day) | |
| `heat-1` | 1–2 | `#619d8f` | `#0a7b68` | 3.12 / 3.31 | 2.69 / 2.53 |
| `heat-2` | 3–5 | `#2d8271` | `#14a088` | 4.62 / 5.25 | 1.48 / 1.59 |
| `heat-3` | 6–9 | `#006857` | `#31c5aa` | 6.74 / 7.93 | 1.46 / 1.51 |
| `heat-4` | 10 or more | `#004d3f` | `#90e7d2` | 9.84 / 11.90 | 1.46 / 1.50 |

- Every active step passes 3:1 on the card, so "active" against "not active" is always visible. Fixed thresholds (not relative to the busiest day) keep a square's meaning the same from week to week, and let the key give numbers.
- Other chart pairs (existing tokens): today's outline `ink` on `surface` 16.76 / 14.29; bar baseline `line-strong` on `surface` 3.93 / 3.68; current-week band `sunk` on `surface` 1.16 / 1.10 (decorative; the bold week label carries it).

```css
/* v0.8, add to :root */
--kind-roadmap:#0b7a68; --kind-resources:#2f7ddb; --kind-reading:#923d00; --kind-scaler:#61409e;
--kind-certs:#867d00; --kind-courses:#d64592; --kind-projects:#455766;
--heat-0:#eaefed; --heat-1:#619d8f; --heat-2:#2d8271; --heat-3:#006857; --heat-4:#004d3f;
/* v0.8, add to the dark block */
--kind-roadmap:#3fcfb3; --kind-resources:#3f86f0; --kind-reading:#ec742c; --kind-scaler:#c8ccf4;
--kind-certs:#e6d14a; --kind-courses:#c0698a; --kind-projects:#969cbd;
--heat-0:#27332f; --heat-1:#0a7b68; --heat-2:#14a088; --heat-3:#31c5aa; --heat-4:#90e7d2;
```

### 10.4 The charts

Plain SVG made in a Server Component, no library. **Marks are SVG; every piece of text is HTML** laid over or beside it. Why: an SVG that scales to its box also scales its text, so labels sized for 1280 px would drop below 12 px at 320 px (the type floor, 2.4), and SVG text ignores text-only zoom. HTML labels keep the type scale and reflow.

**Weekly bar chart** (in card B).
```
 (sunk band = this week)                                   ┌──┐
      5     3     0     8     6     9     4     7     6   │ 5│   totals: num, ink (0 in muted)
     ▆▆    ▆▆          ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆   │▆▆│   stacked segments, 2 px gaps
     ▆▆    ▆▆          ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆   │▆▆│
 ────────────────────────────────────────────────────────┴──┴──  baseline, line-strong
      7    14    21    28     5    12    19    26     2    23     Monday's day: num, muted
     Sep                     Oct                    Nov            month where it changes
 ■ Roadmap tasks  ■ Learning resources  ■ Reading  ■ Courses       key, in stack order
 › Show as table
```
- **Weeks:** the current week and the 11 before it, oldest on the left. The current week is partial; that's expected.
- **Plot:** a `relative` box 160 px tall below `md`, 200 px from `md` (`H`), full width of the card's inner column. Inside it, `<svg viewBox="0 0 1200 {H}" preserveAspectRatio="none" width="100%" height="{H}" aria-hidden="true" focusable="false" class="absolute inset-0 block">`. Each week owns a 100-unit column; x stretches with the card and y is in real pixels, so gaps and the baseline stay exact. No `rx` (it would stretch).
- **Current week:** a `fill-sunk` rect behind its column (`x = i×100 + 4`, width 92, full height), its total in `font-semibold`, and its day label in `ink` `font-semibold`. No "now" text in the plot (it doesn't fit 21 px columns); the summary sentence and the table say "this week".
- **Bars:** `x = i×100 + 20`, width 60 (60% of the column: 13 px at 320, 46 px at 1280). Segments from the baseline up in kind order, each `fill="var(--kind-…)"` with `shape-rendering="crispEdges"`, 2 px apart (the background shows through). A segment is at least 3 px tall so one item stays visible.
- **Scale:** top = `max(largest weekly total, 5)`, so a quiet week doesn't look full (v0.11: `max(largest weekly total, goal, 5)` with a weekly goal, plus the dashed goal line and its label gutter, 10.10.4). Usable height `H − 22` (room for the totals). No y-axis labels and **no gridlines**: every bar has its total, and gridlines would only add lines (principle 5, calm and dense).
- **Baseline:** `<line>` across the full width at `y = H − 0.5`, `stroke="var(--line-strong)"`, 1 px, `vector-effect="non-scaling-stroke"`.
- **Totals above each bar:** an `aria-hidden` overlay `absolute inset-0 grid grid-cols-12`; in each column a `relative` box with the total as `type-num text-ink`, `absolute inset-x-0 text-center`, `bottom: {bar height + 4}px`. A week with nothing shows "0" in `muted` just above the baseline.
- **Week labels** under the plot: `grid grid-cols-12 pt-1.5 text-center type-num text-muted`, two lines per column: the day of month of that week's Monday ("23"), then the month ("Nov") only on the first column and on each column whose Monday starts a new month (`&nbsp;` otherwise, so the rows line up). Drop the first column's month when column 2 already has one, so the two don't touch at 320 px.
- **Key** (direct labels don't fit 12 bars): under the week labels, 12 px gap. `<ul aria-label="Colour key" class="flex flex-wrap gap-x-4 gap-y-1.5 type-small text-ink">`; each item a 12 px square (`rounded-[3px]`, the kind's colour) and its label, gap 6 px. Only kinds with at least one completion in the 12 weeks, in stack order, so the first item in the key is the segment on the baseline. Below the key: summary and "Show as table" (10.5).

**Calendar heatmap** (in card C).
```
      Jun        Jul         Aug        Sep         Oct        Nov     months: num, muted
 Mon  ■ ■ □ ■ ■ □ □ ■ ■ ■ □ ■ ■ ■ □ ■ ■ ■ ■ □ ■ ■ ■ ■ ■ ■
      □ ■ □ □ ■ □ ■ ■ □ ■ □ □ ■ ■ □ □ ■ ■ □ □ ■ ■ ■ ■ ■ ■
 Wed  ...                                               ▣ <- today, ink outline
      ...                                               (later days of this week: no square)
 Fri
 Sat
 Sun
 SAVES PER DAY  □ None  ■ 1–2  ■ 3–5  ■ 6–9  ■ 10 or more  ▣ Today
```
- **Grid:** 26 columns (the current week and the 25 before it, oldest left) by 7 rows, **Monday at the top**. Days after today get no square.
- **It shrinks, it doesn't drop weeks.** The SVG scales to its column and all 26 weeks always show; cells are 7.1 px at 320, 9.4 px at 390 and 15.6 px from 768 (the 520 px cap). 7 px is small but still reads as a pattern, and the facts, summary and table carry the numbers. Showing fewer weeks on phones would need a second rendering and a table that disagrees with the chart.
- **Box:** `grid w-full max-w-[520px] grid-cols-[28px_minmax(0,1fr)] gap-x-1`, left-aligned in the card.
  - Row 1, column 2: the month labels, `relative h-[18px]`; each label `absolute type-num text-muted` at `left: {col / 26 × 100}%`, left-aligned. A month's label sits on the first column that contains its 1st. The leftmost column gets its month only when the next label is 3 or more columns away. Three-letter months ("Sep", never "Sept").
  - Row 2, column 1: day labels "Mon", "Wed" and "Fri" for rows 1, 3 and 5. **The calendar sets the height, the labels don't** (corrected after the build review). A `grid-rows-7` column of 13 px labels is at least 91 px tall, taller than the calendar below about 620 px of column width (60 px at 320, 79 px at 390), so the grid row grows, the labels spread over 91 px and drift down: in the build "Wed" sat beside Thursday and "Fri" beside Sunday at 320 px, with about 30 px of empty space under the squares. Instead: the column is `relative` (it stretches to the SVG's height and adds none of its own), and each label is `absolute left-0 -translate-y-1/2 type-num leading-none text-muted whitespace-nowrap` at `top: {(row + 0.5) / 7 × 100}%` (rows 0, 2 and 4: 7.14%, 35.7%, 64.3%). At 320 px a 13 px label overhangs its 8.5 px row by about 2 px each side into the empty rows around it, which is fine; "Mon" may rise 2 px into the month-label row's gap.
  - Row 2, column 2: `<svg viewBox="0 0 312 84" class="block h-auto w-full" aria-hidden="true" focusable="false">`. Each day: `<rect x={c×12+1} y={r×12+1} width="10" height="10" rx="1.5" fill="var(--heat-n)"/>` (12-unit pitch, 2-unit gap).
- **Today:** an extra `<rect x={c×12} y={r×12} width="12" height="12" rx="2" fill="none" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/>`, a ring in the gap around today's square. A shape, not a colour, so it reads in every scheme and colour vision. Today shows even with no saves.
- **Steps:** by saves that day (each `progress_event` row; up to and including 26 Nov 2026, the larger of that and the items whose `done_at` is that day): 0 → `heat-0`, 1–2 → `heat-1`, 3–5 → `heat-2`, 6–9 → `heat-3`, 10 or more → `heat-4`.
- **Key** under the grid, 12 px gap, as for the bar chart: `<ul aria-label="Colour key">` preceded by the `label`-type text "Saves per day", then 12 px squares labelled "None", "1–2", "3–5", "6–9", "10 or more", and "Today" with an outlined square (2 px `ink` ring on `surface`).

**Progress: bars, not rings.** Current phase and each certification use the existing ProgressBar (6 px, `accent` on `sunk`, `aria-hidden`, the Count beside it says the same). Rings would be a new component, need a number inside to be readable, and take more room per row; bars line up in a list and match Home.

### 10.5 Chart accessibility

Each chart block has this structure:
```
<div role="img" aria-label="{name}">  …plot, labels and overlays, all aria-hidden…  </div>
<ul aria-label="Colour key">…</ul>
<p class="sr-only">{summary sentence}</p>
<details> <summary>Show as table</summary> <table>…</table> </details>
```
- **`role="img"`** on the box that holds the SVG and its HTML labels, so the whole picture is one object. Names: "Bar chart of items done per week, last 12 weeks" and "Calendar of active days, last 26 weeks".
- **Summary sentence**, visually hidden, right after the key (so it is read after the name and before the table):
  - Bar chart: "Over the last 12 weeks you marked 38 items done. This week so far: 5; last week: 7. Busiest week: week of Mon 2 Nov, with 9. Most were roadmap tasks (15)." Ties for the busiest week: the most recent. Drop "Most were…" when only one kind is shown.
  - Heatmap: "48 of the last 180 days were active. Last 30 days: 12 active days. Busiest day: Thu 26 Nov, with 14 saves. Today: 3 saves so far." ("Today: no saves yet." for none.) 180 is the number of days in the grid up to today.
- **"Show as table"**: a native `<details>` (no heading inside it, so the v0.2 concern about `<summary>` doesn't apply, and its state needn't be stored). Closed on every load.
  - `<summary>`: `group flex min-h-11 w-fit items-center gap-1.5 rounded-sm type-small font-semibold text-accent`, the Caret (section 4) turning with `group-open:rotate-90` (`motion-safe` transition, as elsewhere), and two spans that swap with `group-open:hidden` / `hidden group-open:inline`: "Show as table" and "Hide table". The hidden span is `display: none`, so the accessible name follows the visible text; the browser announces expanded or collapsed. Shared focus ring.
  - Table: the admin "Sign-ups per week" style (5, Overview): `w-full table-fixed border-collapse`, `<caption class="sr-only">`, `<th scope="col">` in `label` `muted` with a 1 px `line` bottom border, the week as `<th scope="row">` (`type-num font-medium`; its second line "this week" is `type-small font-sans font-normal text-muted`, because inside the mono row header it otherwise inherits JetBrains Mono, as built), rows at least 44 px with 8 px vertical padding when a cell wraps, 1 px `line` dividers, cell padding 8 px (`px-2`; the admin table's `px-3` doesn't fit 320 px), numbers right-aligned in `num`. **Newest week first**, like the admin table.
  - **Done per week table.** (v0.11: with a weekly goal, a "Goal met" column and a longer caption, 10.10.4.) Caption "Items done per week, last 12 weeks, newest first". Columns: **"Week of"** (72 px below `md`, 96 px from `md`: `w-[72px] md:w-24`, so "WEEK OF" and "this week" stay on one line where there's room; below `md` both may wrap to two lines), **"Done"** (56 px, right-aligned), **"By kind"** (the rest, `small`): the non-zero kinds in stack order, "Roadmap tasks 2 · Learning resources 3", or "Nothing done" in `muted`. Each entry is one `inline` span that carries its own trailing separator ("Roadmap tasks 2 ·" then a normal space), so when the column wraps a line never starts with "·".
  - **Active days table.** Caption "Active days per week, last 26 weeks, newest first". Columns: **"Week of"** (as above), **"Active days"** (72 px, right-aligned; its header wraps to two lines), **"Saves by day"** (the rest, `small`): "Mon 3 · Wed 1 · Sat 5", or "No activity" in `muted`. The estimate line (10.2 C) above the summary covers the older rows.
  - At 320 px the free column gets about 110 px and wraps to two or three lines; nothing scrolls sideways.
- **No hover, no tooltips, no focusable marks.** The table gives exact numbers to everyone, so the charts stay pictures. Tab order inside a chart card: "Show as table", then the table's content (no controls).
- **Motion:** the charts never animate, with or without reduced motion: no grow-in, no hover effects. Only the existing ProgressBar width and Caret transitions, already `motion-safe`, and the skeleton pulse.
- **Colour:** see 10.3; the key always has text, the heatmap key has numbers, today is an outline, and the current week is a band plus bold text.

### 10.6 Loading, errors and offline
- **Loading:** the header renders at once (the "This week" fact shows "–"); everything else is one `InsightsSkeleton` (add to `Skeleton.tsx`, using its `Wrapper`, so it gets `aria-busy`, the hidden "Loading" and the 3 s "still loading" line). It draws the blocks of 10.2 in page order at their real sizes, with the `xl` pair side by side and the Certifications card included (it is on for most people; if it turns out off, the page only gets shorter).
- **Page error:** the existing page error card ("This page didn't load." with Try again and Go to Home), from the route group's `error.tsx`.
- **Offline:** the usual warning banner; the page is read-only anyway, so nothing else changes. It shows what loaded last.
- **Signed out:** as every page (to `/login?next=/insights`).

### 10.7 Navigation and the Home link
- **Label** "Insights", **icon** a new `ChartColumnIcon` in `components/icons.tsx` (Lucide "chart-column", ISC licence like the others; nothing in the current set says "chart"). Paths, to be checked against the Lucide source when copied: `M3 3v16a2 2 0 0 0 2 2h16`, `M18 17V9`, `M13 17V5`, `M8 17v-3`. A column chart says "weekly numbers" more plainly than a trend line, and matches the main chart.
- **Sidebar** (from `lg`): the second link of the first group, right after Home, no count, same NavLink look; current on `/insights`. It is not part of `SECTIONS` (that list feeds the bottom bar's first three cells); add it like `SETTINGS_ITEM`, for example an `INSIGHTS_ITEM`, rendered after Home. The owner then has 11 links; the sidebar's existing scroll takes over below about 780 px of window height, and 1280×900 still fits.
- **Phone and tablet:** the bottom bar is unchanged for everyone. In the More sheet, Insights is the **first row**, above the visible sections not in the bar (sidebar order, with Home already in the bar), then the divider, Settings, Admin and the account row. When no section is left for the sheet, Insights is still first, then the divider. Opening the sheet focuses Insights. More takes the current style on `/insights` (add it to `moreIsCurrent`).
- **Home link** (section 5, Home, step 3a). Between the tiles and the NowPanel, at both widths:
  ```
  [chart icon]  This week: 5 done · 3-week streak   Insights →
  ```
  - One link to `/insights`: `flex min-h-11 w-fit max-w-full flex-wrap items-center gap-x-2 rounded-sm type-small` (wraps under itself at 320 px; the whole line is the target). Content: `ChartColumnIcon` 18 px in `accent` (decorative); the text in `ink`, `font-medium`, numbers in `type-num`; then "Insights" in `accent`, underlined, followed by an `aria-hidden` "→". Hover: the text turns `accent`, as the NowPanel links do.
  - Copy: "This week: 5 done · 3-week streak"; "1-week streak"; no streak: "This week: 0 done · no streak yet". v0.11, with a weekly goal: "This week: 5 of 8 done · 3-week streak" (10.10.5). Accessible name is the visible text ("This week: 5 done · 3-week streak Insights"), which says where it goes.
  - Same numbers as the Insights tiles: computed by the same functions in `lib/insights.ts` from the progress rows Home already reads, with the same hidden-section rule. Inside Home's existing Suspense boundary; the Home skeleton gets a 44 px row with a 14 px line at 40% between the tiles and the panel.
  - Why there: the tiles say where you stand overall, this line says how this week is going, and the NowPanel says what's next; it reads in that order, it's a real 44 px target (a link inside the facts row would be 13 px text), and it is above the fold on a 390×844 phone.

### 10.8 Copy

| Where | Copy |
|---|---|
| Nav, `<title>`, `h1` | "Insights"; `<title>` "Insights · FDE Journey" |
| Description | "How your learning is going, week by week. Weeks run Monday to Sunday in India Standard Time (IST)." v0.12: "How your learning is going, week by week. Weeks run Monday to Sunday in your time zone, {zone name}." (10.11.7) |
| Fact | "This week" "Mon 23 Nov – Sun 29 Nov" |
| Tiles | "5" "done this week · 7 last week"; "3" "weeks in your current streak" (1: "week in your current streak"); "6" "weeks in your longest streak"; hints "Mark something done this week to keep it going." / "Mark something done this week to start one." |
| Streak definition (once) | "A streak counts the weeks in a row, Monday to Sunday, in which you marked at least one item done. This week joins your streak as soon as you do." |
| Hidden sections | "Hidden sections aren't counted here: Scaler course and Projects." Link "Show them in Settings" ("Show it in Settings" for one) |
| Done per week | `h2` "Done per week"; sub "Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart."; empty "Nothing marked done in the last 12 weeks. Tick your first item to start your weekly chart." + "Go to the Roadmap" |
| Kind labels | "Roadmap tasks and labs" (v0.24; was "Roadmap tasks"), "Learning resources", "Reading", "Scaler classes", "Certification prep", "Courses", "Projects and career" ("Projects" or "Career" alone) |
| Active days | `h2` "Active days"; sub "Last 26 weeks. A day is active when you tick or untick an item, or save a note or link."; facts "Last 30 days" "12 active days", "Last 26 weeks" "48 active days"; empty "No activity in the last 26 weeks yet. Each day you tick an item or save a note fills in a square here." |
| Estimate line | "Days up to 26 Nov 2026 are estimated from when items were marked done, so they may show less than you did." |
| Heatmap key | "Saves per day": "None", "1–2", "3–5", "6–9", "10 or more", "Today" |
| Chart names (`aria-label`) | "Bar chart of items done per week, last 12 weeks" / "Calendar of active days, last 26 weeks" |
| Summaries (hidden) | See 10.5 |
| Disclosure | "Show as table" / "Hide table" |
| Table captions and columns | "Items done per week, last 12 weeks, newest first": "Week of", "Done", "By kind" ("Nothing done"; current week "this week"). "Active days per week, last 26 weeks, newest first": "Week of", "Active days", "Saves by day" ("No activity") |
| Current phase | `h2` "Current phase"; sub "Phase 2 · RAG and retrieval"; facts "Ends" "Tue 15 Dec · 6 days left" / "· last day"; "Projected finish" "Sat 12 Dec · 3 days before it ends" / "· on its last day" / "Fri 18 Dec · 3 days after it ends" / "Not enough recent activity"; lines "At your pace over the last 4 weeks: 6 roadmap tasks done." / "Mark at least 2 roadmap tasks done within 4 weeks to see a projected finish." / "All tasks in this phase are done."; outside the roadmap "The roadmap starts on 24 Nov 2026." / "The roadmap's last phase ended on 30 Apr 2027." + "Go to the Roadmap" |
| This month | `h2` "This month"; sub "Since 1 Nov"; "items with a note saved" ("item with a note saved"; never "or link": links aren't counted), "learning resources finished" ("learning resource finished"); November 2026 only "Notes are counted from 26 Nov 2026, when the app started recording them."; both zero "Notes you save and learning resources you finish this month will show here." |
| Certifications | `h2` "Certifications"; sub "Prep steps done, in the order to take them."; head count hidden text "1 of 13 passed"; row line: the `/certs` date text; with a target date later: " · 35 days left" / " · today" / " · date passed"; passed: the "Passed" chip and the date text alone (no "Passed on {date}") |
| Home link | "This week: 5 done · 3-week streak" / "1-week streak" / "This week: 0 done · no streak yet"; then "Insights →" |
| Weekly goal (v0.11) | Tile, chart, table, Home link and Settings card: 10.10.9 |
| Time zone (v0.12) | Settings card, Insights description, Settings and privacy texts: 10.11.7 |

Numbers as digits; "1 item", "1 week", "1 day" in the singular. "Saves" is the plain word for activity events: every tick, untick, or note or link save is one save.

### 10.9 Open questions (for the lead)
Questions 1 to 3 were settled by the lead on 2026-11-26, during the M5a build:
1. **Certification days left: settled.** The back end parses the free-text date into `targetDate` (the last day it names: "December 2026" is 31 Dec 2026, "February–March 2027" is 31 Mar 2027) and `daysLeft` (`M5-DESIGN.md`, rule 9). A row shows " · N days left" when `daysLeft` isn't null, the date text alone when it is ("After joining…"), and "Passed" once the last step is done. The original concern stands as a known limit: a month-only date counts down to the month's last day.
2. **Pace for the projection: settled.** Roadmap tasks of the current phase only, as above.
3. **"Notes saved" counts items, not saves: settled.** Each item counts once a month, from its note-saved events (`M5-DESIGN.md`, rule 6); already built.
4. **Week labels** use the IST Monday's date; with personal time zones (M5c, Later; moved out of M5b on 2026-12-06) they'd follow the person's zone. Nothing to do now. v0.12: settled, they follow the person's zone (10.11.3).
5. **"Days left" for an open-ended date (new, build review).** The rule in 1 also counts down to dates that are a floor or a maybe, not a target: "April 2027 or later, when practice exams say ready · 155 days left" reads as a deadline the text itself says isn't one. Suggestion: no days left when the date text contains "or later" (the row shows the text alone, as for "After joining…"). "February–March 2027, after Phase 7, if time allows · 125 days left" is a softer case and can keep its count. The parse rule is the back end's (`M5-DESIGN.md`, rule 9), so this is the lead's call.

### 10.10 Weekly goal (M5b, v0.11)

Scope and rules: the section "M5b: weekly goal" at the end of `M5-DESIGN.md`. In short: an optional whole number of items per week, 1 to 50, off by default, stored as `user_settings.weekly_goal` (null = off). It counts **exactly what the "This week" tile already counts**: items done now whose `done_at` falls in this IST week (Monday start), shown kinds only; unticking an item takes it off. **Streaks don't change**: a streak still counts weeks with at least one completion. The app keeps no goal history, so past weeks are compared with today's goal. Written on 2026-12-06 from the scope and the code; no screens yet. **No new tokens and no new icons**: every colour pair is already in section 2.2 or 10.3, and `CheckIcon` exists.

**Words.** People see "weekly goal", "goal" and "items". Never "target", "quota" or "KPI". The goal is a number of **items**, the same word the tiles and the chart already use.

#### 10.10.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where the card goes | **Third on Settings**: after Sections (and Unlock Scaler course while that shows), **before** Notifications on this device. So the order is Sections, Unlock Scaler course, **Weekly goal**, Notifications on this device, Your data, Claude export keys, Delete account | `M5-DESIGN.md` puts it between Sections and Your data. Both learning preferences (what shows, how much to aim for) then sit together; notifications are per device, and the last three cards are about data |
| Field type | `type="text"` with `inputMode="numeric"`, **not** `type="number"` | A number field changes its value when the mouse wheel scrolls over it, accepts "e", "-" and "1.5", and hands the app an empty value for text it can't read, so the error can't tell "empty" from "not a number". `inputMode="numeric"` still opens the number keypad on phones |
| Button labels | **"Save goal"** and **"Turn off goal"**, not bare "Save" and "Turn off" | The same reason as "Turn off notifications" (11.13): in a screen reader's list of buttons, a bare "Turn off" doesn't say what it turns off, and the page has two cards with on/off actions |
| Turn off asks first | **No** | Nothing is lost: the progress stays and the goal can be set again in a second |
| State shown how | **A chip in the card head**: "On" (`ok`) or "Off" (`neutral`) | The same pattern as the notifications card (11.13). The chip has words, so it isn't colour alone |
| Where results show | **A status line inside the card** (and an error line under the field) | As 11.13: at 390 px the page banners are a screen or more above this card |
| Tile progress bar | The existing **ProgressBar** (6 px, `aria-hidden`), with the tile's **hidden sentence as the text equivalent** | Every bar in the app is drawn this way, with the numbers in text beside it (10.4, "Progress: bars, not rings"). A `role="progressbar"` here would be read as well as the sentence, so a screen reader would hear the same numbers twice. The visible "5 of 8" and "3 to go" carry the meaning, so it is never colour alone |
| Goal line colour | **`muted`, dashed, 2 px, behind the bars** | Behind the bars, it only ever sits on `surface` or `sunk`, so one token passes 3:1 in both schemes (10.10.7). In front, it would cross seven kind colours and need a halo to stay visible. `muted` keeps it a reference line, not a second set of data (principle 5, calm) |
| Goal label | **"Goal 8" in a 56 px gutter at the right of the plot**, only when a goal is set | Inside the plot, any label position can sit on a bar or a total. The gutter costs 2 to 3 px of bar width at 390 px and nothing for people without a goal |
| Home link wording | "This week: 5 of 8 done · 3-week streak", **keeping the built "3-week streak"** rather than the scope's "streak 3" | The no-goal line already says "3-week streak" (10.7). Changing it only when a goal is set would make one line read two ways, and "streak 3" alone doesn't say 3 of what |
| Table, this week | **"Not yet"** instead of "No" while this week is under the goal | The week isn't over; "No" would read as a miss on a Tuesday |

#### 10.10.2 Settings: the "Weekly goal" card

Built like the other Settings cards (`ScalerCodeCard` in `components/settings/SectionSettings.tsx` for the form, `DataCards.tsx` for the body): a `<section id="weekly-goal" aria-labelledby>` with `CARD_STYLES` and `scroll-mt-4` (a fixed id is safe here, unlike the `useId` rule for repeated parts: only Settings renders this card, once), `CardHead` with `title` "Weekly goal" and `chip`, then a `<form noValidate class="grid justify-items-start gap-3 px-4 pb-4">`. The `h2` gets `tabindex="-1"`: it's a focus target (below). The card shows for every active user, the owner included, and renders on the server with the saved goal, so it has no loading state of its own (the page's `CardsSkeleton` covers it).

```
390 px, no goal                           390 px, goal set
+------------------------------------+    +------------------------------------+
| Weekly goal                   OFF  |    | Weekly goal                    ON  |
| Pick how many items you want to    |    | Pick how many items you want to    |
| mark done each week, Monday to     |    | ... (same text)                    |
| Sunday. Every item you tick in a   |    |                                    |
| section you show counts. Missing   |    |                                    |
| the goal never breaks your streak. |    |                                    |
| Items per week               (lbl) |    | Items per week                     |
| A whole number from 1 to 50. (hint)|    | A whole number from 1 to 50.       |
| [      ] [ Save goal ]             |    | [ 8    ] [ Save goal ]             |
| (status line, empty)               |    | [ Turn off goal ]   (wraps at 390) |
+------------------------------------+    | (status line, empty)               |
                                          +------------------------------------+
1280 px: the same card in the 640 px column; field, Save goal and Turn off goal on one row.
```

**Parts, in DOM order:**
1. **Head:** `CardHead`, title "Weekly goal", chip "On" (`ok`) when a goal is saved, "Off" (`neutral`) when not. The chip follows the **saved** value, not what's typed.
2. **Text** (`type-small max-w-[34em] text-muted`, `id` used as the field's first description): "Pick how many items you want to mark done each week, Monday to Sunday. Every item you tick in a section you show counts. Missing the goal never breaks your streak."
3. **Field group** (`grid gap-1.5`, as the Scaler code card):
   - Label "Items per week" (`type-body-strong w-fit`, `htmlFor` the field).
   - Hint "A whole number from 1 to 50." (`type-small text-muted`, its own `id`).
   - A row `flex flex-wrap items-start gap-2`:
     - The field: `<input type="text" inputMode="numeric" autoComplete="off" enterKeyHint="done">`, `type-input h-11 w-24 rounded-md border border-line-strong bg-surface px-3 text-ink` (96 px: a two-digit field shouldn't look like it wants a sentence). `aria-describedby` = text, hint and, when shown, the error. Holds the saved goal, or is empty. No placeholder (it would look like a value, and fails contrast). No `maxLength`: a third digit is answered by the error, not silently dropped.
     - **"Save goal"**: `type="submit"`, `buttonStyles.secondary`. Enter in the field presses it.
     - **"Turn off goal"**: `type="button"`, `buttonStyles.ghost`, **only while a goal is saved**.
   - The error line, when there is one (below).
4. **Status line:** `<p role="status" class="type-small text-ink empty:sr-only">`, **in the DOM from the first render and empty**, filled only after Save or Turn off succeeds. (v0.11.1: `empty:sr-only`, as built, not `empty:hidden`. `display: none` takes a live region out of the accessibility tree, and some screen readers then miss the first message put into it. `sr-only` is absolutely positioned, so the empty line takes no grid row and adds no gap.)

**States**

| State | Chip | Field | Buttons |
|---|---|---|---|
| No goal (default) | "Off" | Empty | "Save goal" |
| Goal set | "On" | The saved number | "Save goal", "Turn off goal" |
| Saving | Unchanged | Disabled | "Save goal" shows `Spinner` and "Saving…", `aria-busy`, full opacity; "Turn off goal" disabled |
| Turning off | Unchanged | Disabled | "Turn off goal" shows `Spinner` and "Turning off…", `aria-busy`; "Save goal" disabled |
| Field error | Unchanged | `aria-invalid="true"`, `border-danger` | Enabled |
| Offline | Unchanged | Enabled (typing does no harm) | Both disabled (`useCanWrite`, the shared rule); the page's offline banner explains |
| Signed out mid-visit | | | A failed action goes through `save.markSignedOut()`, as on the other Settings cards |

**Checks before sending** (the client trims spaces first; the server checks again and has the last word):
- Empty: "Enter a number from 1 to 50."
- Anything that isn't only digits, or is below 1 or above 50 ("0", "51", "8.5", "-3", "eight"): "Enter a whole number from 1 to 50."
- Leading zeros are fine: "08" saves as 8, and the field then shows "8". The card sends the number, not the text (10.10.10).
- Saving the same number again is allowed: it saves and confirms. No special case.

The error shows under the field row: `<p role="alert" class="type-small text-danger">`, referenced by the field's `aria-describedby`. Focus goes to (or stays in) the field. The error clears on the next Save or Turn off, not on every keystroke.

**Results and focus**

| Action | Status line, or error | After | Focus |
|---|---|---|---|
| Save, OK | Status "Saved. Your goal is 8 items a week." ("1 item a week") | Chip "On"; "Turn off goal" appears if it wasn't there | Back on "Save goal" once it's enabled again (after React re-renders, as the Scaler card does for its field) |
| Save, invalid (client or server) | Error "Enter a number from 1 to 50." / "Enter a whole number from 1 to 50." | Unchanged | The field |
| Save, failed | Error "Couldn't save your goal. Check your connection and try again." | Unchanged; the typed value stays | The field |
| Turn off, OK | Status "Weekly goal turned off." | Field emptied; chip "Off"; "Turn off goal" goes | The card's `h2` (the pressed button is gone; focusing the field would open the phone keyboard for nothing) |
| Turn off, failed | Error "Couldn't turn off your goal. It's still 8 items a week. Try again." | Unchanged | Stays on "Turn off goal" |

Both actions refresh Home and Insights (the back end revalidates them), so the next visit shows the new goal; the Settings card itself updates from the action's answer.

**Arriving from Insights** (`/settings#weekly-goal`, 10.10.3): the card must end up in view with its `h2` focused, also when Settings was visited before (Cache Components can keep the page mounted, so a mount effect alone may not run) and when the cards stream in after the navigation (the hash target doesn't exist yet when the browser looks for it). Suggested: in the card, an effect that runs on mount and on `hashchange`, and when the page becomes visible again, checks `location.hash === "#weekly-goal"`, then `scrollIntoView({ block: "start" })` and focuses the `h2` with `preventScroll`. Not the field: arriving with the phone keyboard open would hide the explanation. An end-to-end test covers both arrivals (first visit and a return visit).

v0.11.1, as built: the effect runs on mount (keyed to the pathname) and on `hashchange`, waits a few frames until the address is `/settings` and the card is laid out, then scrolls and focuses. "When the page becomes visible again" means when Next shows a page it kept mounted, and React re-runs the effect then. It does **not** mean the browser's `visibilitychange` event: that fires on every switch back from another browser tab, and would pull the person back to the card each time. No `visibilitychange` listener.

**Known limit (v0.11.1, accepted):** after a full page load of `/settings#weekly-goal` (a reload, or opening the link in a new tab), Next keeps the hash in the address, so a later click on Settings in the menu lands on this card again. This is Next's own behaviour. It's harmless: the card is the place the person last asked for, and the page still scrolls freely. No workaround.

**Page changes elsewhere on Settings**
- PageHeader description: "Choose your sections, weekly goal and notifications, download your data or delete your account."
- Your data card text: "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)."
- Claude export keys card text, first sentence: "An export key lets Claude (the AI assistant) read your progress: ticks, notes, links, section choices and weekly goal." (The Claude export includes `weeklyGoal`, `M5-DESIGN.md`.)
- Delete account: unchanged ("settings" covers it).
- `CardsSkeleton` on Settings: unchanged (it is a stand-in, not a card-for-card copy).

**Privacy page** (change `LAST_UPDATED` in the same commit, the v0.6 rule):
- "What's stored", the "What you add" bullet: "What you add: what you mark done and when, your notes and links, your Weekly notes, which sections you show, and your weekly goal if you set one."
- "Who can see it", the export key bullet: "… your ticks, notes, links, section choices and weekly goal, until you revoke the key in Settings."
- "Download or delete your data", Download: "… ticks, notes, links, Weekly notes, section choices, weekly goal, activity history and the devices you get notifications on …" (the rest unchanged).

#### 10.10.3 Insights: the "This week" tile

The first tile of At a glance (10.2 A). Same `Tile` (plain variant), same place and grid; it gains one row at the bottom, so the skeleton's first tile gets a third block (below).

```
390 px, goal set, under it               goal met                          no goal
+--------------------------------+       +---------------------------+      +---------------------------+
| 5 of 8                (num-lg) |       | 9 of 8                    |      | 5                         |
| done this week · 7 last week   |       | done this week · 7 last…  |      | done this week · 7 last…  |
| ▓▓▓▓▓▓▓▓▓▓▓░░░░░░░   3 to go   |       | ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ ✓ Goal met|      | Set a weekly goal  (link) |
+--------------------------------+       +---------------------------+      +---------------------------+
```

**With a goal:**
1. **Value** (`type-num-lg`): "5" in `ink`, then " of 8" in `muted`, same size, one line (`whitespace-nowrap`). Longest: "50 of 50", about 125 px, inside the 3-across tile from `md` (about 200 px inside at 768, 280 px at 1280). The done number can exceed the goal: "9 of 8".
2. **Label** (`type-small text-muted`), unchanged: "done this week · 7 last week".
3. **Goal row**, 8 px below the label (`mt-1` on top of the tile's 4 px gap): `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`:
   - the existing **ProgressBar** (6 px, `accent` on `sunk`, `aria-hidden`), `percent = min(100, done / goal × 100)`;
   - under the goal: "3 to go" ("1 to go"), `type-small font-medium text-ink`, `whitespace-nowrap`;
   - at or over the goal: `CheckIcon` 16 px (`aria-hidden`, `text-accent`, `flex-none`) and "Goal met", `type-small font-semibold text-accent`, `inline-flex items-center gap-1 whitespace-nowrap`. The bar is full. No other colour change: the words say it.
4. **Hidden sentence** (the tile's `srOnly`, which replaces the number and the label for screen readers): under the goal "5 items done this week, out of your goal of 8: 3 to go. 7 last week."; at or over it "9 items done this week: your goal of 8 is met. 7 last week." ("1 item"). The goal row's visible words are `aria-hidden` too, because the sentence already says them.

**Without a goal** (as today, plus one line):
- Value "5", label "done this week · 7 last week", hidden sentence "5 items done this week, 7 last week" (unchanged).
- Under the label, the link **"Set a weekly goal"** to **`/settings#weekly-goal`**: `type-small font-semibold text-accent underline underline-offset-2`, in a `-my-2.5 flex min-h-11 w-fit items-center` box, so the target is 44 px tall but the tile grows by only about 24 px. Quiet: a text link, no button, no icon, no "New". It shows to everyone without a goal, including someone with nothing done yet.

**Other tiles and lines:** the streak tiles, their hints and the streak definition don't change (streaks don't count the goal). The hidden-sections line doesn't change; it already says hidden sections aren't counted, which covers the goal too.

**Skeleton** (`InsightsSkeleton`): the first tile gets a third block, a 14 px line at 60% (`h-3.5 w-3/5`), under its two blocks. Both states add a row of about 20 to 24 px, so the page doesn't jump when the data arrives. The other two tiles stay as they are.

**Tile heights:** from `md` the three tiles sit in a row and stretch to the tallest (the grid's default), so the streak tiles get some empty space at the bottom. That's fine: their content stays at the top (`content-start`).

#### 10.10.4 Insights: the goal line on "Done per week"

Only when a goal is set **and** the chart shows (at least one completion in the 12 weeks). The empty state (10.2 B) doesn't change.

```
1280 px                                                                    gutter (56 px)
      5     3     0     8     6    11     4     7     6     9     4    5
     ▆▆    ▆▆          ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆   │▆▆│
 ─ ─ ▆▆ ─ ─▆▆─ ─ ─ ─ ─ ▆▆ ─ ─▆▆─ ─ ▆▆─ ─ ─▆▆─ ─ ─▆▆─ ─ ▆▆ ─ ─▆▆─ ─ ─▆▆─ ─│▆▆│─ ─  Goal 8
     ▆▆    ▆▆          ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆    ▆▆   │▆▆│
 ────────────────────────────────────────────────────────────────────┴──┴──
      7    14    21    28     5    12    19    26     2     9    16   23
     Sep                     Oct                    Nov
```
(The dashes run behind the bars: a bar taller than the goal hides the line in its own column.)

- **Scale:** top = `max(largest weekly total, goal, 5)` (was `max(largest weekly total, 5)`). So the line is always inside the plot, and a goal far above every week makes the bars short. That's the honest picture: the bars are measured against the goal.
- **Line position:** `goalY = round(H − goal / top × (H − 22))`, the same formula as a bar's top (usable height `H − 22`, 10.4), so a week that exactly met the goal reaches the line. Rounded to a whole pixel, so the 2 px line stays sharp. Lowest line: 22 px from the top, when the goal is the top of the scale.
- **Drawing order in the SVG:** this week's `sunk` band, then **the goal line**, then the bar segments, then the baseline. The bars cover the line; the line runs across the `sunk` band and the gaps between bars.
- **The line:** `<line x1="0" x2="1200" y1={goalY} y2={goalY} stroke="var(--muted)" stroke-width="2" stroke-dasharray="…" shape-rendering="crispEdges">`, **without** `vector-effect`. With `preserveAspectRatio="none"` only x stretches, so the 2 px width stays exact and the dashes stretch with the card. Dash pattern in viewBox units, per plot: phone plot (below `md`) `30 20`, about 6 by 4 px at 320 px and 11 by 7 px at 600 px; wide plot (from `md`) `15 10`, about 8.5 by 5.5 px at 1024 px and 11.5 by 7.5 px at 1280 px. Both patterns repeat every column (50 and 25 units into 100).
- **Label, in a gutter:** while the line shows, the plot box **and** the week-label row both get `mr-14` (56 px), so the columns stay lined up with their labels. Inside each plot box (the phone one and the wide one; each has its own `goalY`), an `aria-hidden` span: `absolute left-full ml-1.5 -translate-y-1/2 whitespace-nowrap type-small font-semibold text-muted`, `top: {goalY}px`, text **"Goal 8"**. "Goal 50" is about 49 px, so it fits the 50 px left after the 6 px gap. The label may hang a little below the plot when the goal is near the baseline; the gutter's cell in the label row is empty, so nothing collides.
- **Totals over the line:** a total that sits on the line would have dashes through its digits. Wrap each total's number in `<span class="rounded-sm bg-surface px-0.5">` (`bg-sunk` in this week's column), so the line passes behind it. Keep the outer span as it is (`absolute inset-x-0 text-center`).
- **Column sizes with the gutter:**

| Width | Inner card | Plot | Column | Bar |
|---|---|---|---|---|
| 320 | 254 px | 198 px | 16.5 px | 9.9 px |
| 390 | 324 px | 268 px | 22.3 px | 13.4 px (was 16) |
| 768 | 686 px | 630 px | 52.5 px | 31.5 px |
| 1280 | 926 px | 870 px | 72.5 px | 43.5 px (was 46) |

  At 320 px two-digit totals ("12", about 16 px) nearly fill a 16.5 px column. That's accepted: 320 px is the edge case, and two-digit weekly totals were already close to the limit there. Without a goal nothing changes.
- **Week labels below 375 px (v0.11.1):** the labels are `type-num`, 13 px mono, about 7.8 px a digit, so "14" is about 15.6 px. A column with the gutter is `(viewport − 122) / 12` px wide: 16.5 px at 320, which leaves about 1 px between two-digit labels, so they read as one number ("142128", `insights-chart-met-320-light.png`). From 375 px the gap is at least 5.5 px, the same as at 320 px **without** a goal (21.2 px columns), which reads fine. So the rule applies **only with a goal and only below 375 px** (Tailwind `max-[375px]:`, which means `width < 375px`). Without a goal nothing changes at any width.
- **A bar under a high goal can touch the line (accepted, lead, 2026-12-06):** each kind's segment has a minimum drawn height, so with a goal of about 30 or more and many kinds in one week, a bar just under the goal can be drawn up to the line. The tile, summary and table still say the goal wasn't met, and they are what counts.
  - **Which days show:** this week's column, every second column counting back from it (with 12 columns, the 2nd, 4th, …, 12th), **and** any column that carries a month name and whose day is 7 or less (the first Monday of a month, always one digit). A one-digit day next to a two-digit one leaves about 4.8 px, which is enough.
  - **Hidden days** stay in the layout (`invisible`, not `hidden`), so every cell keeps its height and the month row stays lined up.
  - **First column's month:** column 1 always has a month name (unless column 2 starts a month, then it has none: the existing rule). When column 1's day is hidden, its month moves to column 2 at this width, so a month name never sits under an empty day. Column 2 is always shown and is in the same month (if it started a new month, column 1 would have no month name).
  - **Example** (weeks starting 14 Sep to 30 Nov): shown `21 Sep`, `5 Oct`, `19`, `2 Nov`, `16`, `30`; hidden 14, 28, 12, 26, 9, 23.
  - **Build:** `weekLabels()` in `lib/insights-view.ts` adds two fields to `WeekLabel`: `narrowDay: boolean` (true when `(last − i)` is even, or `month !== null && Number(day) <= 7`) and `narrowMonth: string | null` (equal to `month`, except that when index 0 has a month and its `narrowDay` is false, `narrowMonth` is null on index 0 and holds index 0's month on index 1). Indexes here are 0-based; the bullets above count columns from 1. Unit-test the example above; a window starting 21 Sep (index 2 is 5 Oct, a month start on a hidden-by-turn column: shown, so "28 5 12" with "Oct" under 5); a window whose first column is itself a month start (day 1 to 7: shown, month stays); and one where index 1 starts a month (index 0 has no month, nothing moves). In `WeeklyChart`, only while a goal is set: the day span gets `max-[375px]:invisible` when `narrowDay` is false. Where `narrowMonth` differs from `month`, the month line becomes one span holding two: `<span class="max-[375px]:hidden">{month ?? " "}</span><span class="hidden max-[375px]:inline">{narrowMonth ?? " "}</span>` (no-break spaces, as now). `type-num` and the bold current week are unchanged.
  - **Totals at this width:** at 16.5 px a masked two-digit total's background (`px-0.5`, about 19.6 px) is wider than its column and can cut the last digit of a neighbour at the same height. Below 375 px, with a goal, the mask span gets `max-[375px]:px-0`. Two two-digit totals at the same height can still nearly touch at 320 px. That stays accepted (as above): hiding totals would hide data, and the table and summary have every number.
  - **Why not a smaller gutter:** "Goal 50" needs about 49 px in `type-small`; a narrower gutter would need a smaller or shorter label, and a bare "8" beside a chart of totals reads as one more total.
- **Sub line** (with a goal): "Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart. The dashed line is your weekly goal; earlier weeks are compared with today's goal." Without a goal it stays as it is.
- **Key:** unchanged. The line has its own label, and the key is a colour key.
- **Chart name** (`aria-label` on the `role="img"` box), with a goal: "Bar chart of items done per week, last 12 weeks, with a dashed line at your weekly goal of 8".
- **Summary sentence** (hidden), with a goal: a new sentence after "This week so far…": "Your weekly goal is 8: you met it in 4 of these 12 weeks." ("in 1 of these 12 weeks"; none: "you haven't met it in these 12 weeks yet."). This week counts as met once its total reaches the goal. Full example: "Over the last 12 weeks you marked 38 items done. This week so far: 5; last week: 7. Your weekly goal is 8: you met it in 4 of these 12 weeks. Busiest week: week of Mon 2 Nov, with 9. Most were roadmap tasks (15)."

**The table** ("Show as table"), with a goal:
- **Caption:** "Items done per week, last 12 weeks, newest first, with your weekly goal of 8".
- **Columns:** "Week of" | "Done" | **"Goal met"** | "By kind". "Goal met": `w-14 md:w-24` (56 px below `md`, where its header wraps to "GOAL / MET"; 96 px from `md`, where "GOAL MET", about 65 px, fits on one line), left-aligned, `type-small`.
- **Cells:** "Yes" (`ink`, `font-medium`) when the week's total is at least the goal; "No" (`muted`) for a past week under it; **"Not yet"** (`muted`) for this week while it's under the goal. Words, never a colour or an icon alone.
- **Width at 320 px:** "By kind" drops from about 126 px to about 70 px and wraps to more lines. Nothing scrolls sideways; rows just get taller. At 390 it keeps about 140 px.
- **"Not yet" below `md` (v0.11.1, accepted):** in the 56 px column (40 px of text after padding) "Not yet" wraps to "Not / yet". Keep the column at `w-14`. "Not yet" only ever shows in this week's row, and that row is already at least two lines tall ("this week" sits under its date), so the wrap adds no height. It also matches the header's "GOAL / MET" wrap. Widening to 64 px would take 8 px from "By kind", the column that already wraps most (about 62 px left at 320).
- Without a goal the table is as today (three columns).

#### 10.10.5 Home: the Insights link

The line from 10.7, with the goal folded in. Same link, same styles; the numbers in `type-num`.

| Case | Text before "Insights →" |
|---|---|
| No goal (unchanged) | "This week: 5 done · 3-week streak" |
| Goal, under it | "This week: 5 of 8 done · 3-week streak" |
| Goal, met or over | "This week: 9 of 8 done · goal met · 3-week streak" |
| Goal, no streak | "This week: 0 of 8 done · no streak yet" ("1-week streak" for one) |

The accessible name is the visible text, as today. The same numbers as the tile: computed from the same functions, with the goal read from the settings Home already loads. At 390 px the "goal met" line wraps "Insights →" to a second line; that's allowed (10.7). The Home skeleton doesn't change.

#### 10.10.6 Responsive (390 and 1280; light and dark)

| Width | Settings card | This week tile | Chart and table | Home link |
|---|---|---|---|---|
| 320 | 288 px card; field and "Save goal" on one row, "Turn off goal" on the next. The "On" / "Off" chip wraps under the title (the shared card head's 220 px title basis; the same on every Settings card with a chip) | Full width (2 columns); bar about 165 to 200 px | Bars 9.9 px; with a goal, every other week label (below 375 px, 10.10.4); "By kind" about 70 px | Wraps to two or three lines |
| 390 | 358 px card; as 320 (the three controls need about 336 of 326 px) | Full width; bar about 235 to 270 px | Bars 13.4 px; "Goal met" 56 px, "By kind" about 140 px | One line without "goal met", two with it |
| 768 | 640 px column; all three controls on one row | One of three (about 200 px inside); bar about 110 to 145 px | Bars 31.5 px | One line |
| 1280 | As 768, beside the sidebar | One of three (about 280 px inside); bar about 190 to 225 px | Bars 43.5 px; "Goal met" 96 px | One line |

No sideways scrolling anywhere. Light and dark use existing tokens only.

#### 10.10.7 Contrast (pairs from sections 2.2 and 10.3; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| UI | `muted` | `surface` | Goal line on the card | 5.71 | 6.52 |
| UI | `muted` | `sunk` | Goal line across this week's band | 4.91 | 5.98 |
| Text | `muted` | `surface` | "Goal 8" label, card text, hint, "No", "Not yet" | 5.71 | 6.52 |
| Text | `ink` | `surface` | Tile value, "3 to go", "Yes", status line | 16.76 | 14.29 |
| Text | `ink` / `muted` | `sunk` | A total masked in this week's column | 14.42 / 4.91 | 13.11 / 5.98 |
| Text | `accent` | `surface` | "Goal met", "Set a weekly goal" link | 5.25 | 8.82 |
| UI | `accent` | `sunk` | Tile bar fill on its track | 4.52 | 8.09 |
| UI | `accent` | `surface` | Tile bar fill next to the tile | 5.25 | 8.82 |
| Text | `accent` | `accent-soft` | "On" chip | 4.61 | 6.42 |
| Text | `muted` | `sunk` | "Off" chip | 4.91 | 5.98 |
| UI | `line-strong` | `surface` | Field border | 3.93 | 3.68 |
| Text | `danger` | `surface` | Field error; `danger` field border (UI) | 6.57 | 8.11 |

The goal line never needs to stand out against a kind colour: it runs behind the bars. The masks behind totals (`surface`, `sunk`) are the backgrounds they sit on, so they add no pair.

#### 10.10.8 Accessibility (the checklist, applied)

- **Labels:** the field has a visible label ("Items per week") and is described by the card text, the hint and any error. Buttons say what they do ("Save goal", "Turn off goal"). No icon-only controls; `CheckIcon` is `aria-hidden`.
- **Errors:** in words, under the field, `role="alert"`, `aria-invalid` on the field for check errors (not for a connection failure, which isn't the field's fault). Focus goes to the field.
- **Live regions:** one `role="status"` line, present and empty from the first render, filled only after the person acts. Hidden while empty with `sr-only`, never `display: none` (v0.11.1).
- **Focus:** never falls to the page body. Turn off goes to the `h2` (`tabindex="-1"`); after Save, focus returns to "Save goal". Arriving from `/settings#weekly-goal` focuses the `h2`.
- **Keyboard:** a native form; Enter saves; Tab order is field, "Save goal", "Turn off goal". On Insights the "Set a weekly goal" link sits in the tile's reading order; the chart adds no focusable parts.
- **Targets:** field and buttons 44 px; the tile link has a 44 px box (10.10.3).
- **Not colour alone:** the chip has words; the tile says "3 to go" or "Goal met"; the table says "Yes", "No" or "Not yet"; the line is dashed (a shape) and labelled "Goal 8"; the chart's name, summary and table give the goal in words.
- **Screen readers:** the tile's hidden sentence carries the goal, the bar is `aria-hidden` (10.10.1). The chart's goal label is inside the `aria-hidden` plot; the chart's name and summary sentence say the goal instead.
- **Zoom and text size:** the label and totals are HTML, so they follow text-only zoom (10.4). At 200% zoom the settings controls wrap.
- **Reduced motion:** only the existing spinner and the ProgressBar width transition, both `motion-safe`. The line never animates.

#### 10.10.9 Copy

| Where | Copy |
|---|---|
| Settings: PageHeader description | "Choose your sections, weekly goal and notifications, download your data or delete your account." |
| Settings: card | `h2` "Weekly goal"; chip "On" / "Off"; text "Pick how many items you want to mark done each week, Monday to Sunday. Every item you tick in a section you show counts. Missing the goal never breaks your streak." |
| Settings: field | Label "Items per week"; hint "A whole number from 1 to 50." |
| Settings: buttons | "Save goal" (loading "Saving…"); "Turn off goal" (loading "Turning off…"), only while a goal is saved |
| Settings: results | "Saved. Your goal is 8 items a week." ("1 item a week"); "Weekly goal turned off." |
| Settings: errors | Empty "Enter a number from 1 to 50."; invalid (client and server) "Enter a whole number from 1 to 50."; save failed "Couldn't save your goal. Check your connection and try again."; turn off failed "Couldn't turn off your goal. It's still 8 items a week. Try again." |
| Settings: Your data card | "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)." |
| Settings: Claude export keys card | First sentence: "An export key lets Claude (the AI assistant) read your progress: ticks, notes, links, section choices and weekly goal." |
| Privacy page | See 10.10.2, "Privacy page" |
| Insights tile, goal | Value "5 of 8"; label "done this week · 7 last week"; "3 to go" ("1 to go") / "Goal met"; hidden "5 items done this week, out of your goal of 8: 3 to go. 7 last week." / "9 items done this week: your goal of 8 is met. 7 last week." |
| Insights tile, no goal | Link "Set a weekly goal" (to `/settings#weekly-goal`) |
| Chart sub line, goal | "Last 12 weeks. An item counts in the week you marked it done; if you untick it, it leaves the chart. The dashed line is your weekly goal; earlier weeks are compared with today's goal." |
| Chart label | "Goal 8" |
| Chart name, goal | "Bar chart of items done per week, last 12 weeks, with a dashed line at your weekly goal of 8" |
| Chart summary, goal (added sentence) | "Your weekly goal is 8: you met it in 4 of these 12 weeks." / "… in 1 of these 12 weeks." / "Your weekly goal is 8: you haven't met it in these 12 weeks yet." |
| Table, goal | Caption "Items done per week, last 12 weeks, newest first, with your weekly goal of 8"; column "Goal met"; cells "Yes" / "No" / "Not yet" |
| Home link | "This week: 5 of 8 done · 3-week streak" / "This week: 9 of 8 done · goal met · 3-week streak" / "This week: 0 of 8 done · no streak yet"; then "Insights →". No goal: unchanged |

Numbers as digits; "1 item", "1 to go" in the singular. "Items" everywhere, as on the tiles and the chart.

#### 10.10.10 What the back end provides (names from the build in progress, 2026-12-06)

1. **Read:** `getMySettings()` adds `weeklyGoal` (`WeeklyGoal`, a number or `null`, from `lib/weekly-goal.ts`). The Settings page, Insights and Home read it from there (Home and Insights already load the person's settings).
2. **Save:** one Server Action for both buttons, **`setWeeklyGoal(goal)`** in `app/actions/settings.ts`: a whole number from 1 to 50, or `null` to turn it off. It takes a **number**, not text (it refuses even the string "8"), so the card trims the field, checks it with the rules in 10.10.2 and sends `Number(text)`; Turn off sends `null`. Session and active-user checks as every Settings action; upsert of the settings row; no audit row. Returns `{ weeklyGoal }`. Revalidates the whole app (`revalidatePath("/", "layout")`), so Home and Insights pick up the new goal. Error codes the card tells apart: `invalid` (show its message under the field), `signed-out`, `failed`.
3. **Server messages:** the card checks first, so the server's `invalid` message only shows if the two checks ever disagree. There is one message for every bad value: "Enter a whole number from 1 to 50." (`WEEKLY_GOAL_INVALID` in `lib/weekly-goal.ts`).
4. **Insights numbers** (`lib/insights.ts`): `thisWeek` carries `goal`, `toGo` and `met` (`GoalProgress`), and each week has `metGoal` (`boolean | null`, against today's goal). The table's cell is "Yes" when `metGoal` is true, "Not yet" when it is false for the current week, "No" when it is false for a past week, and the column is left out when it is null.
5. **Insights view** (`lib/insights-view.ts`, pure and unit-tested): `scaleMax` takes the goal; the goal line's `y` per plot height; the tile texts (value, "to go" or "Goal met", hidden sentence, link); the sub line, chart name, summary and table caption with the goal.
6. **Home:** `weekGlance` already passes the goal through (`settings.weeklyGoal`); `InsightsLink` takes the goal (or `null`) beside `done` and `streak`.
7. **Exports:** Download my data and the Claude export include `weeklyGoal` (a number or `null`), as `M5-DESIGN.md` says.

#### 10.10.11 Open questions (for the lead)

1. **Wording changes from the scope:** "Save goal" and "Turn off goal" for "Save" and "Turn off"; "3-week streak" for "streak 3" on Home; "Not yet" for this week in the table. Reasons in 10.10.1. Confirmed by the lead (2026-12-06).
2. **Tile bar semantics:** an `aria-hidden` ProgressBar with the hidden sentence, not `role="progressbar"` (10.10.1). The brief allowed either a native `<progress>` or `role="progressbar"`; this follows the rest of the app and avoids reading the numbers twice. Confirmed by the lead (2026-12-06).
3. **"Goal met" on Home** is an addition to the scope's example line. It's one short phrase and matches the tile; drop it if Home should stay a pure count. Kept (lead, 2026-12-06).
4. ~~One server message for a bad goal~~ Settled by the lead (2026-12-06): one message, as built (10.10.10, item 3).
5. ~~Status line `empty:sr-only`~~ Accepted (build review, 2026-12-06; 10.10.2, part 4).
6. ~~No `visibilitychange` listener for the arrival~~ Accepted (build review, 2026-12-06; 10.10.2, "Arriving from Insights").
7. ~~The hash stays after a full load of `/settings#weekly-goal`~~ Accepted as a known limit (build review, 2026-12-06; 10.10.2).
8. ~~Week labels run together at 320 px with a goal~~ Decided: every other week label below 375 px, with a goal only (build review, 2026-12-06; 10.10.4).
9. ~~"Not yet" wraps at 390 px~~ Accepted; the column stays 56 px (build review, 2026-12-06; 10.10.4, "The table").

### 10.11 Personal time zone (M5c, v0.12)

Scope and rules: the section "M5c: personal time zone" at the end of `M5-DESIGN.md`. In short: each person picks an IANA time zone (the "Area/City" names, such as "Europe/London"), stored as `user_settings.time_zone` (null = Asia/Kolkata). Every date about **their own** journey follows it, all together: Home, the sidebar's "days left", Roadmap's "This phase" and "This week" chips, the "New" chip, Notifications' "Today" and "Yesterday", Insights, the weekly goal, the midnight refresh and the date in the download's file name. Scaler class times, Admin pages and content dates an admin picks stay in IST. Nothing changes until the person saves, and the app never switches zones on its own. The whole history is counted in today's zone (no zone history). Written on 2026-12-06 from the scope and the code; no screens yet. **No new tokens and no new icons.**

**Words.** People see "time zone" (two words, never "timezone" or "TZ"), "this device" and the zone's name (below). "UTC" is defined once, in the field's hint. "IANA" never appears in the interface.

#### 10.11.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where the card goes | **Fourth on Settings**: after Weekly goal, **before** Notifications on this device. The order is Sections, Unlock Scaler course (until unlocked), Weekly goal, **Time zone**, Notifications on this device, Your data, Claude export keys, Delete account | The lead's placement. The two journey preferences (how much to aim for, when the week starts) sit together |
| Chip in the card head | **None** | A zone isn't on or off, and the StatusChip variants mean status. The select already shows the saved zone, and the status line names it after a save. A long place ("Rio Gallegos, Argentina") in a chip would wrap the head at 390 px. Calm: one less thing to read |
| Field | A native **`<select>`** with **`<optgroup>`** per region | About 420 options. Phones open their own picker (a wheel on iPhone, a list on Android), desktops get type-to-find. No search box to build, no new dependency |
| Option label | **"{place} ({offset today})"**: "London (UTC+00:00)", "Buenos Aires, Argentina (UTC−03:00)", "India (UTC+05:30)". UTC itself is just "UTC" | Place first, so typing "Lon" on a desktop jumps to London (native selects match the start of the label), and people know their city before their offset. The offset helps tell neighbours apart. The hint says it is today's offset, because daylight saving changes it |
| Where the place comes from | **The zone's id**, not the browser's time-zone names. The last part, underscores as spaces; with three parts, "City, Middle" ("America/Indiana/Knox" is "Knox, Indiana", "America/North_Dakota/Center" is "Center, North Dakota"). Two overrides: **Asia/Kolkata is "India"**, Antarctica/DumontDUrville is "Dumont d'Urville". (The build's `zoneCity` gives the last part only; the label needs this fuller form, 10.11.8) | The browser's names ("United Kingdom Time", "Central European Time", "GST") differ between browsers and versions, so a label made in the browser wouldn't match the server's HTML. Country names would need a data file the app doesn't have. India is the default and every current user is in India; the plan itself calls it "India". It has one zone, so "India" can't be ambiguous |
| The zone's name in sentences | **"{place} ({id})"**: "India (Asia/Kolkata)", "London (Europe/London)". UTC is "UTC" | One form everywhere (status line, device line, Insights). The id is the exact name other apps and the Claude export use, so the person can check it |
| Groups | **"UTC" first, on its own** (an `<option>` before the first group), then one `<optgroup>` per first part of the id (`zoneRegion`), in this order, with these labels: **Africa, Americas, Antarctica, Arctic, Asia, Atlantic Ocean, Australia, Europe, Indian Ocean, Pacific Ocean**. Options sorted by place inside each group | "America", "Atlantic", "Indian" and "Pacific" are the database's words; "Americas", "Atlantic Ocean", "Indian Ocean" and "Pacific Ocean" say what they are. Node's list has one "Arctic" zone (Longyearbyen), which the build keeps; it gets its own group, so the rule stays "the first part of the id" (10.11.9, question 3). UTC first, as the build's `offeredZones()` already orders it; a group holding only "UTC" would add a label that says nothing new |
| Save on change? | **Never.** Only "Save time zone" saves | On a desktop, arrow keys on a closed select change the value at once. Saving on change would save every zone the person stepped past |
| Device suggestion | A line and a text button under the controls; the button **selects** the device's zone in the field and **does not save** | The same pattern as "Use my location" filling an address field: the person sees the choice, with its offset, before it counts. One save path means one set of results and failures. A work laptop set to UTC or a phone abroad can report a zone the person doesn't live in, so it shouldn't take effect on one tap |
| Confirm before saving a change | **No** | Nothing is lost: counts are worked out from the stored times, so choosing the old zone again puts every day and week back. The history line in the card says what a change does |
| Saving the same zone again | Allowed; saves and confirms ("Saved. Your time zone is …") | No special case, as for the weekly goal |
| Where results show | **The status line and the error line in the card** | As 10.10 and 11.13: at 390 px the page banners are screens above this card |

#### 10.11.2 Settings: the "Time zone" card

Built like the Weekly goal card (10.10.2, `components/settings/WeeklyGoalCard.tsx`): a `<section id="time-zone" aria-labelledby>` with `CARD_STYLES` and `scroll-mt-4` (a fixed id is safe: only Settings renders this card, once), `CardHead` with `title` "Time zone" and **no chip**, then a `<form noValidate class="grid justify-items-start gap-3 px-4 pb-4">`. The `h2` gets `tabindex="-1"`: it's the fallback focus target. The card shows for every active user, the owner included, and renders on the server with the saved zone and the list, so it has no loading state of its own (the page's `CardsSkeleton` covers it). Nothing links to `#time-zone` yet, so the card needs no arrival behaviour (Later).

```
390 px, never set, on a device in London        1280 px (the 640 px column), never set, device in India
+------------------------------------+          +----------------------------------------------------------+
| Time zone                          |          | Time zone                                                |
| Your days and weeks start at       |          | Your days and weeks start at midnight in this time zone. |
| midnight in this time zone. Today  |          | Today on Home, the weeks on Insights, your weekly goal   |
| on Home, the weeks on Insights,    |          | and the days left in countdowns all follow it. Scaler    |
| your weekly goal and the days left |          | class times stay in India Standard Time (IST).           |
| in countdowns all follow it.       |          | Past activity is counted in the zone you choose now, so  |
| Scaler class times stay in India   |          | a change can move something you did earlier into the     |
| Standard Time (IST).               |          | next or previous day or week.                            |
| Past activity is counted in the    |          | Time zone                                                |
| zone you choose now, so a change   |          | In brackets: the difference from UTC (the world's        |
| can move something you did earlier |          | reference time) today. In some zones it changes when the |
| into the next or previous day or   |          | clocks go forward or back.                               |
| week.                              |          | [ India (UTC+05:30)          v ] [ Save time zone ]      |
| Time zone                    (lbl) |          | (status line, empty)                                     |
| In brackets: the difference from   |          +----------------------------------------------------------+
| UTC (the world's reference time)   |          (No device line: this device's zone is the saved one.)
| today. In some zones it changes    |
| when the clocks go forward or      |
| back.                       (hint) |
| [ India (UTC+05:30)            v ] |
| [ Save time zone ]                 |
| This device is set to London       |
| (Europe/London). Use this device's |
| time zone             (text button)|
| (status line, empty)               |
+------------------------------------+
```

**Parts, in DOM order:**
1. **Head:** `CardHead`, title "Time zone", no chip.
2. **Text** (`type-small max-w-[34em] text-muted`, its own `id`): "Your days and weeks start at midnight in this time zone. Today on Home, the weeks on Insights, your weekly goal and the days left in countdowns all follow it. Scaler class times stay in India Standard Time (IST)."
3. **History line** (same style, its own `id`, a separate `<p>` so it reads as its own point): "Past activity is counted in the zone you choose now, so a change can move something you did earlier into the next or previous day or week."
4. **Field group** (`grid max-w-full gap-1.5`, as the Weekly goal card):
   - Label "Time zone" (`type-body-strong w-fit`, `htmlFor` the select). The card title and the label are the same words; that's fine, the label is what the select is called in a forms list.
   - Hint (`type-small text-muted max-w-[34em]`, its own `id`): "In brackets: the difference from UTC (the world's reference time) today. In some zones it changes when the clocks go forward or back."
   - A row `flex flex-wrap items-start gap-2`:
     - **The select:** `type-input h-11 min-w-0 flex-[0_1_26rem] rounded-md border border-line-strong bg-surface px-3 text-ink` (the same look as the Content form's selects, `SELECT` in `components/admin/ContentForm.tsx`). Basis 26 rem (416 px), so from 768 px it sits beside the button and below that it takes the whole row and the button wraps under it. 16 px text (`type-input`), so iPhone doesn't zoom in. `aria-describedby` = text, history line, hint and, when shown, the error. Holds the saved zone (Asia/Kolkata when never set). No empty "Choose…" option: there is always a zone.
     - **"Save time zone"**: `type="submit"`, `buttonStyles.secondary`.
   - The error line, when there is one (below).
5. **Device line** (only in the browser, only when it applies; below). Under the controls on purpose: it appears after the page has loaded, and in this place nothing above it moves.
6. **Status line:** `<p role="status" class="type-small max-w-[34em] text-ink empty:sr-only">`, in the DOM from the first render and empty (10.10.2, part 4: `empty:sr-only`, never `empty:hidden`).

**The list.** One `<option value="{id}">` per zone, its text the option label from 10.11.1. Groups and order as in 10.11.1. The server builds the list and the labels once per request (offsets are "today"), and passes them to the card as props; **the browser never rebuilds labels with its own time-zone data**, so the server's HTML and the hydrated page match. The list always contains the saved zone. Old names map to today's (`M5-DESIGN.md`, "Names"): the list shows "Asia/Kolkata", never "Asia/Calcutta" (Node's own list still says Calcutta), and never both.
- **Offsets:** "UTC+05:30", "UTC−03:00", "UTC+00:00", "UTC+13:45": always sign, two-digit hours, colon, two-digit minutes, with a real minus sign (U+2212), which screen readers read as "minus". The zone's offset at the moment the page was made.
- **Examples** (December): "UTC" at the very top; "India (UTC+05:30)" under Asia, between "Hovd" and "Irkutsk" (there is no "Kolkata" option); "London (UTC+00:00)" and "Berlin (UTC+01:00)" under Europe; "New York (UTC−05:00)", "Buenos Aires, Argentina (UTC−03:00)" and "Knox, Indiana (UTC−06:00)" under Americas; "Kathmandu (UTC+05:45)" under Asia; "Chatham (UTC+13:45)" under Pacific Ocean.
- **Longest label:** "Rio Gallegos, Argentina (UTC−03:00)", 35 characters, about 290 px at 16 px. It fits the select at 390 px (326 px inside the card, 10.11.4). At 320 px the closed select cuts the end of long labels; the open list shows them whole.
- **Size:** about 420 options, roughly 20 KB of HTML and the same again in the page data before compression (a few KB after). Acceptable for one Settings page.

**The device line.** Shown when **this device's time zone** (from `Intl.DateTimeFormat().resolvedOptions().timeZone`), mapped to today's name with the same function the server uses, is on the list **and** differs from the saved zone **and** differs from the zone selected in the field right now.
- **"On the list"** means among the option ids the server sent the card, **not** the browser's own `Intl.supportedValuesOf` (browsers' lists differ from the server's). Map the device's name with `canonicalZone` first: Chrome has long reported India as "Asia/Calcutta", and without the mapping every Indian user would be offered their own zone.
- Markup: `<p id class="type-small max-w-[34em] text-muted">This device is set to London (Europe/London). <InlineButton>Use this device's time zone</InlineButton></p>`, using the existing underlined text button with a 44 px tall hit area (`InlineButton` in `components/save/SaveLines.tsx`), `accent`, described by the line (`aria-describedby` = the `<p>`'s text, so a screen reader hears "Use this device's time zone, button, This device is set to London (Europe/London).").
- **Not on the server render.** The server doesn't know the device's zone. Read it once after hydration (`useSyncExternalStore` with a server snapshot of `null`, or a mount effect), so the HTML matches. It isn't watched afterwards: a laptop that changes zone while the page is open shows the new zone on the next visit.
- **No layout jank where it matters:** the line is the last thing before the (empty) status line, so it never moves the text, the select or the Save button. It appears in the first frame after hydration, with no animation, and only pushes down the cards below, which at 390 px are off screen at that moment (the Sections card fills the first screen). Don't reserve empty space for it: most people's device and saved zone match, and they would see a gap.
- **Pressing it:** sets the select to the device's zone, does **not** save, fills the status line with "London (Europe/London) is selected but not saved yet.", and moves focus to "Save time zone". The line then goes (the field now holds the device's zone), and the status line takes its place.
- Hidden when the device's zone isn't on the list (for example "Etc/GMT+5"), or when the browser gives none.

**States**

| State | Select | Save time zone | Device line |
|---|---|---|---|
| Never set (default) | "India (UTC+05:30)" selected | Enabled | As the rule above (shown on a device that isn't in India) |
| Zone saved | The saved zone selected | Enabled | As the rule above |
| A different zone picked, not saved | The picked zone | Enabled | Shown if the device's zone is neither the saved nor the picked one |
| Saving | Disabled | `Spinner` and "Saving…", `aria-busy`, full opacity | Its button disabled |
| Saved | The saved zone (the server's name for it) | Enabled | Goes if the device's zone is now the saved one |
| Save failed (connection) | Unchanged; the picked zone stays | Enabled | Unchanged |
| Not accepted by the server | `aria-invalid="true"`, `border-danger`; the picked zone stays | Enabled | Unchanged |
| Offline | Enabled (picking does no harm) | Disabled (`useCanWrite`, the shared rule); the page's offline banner explains | Its button enabled (it only fills the field) |
| Signed out mid-visit | | A failed save goes through `save.markSignedOut()`, as on the other Settings cards; Save then stays disabled | |

**Clearing messages:** the status line and the error line both clear when the selected zone changes and when a save starts. So "Saved. Your time zone is London…" never sits under a select that shows Tokyo.

**Results and focus**

| Action | Status line, or error | After | Focus |
|---|---|---|---|
| Save, OK | Status "Saved. Your time zone is London (Europe/London)." (the same for a zone that was already saved) | The select shows the server's name for the zone (an old name comes back as today's); the device line updates | Back on "Save time zone" once it's enabled again (after React re-renders, as the Weekly goal card does) |
| Save, not accepted (`invalid`) | Error "That time zone can't be saved. Reload the page to get the current list, then choose again." | The select keeps the picked zone and is marked invalid | The select |
| Save, failed | Error "Couldn't save your time zone. It's still India (Asia/Kolkata). Check your connection and try again." (the **saved** zone's name) | Unchanged; the picked zone stays | "Save time zone", so Enter or Space tries again (the select's value is fine; it's the connection). If the button is disabled (offline), the `h2` |
| Use this device's time zone | Status "London (Europe/London) is selected but not saved yet." | The select holds the device's zone; the device line goes | "Save time zone" |

The error shows under the field row: `<p role="alert" class="type-small max-w-[34em] text-danger">` with a new key per error, so the same words are announced again (as the Weekly goal card). `aria-invalid` only for `invalid`, not for a connection failure, which isn't the field's fault. Focus never drops to the page: a disabled target falls back to the `h2`.

A save revalidates the whole app (the back end), so Home, the sidebar's days left, Roadmap, Insights and Notifications show the new zone's days on the next view, and the midnight refresh waits for the new zone's midnight. The Settings card itself updates from the action's answer.

#### 10.11.3 Page changes elsewhere

**Settings**
- PageHeader description: "Choose your sections, weekly goal, time zone and notifications, download your data or delete your account."
- Your data card text: "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)."
- Claude export keys card text, first sentence: "An export key lets Claude (the AI assistant) read your progress: ticks, notes, links, section choices, weekly goal and time zone." (The Claude export includes `timeZone`, `M5-DESIGN.md`.)
- Delete account: unchanged ("settings" covers it). `CardsSkeleton`: unchanged.
- The download's file name `fde-journey-data-{YYYY-MM-DD}.json` uses today's date in the person's zone. No copy change.

**Insights**
- PageHeader description: "How your learning is going, week by week. Weeks run Monday to Sunday in your time zone, {zone name}." Examples: "… in your time zone, India (Asia/Kolkata)." / "… in your time zone, London (Europe/London)." / "… in your time zone, UTC." `{zone name}` is the sentence form from 10.11.1, the same string the Settings card uses. Never set: India (Asia/Kolkata), as above.
- The "This week" fact ("Mon 23 Nov – Sun 29 Nov"), week labels, the heatmap's days, "Since 1 Nov", the pace and the estimate line ("Days up to 26 Nov 2026 are estimated …") follow the zone with **no copy change** (`M5-DESIGN.md`: the 26 Nov 2026 date stays, read in the person's zone). 10.9, question 4 is settled by this.
- No link from Insights to `#time-zone` in M5c (Later).

**Everywhere else that follows the zone: no copy change.** Home (current phase, This week line, countdowns), the sidebar's "days left", Roadmap's "This phase" and "This week" chips, the "New" chip (11.5), Notifications' "Today", "Yesterday" and "3 days ago" (11.6). The words stay; the day they are counted from changes.

**Stays in IST, with its label:** Scaler's "Next class" ("Today, 09:00 IST"), every Admin page, and the week an admin picks for a reading item (`M5-DESIGN.md`, "What stays in IST"). The export key and device times on Settings ("Key created 26 Nov 2026, 14:05 IST", "Added 5 Dec 2026, 14:05 IST") aren't in the plan's list either way, so they stay as they are for now: still IST, still labelled (10.11.9, question 1).

**Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit, the v0.6 rule). The page says nothing about IST or how dates are worked out today, so there is **nothing to replace**; three bullets gain the time zone, and one gains it in its "never" list:
- "What's stored", the "What you add" bullet: "What you add: what you mark done and when, your notes and links, your Weekly notes, which sections you show, your weekly goal if you set one, and your time zone if you choose one."
- "Who can see it", the admin bullet, last sentence: "Never your notes, links, Weekly notes, time zone or email address." (A time zone hints at where someone lives, and Admin pages don't show it, `M5-DESIGN.md`. The "In short" bullet stays as it is: it summarises.)
- "Who can see it", the export key bullet: "… your ticks, notes, links, section choices, weekly goal and time zone, until you revoke the key in Settings."
- "Download or delete your data", Download: "… ticks, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history and the devices you get notifications on …" (the rest unchanged).
- The owner-access sentence is untouched (owner-approved wording, v0.6).

#### 10.11.4 Responsive (320, 390, 768 and 1280; light and dark)

| Width | Card | Select and button | Device line |
|---|---|---|---|
| 320 | 288 px card, 256 px inside | The select fills the row (256 px); a long label is cut at the end when closed ("Rio Gallegos, Argentina (UTC−0…"); the place stays readable. "Save time zone" on the next row | Wraps to three lines; the text button wraps inside the sentence |
| 390 | 358 px card, 326 px inside | The select fills the row; every label fits. "Save time zone" on the next row (416 + 8 + about 150 px don't fit 326) | Two or three lines |
| 768 | 640 px column, 608 px inside | Select 416 px and "Save time zone" (about 150 px) on one row | One or two lines |
| 1280 | As 768, beside the sidebar | As 768 | As 768 |

No sideways scrolling anywhere: the select has `min-w-0` and shrinks, and nothing has a fixed width larger than 256 px. The card text wraps at `34em`. The open list is the platform's own (picker on phones, a dropdown on desktop), so it needs no width rules. Light and dark use existing tokens; the native select follows the page's `color-scheme`, as the Content form's selects already do.

#### 10.11.5 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `surface` | Select text, status line, label | 16.76 | 14.29 |
| Text | `muted` | `surface` | Card text, history line, hint, device line | 5.71 | 6.52 |
| Text | `accent` | `surface` | "Use this device's time zone" | 5.25 | 8.82 |
| UI | `line-strong` | `surface` | Select border, Save button border | 3.93 | 3.68 |
| Text | `danger` | `surface` | Error line; `danger` select border (UI) | 6.57 | 8.11 |
| UI | `accent` | `surface` | Focus ring on the select and both buttons (inside the card) | 5.25 | 8.82 |

The open option list is drawn by the browser and the system, not by the app.

#### 10.11.6 Accessibility (the checklist, applied)

- **Labels:** the select has a visible label ("Time zone") and is described by the card text, the history line, the hint and any error. Each option's text names the place and the offset. `<optgroup>` labels are read by screen readers (VoiceOver and NVDA say the group as you enter it). Buttons say what they do ("Save time zone", "Use this device's time zone", the latter described by its sentence).
- **Errors:** in words, under the field, `role="alert"`; `aria-invalid` on the select only when the server refused the zone. Focus goes to the select for that, to "Save time zone" for a connection failure.
- **Live regions:** one `role="status"` line, present and empty from the first render, filled only after the person acts (save, or the device button). Hidden while empty with `sr-only`, never `display: none`.
- **Focus:** never falls to the page body. After Save, "Save time zone". After the device button (which then goes away), "Save time zone". A disabled target falls back to the `h2` (`tabindex="-1"`).
- **Keyboard:** a native form and a native select. Typing letters on a focused select finds a place ("Lon" for London), because labels start with the place. Arrow keys only change the field; nothing saves until "Save time zone" (10.11.1). Tab order: select, "Save time zone", "Use this device's time zone".
- **Targets:** select and Save button 44 px tall; the text button has a 44 px tall hit area (`InlineButton`).
- **Not colour alone:** nothing here uses colour to mean something; errors are words, and the invalid select also gets `aria-invalid`.
- **Zoom and text size:** at 200% the select fills the row and the button wraps under it; the device line wraps. The select's text follows text-only zoom (it's `type-input`, in rem).
- **Reduced motion:** only the existing spinner, `motion-safe`. The device line appears without animation.
- **Language:** "UTC" and "IST" are each defined where they first appear on the card. "+05:30" is read with a real minus or plus sign.

#### 10.11.7 Copy

| Where | Copy |
|---|---|
| Settings: PageHeader description | "Choose your sections, weekly goal, time zone and notifications, download your data or delete your account." |
| Settings: card | `h2` "Time zone"; no chip; text "Your days and weeks start at midnight in this time zone. Today on Home, the weeks on Insights, your weekly goal and the days left in countdowns all follow it. Scaler class times stay in India Standard Time (IST)." |
| Settings: history line | "Past activity is counted in the zone you choose now, so a change can move something you did earlier into the next or previous day or week." |
| Settings: field | Label "Time zone"; hint "In brackets: the difference from UTC (the world's reference time) today. In some zones it changes when the clocks go forward or back." |
| Settings: options | "{place} ({offset})": "India (UTC+05:30)", "London (UTC+00:00)", "Buenos Aires, Argentina (UTC−03:00)", "Knox, Indiana (UTC−06:00)"; "UTC" alone |
| Settings: groups | "UTC" first, outside any group; then groups "Africa", "Americas", "Antarctica", "Arctic", "Asia", "Atlantic Ocean", "Australia", "Europe", "Indian Ocean", "Pacific Ocean" |
| Settings: button | "Save time zone" (loading "Saving…") |
| Settings: device line | "This device is set to {zone name}." then the text button "Use this device's time zone" |
| Settings: results | Saved "Saved. Your time zone is {zone name}."; device button "{zone name} is selected but not saved yet." |
| Settings: errors | Not accepted (the server's message) "That time zone can't be saved. Reload the page to get the current list, then choose again."; failed "Couldn't save your time zone. It's still {saved zone name}. Check your connection and try again." |
| Settings: Your data card | "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)." |
| Settings: Claude export keys card | First sentence: "An export key lets Claude (the AI assistant) read your progress: ticks, notes, links, section choices, weekly goal and time zone." |
| Insights: description | "How your learning is going, week by week. Weeks run Monday to Sunday in your time zone, {zone name}." |
| Privacy page | See 10.11.3, "Privacy page" |

`{zone name}` is "{place} ({id})", for example "India (Asia/Kolkata)", "London (Europe/London)"; for UTC, "UTC". `{offset}` is today's, "UTC+05:30" style with a real minus sign.

#### 10.11.8 What the back end provides (names from the build in progress, 2026-12-06)

1. **Read:** `getMySettings()` has `timeZone` (`TimeZone`, an IANA name): the saved zone by today's name, or `"Asia/Kolkata"` when never set or unreadable (`zoneOrDefault`). Every page that works out dates reads it from the settings it already loads (`getMyTimeZone()`).
2. **`lib/time-zone.ts`** (pure, safe in client components): `offeredZones()` (UTC first, then sorted ids), `canonicalZone(name)` (old names to today's, or null), `offeredZoneOrNull(name)`, `zoneRegion(id)` (the group), `zoneCity(id)` (the last part) and `zoneOffsetLabel(id, atMs)` ("UTC+05:30", real minus sign, exactly the format in 10.11.2). Added for the card (pure, unit-tested in `tests/unit/time-zone-card.test.ts`):
   - `zonePlace(id)`: the place from 10.11.1, "City, Middle" for three-part ids, with the two overrides ("India", "Dumont d'Urville"). `zoneCity` alone would give "Center" and "Knox", which say nothing.
   - `zoneName(id)`: the sentence form, "India (Asia/Kolkata)"; "UTC" for UTC.
   - `timeZoneOptions(nowMs)`: `{ utc: { id, label }; groups: { label: string; options: { id: string; label: string }[] }[] }`, groups and order as in 10.11.1, labels "{place} ({offset})" with today's offsets. Built on the server and passed to the card as props.
3. **Save:** `setTimeZone(zone)` in `app/actions/settings.ts` (built): checks with `offeredZoneOrNull`, upserts, no audit row, revalidates; returns `{ timeZone }` (today's name). Error codes the card tells apart: `invalid` (its message under the field), `signed-out`, `failed`.
4. **The `invalid` message** (built: `TIME_ZONE_INVALID` now holds this spec's text): the first build said "Choose a time zone from the list." The card only offers the list, so a refusal means the list changed (a server update) or the server and the page disagree; the person *did* choose from the list, and those words would puzzle them. This spec's text: "That time zone can't be saved. Reload the page to get the current list, then choose again." Change the constant, so the card can show the server's message as the Weekly goal card does (10.11.9, question 8).
5. **Exports:** Download my data and the Claude export include `timeZone` (a name; Asia/Kolkata when never set), as `M5-DESIGN.md` says. The download's file name uses the zone (`myDataFileName`, built).
6. **Insights:** the page description takes `zoneName(settings.timeZone)`.

#### 10.11.9 Open questions (for the lead)

1. **Times on Settings that say "IST":** export key rows ("Key created 26 Nov 2026, 14:05 IST", "Last used today") and "Your devices" ("Added 5 Dec 2026, 14:05 IST") are on the same page as the new card, but the plan lists them neither under "follows the zone" nor "stays in IST". They're labelled, so they aren't wrong, and they're left as they are in this spec. Suggestion for later: show them in the person's zone with its offset ("14:05, UTC+00:00"), so "Last used today" agrees with "today" elsewhere.
2. **Scaler "Next class" says "Today" in IST.** For someone in London at 23:00 on Monday, it's already Tuesday in India, so "Today, 09:00 IST" means their tomorrow (Tuesday 03:30 their time). The plan keeps class times in IST, and the "IST" label makes the time right; only the word "Today" can surprise. Suggestion: leave it for M5c (all current users are in India) and keep the idea under Later.
3. **Group labels and the Arctic group:** "Americas", "Atlantic Ocean", "Indian Ocean" and "Pacific Ocean" instead of the database's "America", "Atlantic", "Indian" and "Pacific"; an "Arctic" group for Longyearbyen, which the brief's list didn't have (the build keeps that zone); and "UTC" as a lone first option rather than a group of its own, matching `offeredZones()`.
4. **"India" for Asia/Kolkata** (not "Kolkata"), the one override besides a spelling fix. It matches the plan's own wording and how people in India name their time. Someone typing "K" in the closed select won't land on it; "I" will.
5. **Insights wording:** the plan says "(India, Asia/Kolkata)"; this spec writes "in your time zone, India (Asia/Kolkata)" so the zone reads the same on Settings and Insights. Same words, different punctuation.
6. **Device button selects, doesn't save** (10.11.1). The plan's "Nothing changes until the person saves" supports it; saving on tap would also be defensible (nothing is lost, and it can be undone). Please confirm.
7. **The visible button text** is "Use this device's time zone", with the zone in the sentence just before it, instead of "Use this device's time zone (London)" or "…: Europe/London". The zone would otherwise be said twice in one line, and a long place ("Rio Gallegos, Argentina") would make the button wrap awkwardly at 320 px. Its screen-reader description still names the zone.
8. **The server's `invalid` message** (10.11.8, item 4): settled in the build, which uses this spec's "That time zone can't be saved. Reload the page to get the current list, then choose again."

## 11. Admin content and notifications (M6a, v0.9)

Scope and rules: `M6-DESIGN.md` v0.1 (ids, storage, validation, the notification model). This section decides how it looks, reads and behaves. Written on 2026-12-05 from the scope and the code; no screens yet. **No new colour tokens**: every pair is already in section 2.2 (11.8). One new icon, `BellIcon` (lucide "bell"), and one optional, `PlusIcon` (lucide "plus").

**Words.** Learners keep today's words: "reading" (papers and books) and "learning resource". Admins see "content" for the three kinds together. Learner copy never says "admin item" or "content item".

### 11.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where the tab goes | **Content**, between Sign-up and Admins | Day-to-day tabs first, then the two about admins themselves (Admins, Audit log) |
| Form: page or panel | **A page**: `/admin/content/new` and `/admin/content/{id}` | About 11 fields and a preview: a panel would be cramped at 320 px and need its own focus trap. A page works with Back, can be linked to, and the tab stays current |
| Unhide | **Yes, back to Draft** | Hiding is then reversible, which keeps the Hide dialog honest. Returning to Draft (not Published) means nothing reappears for everyone without a second, deliberate Publish |
| Publish asks first | **Yes**, a primary Dialog | Publishing notifies every user and can't be taken back, which falls under "nothing is given away by one tap" (section 1). The dialog shows the exact notification text, which doubles as a last check |
| Preview | **Yes**, a static row under the fields | Cheap: it reuses the row's meta builders, needs no request, and catches a wrong "by" or a missing "why" before Publish |
| How learners see admin items | **The same as code items, plus a "New" tag chip** for 14 days after publishing, until the person ticks the item | The notification link lands in a list of up to 18 papers or 13 resources, and the chip shows which row is new. Learners who never open notifications still spot it. Nothing says "added by an admin": that tells a learner nothing useful |
| Notification list | **A page, `/notifications`**, not a popover or a sheet | On phones the entry already sits inside the More sheet, and a sheet opened from a sheet needs a second focus trap, scrim and Back behaviour. A page reuses the Insights and Settings pattern, renders on the server and needs one small client part. Cost: on desktop you leave the page you were on, but every row links somewhere else anyway |
| The bell | A **"Notifications" link** in the sidebar's second group and the More sheet's second group, both above Settings. On phones the **More button carries the badge**; no bottom-bar cell changes | Icon-only controls don't exist in this app (section 7). Without a badge on More, a phone user would never learn there's something new without opening the sheet |
| Type, length, level | **Learning resources only** | Code papers and books have none of these fields, and Reading rows have no place to show them (meta is "{by} · Core or Optional") |
| Kind and task after the first save | **Fixed** | The id is chosen from them (`xp`, `xb`, `xr{phase}-{task}-{n}`) at the first save and is never reused |

### 11.2 The Content tab: place, permission, header

- **Tab order:** Overview, Users, Waitlist, Sign-up, **Content**, Admins, Audit log. In `ADMIN_TABS`, add `{ key: "content", label: "Content", href: "/admin/content", permission: "content.manage" }` after `sign-up`. Someone with only `content.manage` sees one tab, and the Admin link goes to `/admin/content` (the existing `firstAdminHref` rule).
- **Current tab:** Content is current on `/admin/content`, `/admin/content/new` and `/admin/content/{id}` (`currentAdminTab` already matches by prefix).
- **Titles:** "Content · Admin · FDE Journey", "Add content · Admin · FDE Journey", "Edit content · Admin · FDE Journey".
- **Wrapping:** with seven tabs, the owner's tabs wrap to three rows at 390 px (3, 3, 1; 132 px) and four at 320 px. v0.9.1: measured in the build at 390 px, 3, 3, 1 rows and 132 px, as estimated. Accepted: only someone with all seven permissions sees seven tabs, and each row is a 44 px target. No sideways-scrolling tab strip. 320 px is still to be checked.
- **Admins tab:** a new permission checkbox, **"Manage content"**, after "Change the user cap and Scaler code" (the order of `PERMISSIONS`): "Add, edit, publish and hide reading and learning resources."
- **Header:** `AdminHeader` with eyebrow "Admin" and `h1` "Content".
  - v0.9.1: the Content list, add and edit pages don't use the admin privacy line ("Counts and dates only. Notes, links, Weekly notes and email addresses are never shown here."). On a page with a Link field and a column of link hosts, "links are never shown here" reads as false. Their description is **"Papers, books and learning resources added in the app. Learners' own notes and links are never shown here."**
  - `AdminHeader` gets an optional `description` prop (default `ADMIN_PRIVACY_LINE`). The constant goes in `lib/admin-tabs.ts` beside the privacy line, as `CONTENT_HEADER_LINE`. The other admin pages keep the privacy line unchanged.

### 11.3 The list (`/admin/content`)

Order (the same at every width):
1. AdminTabs, AdminHeader, banners.
2. **"Add content"**: a primary button-styled link (`<Link>`, `buttonStyles.primary`, `w-fit`, optional 20 px `PlusIcon`) to `/admin/content/new`. It navigates, so it's a link, not a button.
3. **Toolbar:** two native selects, no search (not in scope; under Later).
   - **Status** (visually hidden label "Show"): "All statuses", "Drafts", "Published", "Hidden". URL `?status=draft|published|hidden`.
   - **Kind** (visually hidden label "Kind"): "All kinds", "Papers", "Books", "Learning resources". URL `?kind=paper|book|resource`.
   - Both use `router.replace` and the live region "{n} items shown" ("1 item shown"; "or more" when another page exists, as on Audit log). `AdminToolbar` takes one select today; it needs a second one, placed like the Toolbar's page filter (v0.7): natural width in the same row; below 360 px the Kind select takes its own full-width row.
   - Hidden when there's nothing at all and no filter is set (the empty state below).
4. **DataTable (from 1280 px) or CardList (below)**, newest added first, 50 at a time, then a secondary "Show 50 more" (focus to the first new row's title link). Caption: "Content, newest added first. 12 shown."

**Columns at 1280** (960 px card, `table-fixed`):

| Column | Width | Cell |
|---|---|---|
| Title | the rest (about 268 px) | `<th scope="row">`. The title as a link to `/admin/content/{id}` (`body-strong`, `accent`, underline offset 2 px, `[overflow-wrap:anywhere]`; it stays in the app, so no "↗"). Under it the link's host, `small` `muted`, plain text, `www.` dropped: "arxiv.org" |
| Kind | 120 | "Paper", "Book" or "Learning resource" |
| Where | 220 | Paper: "Week of 7 Dec" with "Reading" under it. Book: "Books" with "Reading". Resource: the task title (wraps) with "Roadmap · Phase 2, task 3" under it. The second line is `small` `muted`. No ids |
| Status | 112 | StatusChip: **Draft** (`warn`: not finished, nobody sees it), **Published** (`ok`, as "Active" on Users), **Hidden** (`neutral`) |
| Added | 128 | "4 Dec 2026" (`num`), then "by Sam Example" (`small`, `muted`, `[overflow-wrap:anywhere]`); a deleted account reads "by a deleted account". The brief's separate "Added by" column is folded in here: seven columns would leave the title about 130 px |
| Published | 112 | "5 Dec 2026" (`num`), or "–" (`muted`, visually hidden "Not published yet"). A hidden item keeps its published date |

No Actions column: the title opens the edit page, where Publish, Hide and Unhide live, so the list has no per-row dialogs.

**Card (below 1280).** Head: the title link as an `h3` (`body-strong`), the host under it, and the status chip, which wraps under the title when there's no room (the Card head rule). Body: `CardFacts` with "Kind", "Where" (both lines), "Added" and "Published" ("5 Dec 2026" or "Not yet").
- v0.9.1: "Added" uses **two lines, as in the table**: "4 Dec 2026" (`type-num`), then "by Sam Example" (`type-small text-muted [overflow-wrap:anywhere]`) or "by a deleted account". The one-line "5 Dec 2026 · Sam Example" mixed mono and sans and broke the name over two lines in a 160 px column (`content-list-390-*`). Reuse the table's Added cell.

```
390 px                                    1280 px (content column 960 px)
+------------------------------+          TITLE              KIND        WHERE              STATUS     ADDED        PUBLISHED
| [ Add content ]              |          Example Paper on   Paper       Week of 7 Dec      DRAFT      4 Dec 2026   –
| [All statuses v] [All kinds v]          Retrieval                      Reading                       by Sam Ex.
| +--------------------------+ |          arxiv.org
| | Example Paper on   DRAFT | |          ---------------------------------------------------------------------------------
| | Retrieval                | |          Example Guide to   Learning    Embeddings and     PUBLISHED  3 Dec 2026   3 Dec 2026
| | arxiv.org                | |          Evals              resource    vector databases              by Alex Ex.
| | KIND        WHERE        | |          example.com                    Roadmap · Phase 2,
| | Paper       Week of 7 Dec| |                                         task 3
| |             Reading      | |
| | ADDED       PUBLISHED    | |
| | 4 Dec 2026  Not yet      | |
| | by Sam Ex.               | |
| +--------------------------+ |
```

**States**
- **Empty** (nothing added yet): the toolbar is hidden, and EmptyState reads "Nothing added yet. Papers, books and learning resources you add here show up for everyone once you publish them." No button inside: "Add content" is right above it.
- **No matches:** EmptyState "Nothing matches this filter." with a secondary "Show everything" (resets both selects, then focus moves to the Status select).
- **Loading:** AdminTabs and the header at once; skeleton of the button, the toolbar and five 56 px rows (or five 120 px cards).
- **Error:** the page error card. **Offline:** the warning banner; the list stays readable.

### 11.4 Add and edit page (`/admin/content/new`, `/admin/content/{id}`)

An unknown id shows not-found. **One column, at most 640 px wide** (`max-w-[640px]`), left-aligned in the 960 px column, as on Settings: a label and its field must not drift apart on a wide screen. The same layout at every width.

Order:
1. AdminTabs (Content current).
2. A back link "All content" with a leading "←" (`type-small font-semibold text-accent`, `inline-flex min-h-11 items-center gap-1`), to `/admin/content`.
3. AdminHeader: `h1` "Add content" or "Edit content"; the Content line (v0.9.1, 11.2), not the privacy line.
4. **Facts** (edit only): "Status" (the chip), "Added" "4 Dec 2026 · Sam Example", "Published" "5 Dec 2026" or "Not yet", and for a hidden item "Hidden" "6 Dec 2026".
5. Banners (results, offline, failures).
   - v0.9.1, **hidden items only:** the hidden line ("Hidden on 6 Dec 2026. Unhide it …", `type-small text-muted`) comes right after the banners, not above the buttons. That way the reason the fields can't be edited comes before the fields.
6. Card **"What it is"** (`h2`): Kind, then Where.
7. Card **"Details"** (`h2`): the fields.
8. Card **"Preview"** (`h2`).
9. The form error line (only after a failed submit), then the buttons.

**Fields, shared look.** Cards keep 16 px padding; fields sit in a `grid gap-5`. Label `body-strong`; hint `small` `muted` under the label and above the field, so it's read before typing. Text fields and selects: `type-input h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-ink`; the textarea `min-h-[120px] resize-y py-2.5`. Each field's `aria-describedby` lists its hint, then its error or warning. Error: border `danger`, message under the field in `small` `danger`, `aria-invalid="true"`. Selects are always `w-full` (with `max-w-full`): a native select sizes to its longest option, and a long task title would push a 320 px page sideways.

**Radio rows** (Kind, Core or optional). A `<fieldset>` with a `<legend>` (`body-strong`). Each option is a row like the Admins permission checkboxes: grid `[44px] [1fr]`, a real `<input type="radio">` drawn with `appearance: none` (20 px circle, 2 px `line-strong` border; checked: `accent` border and a 10 px `accent` dot) centred in a 44 by 44 px cell, then the label (`body-strong`) and a description (`small`, `muted`, linked with `aria-describedby`). The whole label is clickable. Focus: the shared ring around the 20 px circle. Arrow keys move between options (native). In forced-colours mode draw the dot with a real background in `CanvasText` and keep the border.

**Card "What it is"**
- **Kind** (new items only), legend "Kind", no default (a wrong default is how a paper ends up under a roadmap task):
  - "Paper": "A research paper, shown on Reading in its week."
  - "Book": "Shown on Reading, after the other books."
  - "Learning resource": "Shown under a roadmap task, after its other resources."
- **Where**, which appears once a kind is chosen (before that: "Choose a kind first." in `small` `muted`):
  - **Paper: "Week".** Hint "The Monday its reading week starts. Papers show in week order." A native select, not a date field: a date picker lets you pick a Tuesday, and Safari on iPhone ignores `step="7"`. Options: "Choose a week" (empty value), then every Monday from **Mon 23 Nov 2026** (the roadmap's first week) to 26 weeks after the later of this week and the roadmap's last week (Mon 26 Apr 2027), oldest first. Labels: "Mon 7 Dec 2026 · 2 papers", "Mon 28 Dec 2026 · 1 paper", "Mon 15 Feb 2027" (no papers yet), with " · this week" on the current IST week. The count is code papers plus published admin papers, not counting this one, so a second paper in a week is a choice, not an accident. An item saved with a week outside the range keeps that week as an extra option.
  - **Book:** no field. One `small` `muted` line: "Books show on Reading, after the existing books."
  - **Learning resource: "Roadmap task".** A native select with an empty first option, "Choose a task", then one `<optgroup label="Phase 2 · RAG and retrieval">` per phase in roadmap order, each with options "2.3 · {task title}" (phase.task, then the title). Under it, once a task is chosen, a context line (`small`, `muted`, in the select's `aria-describedby`): "This task has 11 learning resources, 4 of them core. This one becomes number 12." or "This task has no learning resources yet. This one starts its list." Counts are code plus published admin resources.
    - v0.9.1, as built and agreed: with no core resources the clause goes ("This task has 5 learning resources. This one becomes number 6."). With one resource: "This task has 1 learning resource, and it's core." or "This task has 1 learning resource.", then "This one becomes number 2."
- **After the first save**, Kind and Where (for resources, the task) are shown as text, not controls: "Kind" "Learning resource"; "Roadmap task" "Phase 2, task 3: Embeddings and vector databases", with the line "Kind and task can't change after the first save. To move it, hide it and add a new one." A paper's week stays editable (it doesn't set the id).

**Card "Details"**, in this order:
1. **"Title"**. Hint "Up to 200 characters." Text field.
2. **"Link"**. Hint "Starts with https://. Tracking parts such as utm_source are removed when you save." `type="url"`, `inputmode="url"`, `autocomplete="off"`, `spellcheck="false"`, placeholder "https://…". Then the duplicate warning (below), when there is one.
3. **"By"**. Hint by kind: paper "Authors and year, for example “Example and Sample, 2024”."; book "Author or publisher, for example “Sam Example”."; resource "Who made it, for example “Example Labs”."; before a kind is chosen "Who made it." (v0.9.1, as built). Up to 120 characters.
4. **Learning resources only**, three fields in one row from `md` (`grid gap-4 md:grid-cols-3`), stacked below:
   - **"Type"**: "Choose a type", "Video", "Article", "Docs", "Course", "Interactive".
   - **"Length"**: hint "For example 25 min, 2 h or 12 lessons." Up to 40 characters (proposal; the scope sets no limit).
   - **"Level"**: "Choose a level", "Beginner", "Intermediate" (the two levels code resources use).
5. **"Core or optional"** (radio rows), "Optional" checked by default:
   - "Optional": paper or book "Worth reading if there's time."; resource "Useful, but not needed to finish the task."
   - "Core": paper or book "One of the main readings. Shows “Core” after the author."; resource "Essential for its task. It counts in the task's core resources, so learners are asked to finish it before ticking the task."
6. **"Why it's worth it"**. Hint "One or two sentences, shown under the title." Textarea. Under it a counter, "212 of 600 characters" (`type-num`, `muted`; `danger` when over), in the field's `aria-describedby` and not a live region, so it isn't read on every keystroke.

**When fields are checked**
- **Save draft** needs what the table itself requires (`content_item` checks, as drafted by the back end on 2026-12-05): the kind, the week (papers) or the task (resources), the title and an https link; for resources also the type and level. "By", "Why it's worth it" and the length may be empty in a draft. Any field that holds text must pass its rule.
- **Publish** also needs "By", "Why it's worth it" and, for resources, the length: every code item has them, and an empty why line would look broken on Reading. This needs a publish-time check on the server (open question 3). Core or optional always has a value.
- Format and length rules show on blur when the field isn't empty. "Required" shows only on submit.
- **On a failed submit** nothing is saved. Focus moves to the first field with an error, and a line above the buttons (`small`, `danger`, `role="alert"`) reads "Fix the 2 problems above, then publish again." ("1 problem"; "save again" after Save draft). Errors the server sends back go to the same fields with the same words.

**Validation messages** (exact copy). Aligned with the messages already in `lib/content-items.ts` (`validateDraft`, `cleanUrl`), so the client and the server say the same thing. The client adds the measured length ("This has 214.") because it has the text. Messages marked "spec" are new and need adding on the server for Publish.

| Field | Problem | Message |
|---|---|---|
| Kind | Not chosen | "Choose paper, book or learning resource." |
| Week | Not chosen, or not a Monday (the select can't produce one; server only) | "Choose the Monday of the reading week." |
| Roadmap task | Not chosen, or not on the roadmap (server only) | "Choose the roadmap task it belongs to." |
| Title | Empty | "Add a title." |
| Title | Over 200 | "Titles can be up to 200 characters. This has 214." |
| Link | Empty | "Add the link." |
| Link | Not https, or not a link | "Use a link that starts with https://" |
| Link | Over 2,000 | "Links can be up to 2,000 characters." |
| Link | Holds a user name or password | "Links can't include a user name or password." |
| By | Over 120 | "“By” can be up to 120 characters. This has 131." |
| By | Empty, on Publish (spec) | Paper "Add the authors and year." / book "Add the author or publisher." / resource "Add who made it." |
| Type | Not chosen | "Choose the type: video, article, docs, course or interactive." |
| Level | Not chosen | "Choose the level: beginner or intermediate." |
| Length | Over 40 | "The length can be up to 40 characters." |
| Length | Empty, on Publish (spec) | "Add the length, such as 25 min." |
| Why it's worth it | Over 600 | "“Why it's worth it” can be up to 600 characters. This has 640." |
| Why it's worth it | Empty, on Publish (spec) | "Add a sentence on why it's worth it." |

**Duplicate-link warning** (never blocks saving)
- **When:** the link, normalised, matches a code item or another draft or published item. Hidden items and the item itself don't count. Normalised means tracking parts removed, host in lower case, no `www.`, no trailing slash, no `#…` part. Checked when the link field loses focus (a read-only lookup) and again with each save's result.
- **Look:** a line under the link field in `small` `warn` (5.67:1 light, 9.24:1 dark on `surface`), with no `aria-invalid` and no red border, because nothing is wrong. It's in the field's `aria-describedby`, and its container is `role="status"`, so it's announced once when it appears.
- **Copy:** "This link is already in the app: “{title}”, {where}. You can still save it." {where} is "on Reading, week of 7 Dec", "on Reading, in Books", "under “{task title}” on the Roadmap", "on Courses & badges" (v0.9.1, as built: a code course can share a link) or "in Content, as a draft". When there are several: "… “{title}”, {where}, and 1 more place. You can still save it." ("2 more places").
- It clears when the link changes.

**Tracking parts.** When a save removes tracking parts, the field shows the cleaned link, and the result banner adds a sentence: "Removed tracking parts from the link: utm_source, utm_medium."

**Card "Preview"**
- Sub line: "How it will look in Research papers, on Reading." / "How it will look in Books, on Reading." / "How it will look under “{task title}”, as learning resource 12." Before a kind is chosen, the body reads "Choose a kind to see a preview." (`small`, `muted`).
- **Body:** the row as learners will see it, built from the same pieces and the same meta builders as the real row (the Reading meta and `resourceMeta`), so the two can't drift:
  - index ("Week of 7 Dec" for papers, "12." for resources);
  - title in link style with "↗";
  - meta: "{by} · Core" for papers and books, "{by} · {type} · {length} · {level}" for resources;
  - the why line;
  - the row chips: "New", then "Core" (resources);
  - a resource sits inside the `sunk` list box, as in a real ResourceList.
- **Static:** the tick box is a drawn 20 px box (a `<span>`), there's no NoteButton, and the title is a `<span>`, not a link. The preview has no focusable parts and is `aria-hidden="true"`, because everything in it is already in the labelled fields.
- Empty fields show as "Title", "By" and so on in `muted`, so the shape is visible from the start. It updates as you type, with no request.

**Buttons**, by status. Below `md`: stacked, full width, in DOM order, with Hide 8 px further down. From `md`: one row, left-aligned, gap 8 px, Hide pushed to the right (`md:ml-auto`).

| Status | Buttons (DOM order) | Fields |
|---|---|---|
| New | "Publish" (primary), "Save draft" (secondary) | Editable |
| Draft | "Publish" (primary), "Save draft" (secondary), "Hide" (`danger-secondary`) | Editable |
| Published | "Save changes" (primary, disabled until a field changes, as "Save cap"), "Hide" (`danger-secondary`) | Editable; saving changes it for everyone at once, with no new notification |
| Hidden | "Unhide" (secondary) | Read-only (the NoteEditor read-only look: `sunk`, full-contrast text, `readonly`, not `disabled`), with the line "Hidden on 6 Dec 2026. Unhide it to make it a draft again, then publish it when it's ready." (placed under the banners, item 5) |

**Hidden item, read-only** (v0.9.1, agreed deviation: the build uses read-only text fields throughout)
- Kind and the task are plain text, as on any saved item. Every other field is an `<input readonly>` or `<textarea readonly>` with the read-only look above, still focusable and still labelled.
- The selects (Week, Type, Level) and the Core or optional radios become read-only text fields holding the chosen option's label: "Article", "Intermediate", "Core".
- **Week** shows the date only, "Mon 7 Dec 2026", without the picker's " · 2 papers" or " · this week" (those help with choosing, and nothing can be chosen here). Use `formatWeekdayDate(week)` plus the year, not the option label.
- The "212 of 600 characters" counter is left out, because nothing can be typed. The hints stay, so the fields read the same as on the other statuses.

Publish on a draft with unsaved edits saves them and publishes in one step. Loading labels: "Publishing…", "Saving…", "Hiding…", "Unhiding…". Offline: every button is disabled, and the fields stay editable.

**Dialogs**
- **Publish** (primary; focus starts on "Publish"):
  - Title: "Publish “{title}”?"
  - Body, paper or book: "Everyone sees it on Reading and gets a notification: “New reading: {title}”."
  - Body, resource: "Everyone sees it under “{task title}” on the Roadmap and gets a notification: “New resource for {task title}: {title}”." A core resource adds: " It's core, so it counts in that task's core resources."
  - v0.9.1, polish: **the notification on its own line.** With a long task title the one-paragraph body ran to six lines at 390 px and used the task title twice, so the "last check" was hard to read (`content-publish-dialog-*`). The body (a ReactNode; `ConfirmDialog` already takes one) becomes:
    1. `<p>`: "Everyone sees it on Reading and gets this notification:" or "Everyone sees it under “{task title}” on the Roadmap and gets this notification:".
    2. `<p class="mt-2 rounded-md bg-sunk px-3 py-2 type-body-strong text-ink [overflow-wrap:anywhere]">`: the notification sentence exactly as the list will show it, without quotes: "New reading: {title}" or "New resource for {task title}: {title}". Contrast: `ink` on `sunk`, 14.42 light, 13.11 dark.
    3. Core resources only, `<p class="mt-2">`: "It's core, so it counts in that task's core resources."
    The whole body stays in the Dialog's `aria-describedby`, so a screen reader reads all three parts.
  - Buttons: "Cancel" / "Publish" (loading "Publishing…").
  - Field errors found on Publish never open the dialog: the form shows them first.
- **Hide** (destructive; `danger` confirm, focus starts on Cancel):
  - Published item: "Hide “{title}”?" / "It disappears for everyone. Saved progress is kept." / "Cancel", "Hide" (loading "Hiding…").
  - Draft: the same title, with the body "Learners can't see drafts, so nothing changes for them. You can unhide it later." (v0.9.1. It replaces "Nobody else has seen it.", which is wrong twice: other admins with `content.manage` see drafts in the list, and a draft may be a published item that was hidden and unhidden.)
- **Unhide** is one tap (it only makes a draft, which learners don't see), so it has no dialog.

**Results and focus** (banners are `role="status"`)

| Action | Banner | Focus afterwards |
|---|---|---|
| Save draft, new item | "Draft saved. Learners won't see it until you publish." The page moves to `/admin/content/{id}` with `router.replace`, so Back goes to the list, not an empty form | The `h1` |
| Save draft, existing | The same banner | Stays on "Save draft" |
| Publish | "Published. Everyone can see “{title}” now, and it's in their notifications." | The `h1` (Publish is gone) |
| Save changes | "Changes saved. Everyone sees them now." | The `h1` (the button is disabled again) |
| Hide | "“{title}” is hidden. Saved progress is kept." | "Unhide" |
| Unhide | "“{title}” is a draft again. Publish it when it's ready." | "Publish" |
| Save refused, someone saved it in another tab (v0.10.2) | No banner: the server's message above the buttons (`role="alert"`) and "Load their version" (see below) | Stays on the button pressed; after Publish, back on "Publish" |
| Load their version (v0.10.2) | "Loaded their version. Your edits were discarded." | The `h1` |
| Any failure | In a Dialog, or as the error banner: "That didn't work, and nothing was changed. Try again." Permission gone: "You no longer have permission to do this." | The Dialog rule; otherwise stays on the button pressed |

**Someone saved it in another tab** (v0.10.2; replaces M6a's "the last save wins")
- **When:** Save draft, Save changes, or Publish on a draft with unsaved edits, after someone saved, published, hid or unhid the item since this page got its copy. The page sends the item's `updatedAt` as it last had it: as loaded, or as returned by this page's own last save, publish, hide or unhide. So a page's own second save never counts as stale. Nothing is saved.
- **Where and look:** the form error line's place (item 9), above the buttons. The message in `small` `danger` with `role="alert"`. It's announced again if the same refusal comes back. Under it, a secondary button "Load their version", described by the message (`aria-describedby`); full width below `md`, auto width from `md`. Any result banner and field errors are cleared. No new contrast pairs: it's the form error line's pair.
- **The typed values stay** in the fields, still editable, until "Load their version" is pressed, so they can be copied first. Save and Publish stay enabled; pressing them again gets the same answer.
- **Any other refresh while the message shows** (the midnight refresh, say) updates the facts, status and buttons but keeps the typed values, the message and the `updatedAt` the page had, so the next save is refused again rather than overwriting the other tab's edit.
- **A refresh that brings the version the page already has** (its own save's refresh landing late, or the midnight refresh, with no message showing) keeps anything typed since: nothing changed on the server. A newer version (another tab's save, "Load their version") replaces the values as above. (Added 2026-12-09: a late refresh used to overwrite text typed just after a save.)
- **Focus:** Save: it stays on the button pressed, or on the field after Enter. Publish: the dialog closes, because the way out is in the form, and focus goes back to "Publish". It never moves to "Load their version", so a second Enter can't throw the edits away.
- **"Load their version":** refreshes the page. The fields, facts, status and buttons are replaced by the saved item, and the message and any duplicate warning go. The banner reads "Loaded their version. Your edits were discarded.", and focus moves to the `h1` because the button is gone. If the refresh doesn't bring the item, the error banner reads "That didn't work, and nothing was changed. Try again.", the edits stay, and focus goes back to the button if it had fallen to the page. It's disabled offline, like every other button. Loading label "Loading…".
- **Not guarded:** Publish with no unsaved edits, Hide and Unhide send no `updatedAt`. They act on the item as it's saved now, and the page then shows that item.

Leaving the page with unsaved changes gives no warning (Later).

```
390 px (Add content, learning resource)       1280 px: the same column, 640 px wide, left-aligned in 960
+------------------------------+
| ← All content                |
| ADMIN                        |
| Add content            (h1)  |
| Papers, books and learni…    |
| +--------------------------+ |
| | What it is               | |
| | KIND                     | |
| | ( ) Paper                | |
| | ( ) Book                 | |
| | (o) Learning resource    | |
| | Roadmap task             | |
| | [2.3 · Embeddings an… v] | |
| | This task has 11 …       | |
| +--------------------------+ |
| | Details                  | |
| | Title / Link / By        | |
| | Type / Length / Level    | |   from md: Type | Length | Level in one row
| | Core or optional         | |
| | Why it's worth it        | |
| | 212 of 600 characters    | |
| +--------------------------+ |
| | Preview                  | |
| | +----------------------+ | |
| | | [ ] 12. Example …  ↗ | | |   sunk list box, as on the Roadmap
| | |  Example Labs · video| | |
| | |  [NEW] [CORE]        | | |
| | +----------------------+ | |
| +--------------------------+ |
| [        Publish         ]   |
| [       Save draft       ]   |
+------------------------------+
```

### 11.5 Published admin items, as learners see them

They look and behave exactly like code items: the same ItemRow, tick, NoteButton, links that open in a new tab, search, counts and soft lock. One addition, for these items only: the **"New" chip**.

**"New" chip**
- StatusChip, `tag` variant (outlined: an attribute, not a status), label "New". First in the row-chip line, before "Core" (the v0.7 row-chip rule: `mt-1 flex flex-wrap gap-2`, `whitespace-nowrap`). "NEW" plus "CORE" is about 110 px and fits the 222 px text column at 320 px.
- **When it shows:** from the IST day the item is published through the 13th day after it (14 days in all; `published_at`), and only while the person hasn't ticked the item. It goes at once when ticked, and comes back if unticked within the 14 days.
  - v0.9.1, confirmed in the build: "day" means the IST calendar day for everyone (`isNewOnDay`, from `getTodayIst`), like "This week" and "This phase". It doesn't follow the person's own time zone, which the app doesn't store until M5b. v0.12: from M5c it counts days in the person's time zone (10.11.3).
- It follows midnight like "This week" (`MidnightRefresh`).
- Not searchable: it isn't in `searchExtra`, because "new" is a common word and the chip is temporary. ("Core" stays searchable.)

**Reading**
- **Research papers:** rows in week order; within a week, code papers first, then admin papers in id order.
  - v0.9.1, as built and agreed (`mergeByWeek` in `lib/views.ts`): code papers keep their list order, because their ids come from it. Each admin paper (taken in week order, then id order) goes in right before the first code paper of a later week, or at the end when no code paper is later. While the code list is in week order, as it is today, this gives exactly the rule above. If a code paper is ever appended out of week order, an admin paper sits before that paper's later-week neighbours rather than being re-sorted with it. That's accepted, because code order never changes. Index "Week of 7 Dec"; meta "{by} · Core" or "· Optional" (plus " · This week" by the existing rule); why line; then the row-chip line ("New"). Reading rows had no chip line until now, and get one only when a chip shows.
- **Books:** after the code books, in id order, with the same meta.
- The card Counts, the sidebar Reading count and Insights include published admin items.

**Roadmap**
- In the task's ResourceList, after the code resources, in id order. The index continues ("12.", "13.").
- Meta "{by} · {type} · {length} · {level}" (`resourceMeta`); chips "New", then "Core" when core.
- The Count, the bar, "· core x/y", the core hint line and the soft lock all include them, live, like code resources (sections 4, ResourceList and ItemRow).
- A task with no code resources gets a ResourceList when its first admin resource is published: the same button ("Learning resources 0/1"), and no "Start here" line (there's no text for it).
- The Home tile "Learning resources studied" includes them.

**Hidden later:** the row disappears and the counts drop it; saved progress stays in the database, unseen. A page that's already open changes on its next load.

**Arriving from a notification.** Links are `/reading#item-{id}` and `/roadmap#item-{id}`, with no `?q=` or `?status=`, so the page opens unfiltered.
- `/reading` gets `ScrollToHash` (today it's only on `/roadmap`).
- On `/roadmap`, a hash that points at a resource (`r…` or `xr…`) first opens that task's ResourceList and stores it as open (as a click would), then scrolls to the resource row.
- Focus doesn't move (ScrollToHash only scrolls). The "New" chip marks the row; there's no highlight animation.

### 11.6 Notifications

**Navigation**
```
Desktop sidebar (second group)            Phone: More sheet (second group)       Phone: bottom bar
 Career                    2/9             Insights                                Home Roadmap Reading Scaler  More
 ------------------------------            Certifications                                                      (3)
 [bell] Notifications      (3)             …                                                              badge on the
 [gear] Settings                           ---------------------------                                     More icon
 [shld] Admin                              [bell] Notifications      (3)
                                           [gear] Settings
                                           [shld] Admin
```
- **Sidebar:** first row of the second group, above Settings, for everyone. 20 px `BellIcon`, label "Notifications", and the badge where section counts sit. Current on `/notifications`.
- **More sheet:** first row of the second group, above Settings, a 52 px row like the others, with the badge pushed right (`ml-auto`). Insights stays the first row, and opening the sheet still focuses it. The owner's sheet grows by one row (about 526 px); the v0.7 sheet-height rule already scrolls it in phone landscape. More takes the current style on `/notifications`, as for Settings.
- **Bottom bar:** no cell changes for anyone. When something is new, the More icon carries the badge.
- **Sidebar height:** the owner now has twelve links. They fit at 1280×900 (about 790 px with the lockup and the foot; v0.9.1: confirmed in the build), and the existing scroll handles shorter windows.

**Badge**
- **Number:** how many of the latest 20 notifications are unread, so 1 to 20. Shown as "1" to "9", then "9+". At 0 there's no badge at all: no "0" and no dot.
- **In the sidebar and the sheet:** `inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 font-mono text-xs font-semibold tabular-nums leading-none text-accent-ink` (20 px tall, 12 px figures).
- **On More:** wrap the 22 px icon in `relative inline-flex`; the badge is `absolute -top-2 -right-3 h-4 min-w-4 px-1 ring-2 ring-surface` (v0.9.1: was `-top-1.5 -right-2.5`, where the ring cut into the third dot of the 22 px ellipsis icon, so More read "··2" (`badge-more-390-*`). At the new offset a one-figure badge clears the dot; "9+" may still touch it, which is accepted) with the same type and colours (16 px tall; "9+" is about 22 px wide). The 2 px `surface` ring separates it from the icon. The compact landscape bar uses the same wrapper.
- **Teal:** the bar's rule is "teal and the pill mark the current page only". A numbered circle doesn't read as a current-page mark (that's a bar plus a teal label), and More's icon and label stay `muted` when it isn't current. So the badge stays teal: no red, because red means "not saved" in this app.
- **Forced colours:** add `forced-colors:border forced-colors:border-[CanvasText]` so the shape survives; the figures stay.
- **Accessible names:** the badge is `aria-hidden`, and the visually hidden text carries the real number (never "9+"):
  - sidebar link and sheet row: ", 3 new" after the label, so the name is "Notifications, 3 new";
  - More button: ", 3 new notifications" after "More".
  - Count changes are not announced: they only happen on navigation, and a live region in the nav would talk on every page.
- **Updates:** the count is read on the server with the nav data on each navigation (one count query, cached per request). No polling and no push in M6a. Opening `/notifications` clears the badges at once in the client; the server's value follows on the next navigation.

**Page `/notifications`** (`<title>` "Notifications · FDE Journey"; the usual app frame; one column; the same order at every width)
1. PageHeader: `h1` "Notifications"; description "New readings and learning resources, newest first. Opening this page marks them all as seen."
2. Banners.
3. Card, `h2` "Latest", sub line "The 20 most recent." A `<ul>` of rows:
   ```
   | [book]  New reading: Example Paper on Retrieval                   |
   |         Today  [NEW]                                              |
   |-------------------------------------------------------------------|
   | [map]   New resource for Embeddings and vector databases:        |
   |         Example Guide to Evals                                    |
   |         3 days ago                                                |
   ```
   - **Row:** grid `[20px] [1fr]`, gap 12 px, padding 12 px 16 px, at least 56 px tall, 1 px `line` between rows.
   - **Icon:** `BookOpenIcon` for reading, `MapIcon` for resources; 20 px, `muted`, `aria-hidden`.
   - **The sentence is the link:** "New reading: {title}" for papers and books, "New resource for {task title}: {title}" for resources. `body-strong`, `accent`, underline offset 2 px, `[overflow-wrap:anywhere]`, same tab. It uses the item's current title, so a fixed typo shows fixed.
   - **Under it,** one line (`flex flex-wrap items-center gap-2`): the date in `<time dateTime="…">` (`small`, `muted`), then the "New" tag chip when unread.
   - **Dates,** in IST days (v0.12: in the person's time zone, 10.11.3): "Today", "Yesterday", "2 days ago" to "6 days ago", then "Mon 30 Nov", and "Mon 30 Nov 2025" for another year.
   - There's no "Show more": the list is the latest 20 (scope).
4. **Empty:** EmptyState "Nothing new yet." in place of the card.

**Seen state**
- **When:** opening the page marks everything as seen. A client effect runs after the page shows (on mount, and again when a kept-hidden page is shown) and calls a Server Action `markNotificationsSeen(upTo)`, where `upTo` is the `created_at` of the newest row shown.
- **Not during the server render:** Next prefetches sidebar links, and a prefetch would clear the badge for a page nobody opened.
- **On the server:** `seen_at = greatest(seen_at, upTo)`, so anything published while the page was loading stays new.
- **This visit:** the "New" chips come from the `seen_at` read at render time, so they stay for this visit; the next visit shows none.
- **If marking fails** (offline or an error): no message. The badge comes back on the next navigation, and the next visit tries again.
- **New users** start with nothing unread (`seen_at` defaults to their sign-up time), so a first visit isn't 20 old "new" rows.

**Other states**
- Loading: the header at once; a skeleton card with five rows (a 20 px circle and two bars each).
- Page error card; offline banner as everywhere.
- Rows about Reading still show for someone who hid Reading from their menu; the link opens Reading with the v0.6 "You've hidden Reading" banner.
- Rows for items hidden later drop out.

**Keyboard and focus.** It's a page, so the usual rules hold: after a client navigation, focus moves to the `h1`. Tab goes through the row links in order. Choosing one navigates, and Back returns to the list (now without "New" chips). There's nothing to close, so Escape does nothing here; Escape on the More sheet is unchanged.

### 11.7 Responsive behaviour (320, 390, 768, 1280; light and dark)

| Width | Content list | Add and edit page | Learner rows | Notifications | Navigation |
|---|---|---|---|---|---|
| 320 | Cards (facts in one column below 360 px). Toolbar: Status at natural width, Kind on its own full-width row. "Add content" at natural width | 288 px column. Type, Length and Level stacked. Buttons stacked, full width. Selects `w-full`, so long options are cut by the select, not the page | Chip line "NEW" + "CORE" fits (about 110 of 222 px); wraps between chips if not | Long sentences wrap anywhere; the icon stays top-aligned | AdminTabs four rows (owner only); More badge 16 px; bar cells unchanged |
| 390 | Cards (facts in two columns). Both selects on one row (about 130 + 190 of 358 px) | As 320, 358 px | As 320 | As 320 | AdminTabs three rows (owner only) |
| 768 | Cards. Toolbar one row. "Add content" at natural width | 640 px column. Type, Length and Level in three columns (about 202 px each). Buttons in one row, Hide on the right | As today | As today | Bottom bar; badge on More |
| 1280 | Table (11.3 widths) | 640 px column, left-aligned in 960 px | As today | 960 px card | Sidebar link with the badge; AdminTabs one row |

- **No sideways scroll:** the table is `table-fixed`; titles, hosts, task titles and names use `[overflow-wrap:anywhere]`; selects are `w-full max-w-full` on the form; the radio descriptions wrap.
- **Light and dark:** no new tokens. Every surface here is `surface` or `sunk`, as on the existing pages. The Dialog backdrop follows the v0.6 scrim.

### 11.8 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `accent-ink` | `accent` | Badge figures | 5.25 | 8.69 |
| UI | `accent` | `surface` | Badge shape in the sidebar, the sheet and on More | 5.25 | 8.82 |
| UI | `accent` | `accent-soft` | Badge on the current sidebar item or sheet row | 4.61 | 6.42 |
| UI | `accent` | `hover` | Badge on a hovered nav item | 4.68 | 7.61 |
| Text | `ink` | `surface` | "New" tag chip on cards (Reading, Notifications) | 16.76 | 14.29 |
| Text | `ink` | `sunk` | "New" tag chip in resource lists and the Preview | 14.42 | 13.11 |
| UI | `line-strong` | `surface` / `sunk` | Tag outline (decorative), radio border | 3.93 / 3.38 | 3.68 / 3.37 |
| UI | `accent` | `surface` | Checked radio, focus ring | 5.25 | 8.82 |
| Text | `warn` | `warn-soft` | "Draft" chip | 4.95 | 7.36 |
| Text | `accent` | `accent-soft` | "Published" chip | 4.61 | 6.42 |
| Text | `muted` | `sunk` | "Hidden" chip | 4.91 | 5.98 |
| Text | `warn` | `surface` | Duplicate-link warning | 5.67 | 9.24 |
| Text | `danger` | `surface` | Field errors, the form error line, the counter over its limit | 6.57 | 8.11 |
| Text | `accent` | `surface` | Title links in the table, cards and notification rows | 5.25 | 8.82 |
| Text | `muted` | `surface` | Hosts, dates, hints, the counter | 5.71 | 6.52 |
| Text | `ink` | `sunk` | Read-only fields of a hidden item | 14.42 | 13.11 |
| Text | `accent` | `sunk` | Link-style title of a resource in the Preview (as in a real resource list) | 4.52 | 8.09 |

### 11.9 Accessibility (the checklist, applied)

- **Contrast:** every pair above passes; the lowest text pair is 4.52 (a resource title on `sunk` in the Preview, light, the same as today's resource lists), then 4.61 (the "Published" chip, light).
- **Focus:** the shared ring on radios (around the circle), selects, fields, title links, the back link and "Add content". After each action focus goes where 11.4's table says. It never falls to the body when a button disappears (Publish, Hide, Unhide, Show everything).
- **Keyboard:** the form works in DOM order, with arrow keys inside a radio group. Enter in a text field never publishes: "Publish" is a `type="button"` that opens the Dialog, and "Save draft" (or "Save changes" on a published item) is the form's only `type="submit"`. Escape closes the Dialogs (as Cancel). The notifications page is ordinary links.
- **Labels:** every field has a visible label; the hint, then the error or warning, through `aria-describedby`. The two list selects have visually hidden labels, "Show" and "Kind". Radio groups have legends. The badge has a text alternative in its link or button name ("Notifications, 3 new"; "More, 3 new notifications").
- **Targets:** radio cells 44 by 44; selects, fields and buttons 44 px; the back link 44 px tall; sheet rows 52 px; nav links 44 px. Title links in rows follow WCAG 2.5.8 by spacing.
- **Status messages:** result banners `role="status"`; the form error line and Dialog errors `role="alert"`; the duplicate warning `role="status"`; the list's "{n} items shown" polite region. The character counter and the badge are not live.
- **Tables:** caption, `th scope="col"`, the title cell as `th scope="row"`; one of table or cards in the accessibility tree.
- **Not colour alone:** status chips carry text; the warning says it's a warning in words ("You can still save it."); the badge is a number.
- **Reduced motion:** nothing here moves except the existing spinner on loading buttons (`motion-safe`).
- **Preview:** `aria-hidden` with no focusable parts; everything it shows is in the labelled fields.

### 11.10 Copy

| Where | Copy |
|---|---|
| Content pages, description (v0.9.1) | "Papers, books and learning resources added in the app. Learners' own notes and links are never shown here." (list, add and edit; replaces the admin privacy line there) |
| Admin tab, page titles | "Content"; "Content · Admin · FDE Journey", "Add content · Admin · FDE Journey", "Edit content · Admin · FDE Journey" |
| List | Button "Add content"; selects "All statuses", "Drafts", "Published", "Hidden" and "All kinds", "Papers", "Books", "Learning resources"; columns "Title", "Kind", "Where", "Status", "Added", "Published"; card facts "Kind", "Where", "Added", "Published"; "Not yet"; "by a deleted account"; caption "Content, newest added first. 12 shown."; live "12 items shown"; "Show 50 more" |
| List: Where | "Week of 7 Dec" / "Reading"; "Books" / "Reading"; "{task title}" / "Roadmap · Phase 2, task 3" |
| Chips | Admin "Draft", "Published", "Hidden"; learners and Notifications "New" |
| List: empty | "Nothing added yet. Papers, books and learning resources you add here show up for everyone once you publish them." / filtered "Nothing matches this filter." + "Show everything" |
| Form: frame | Back link "All content"; `h1` "Add content" / "Edit content"; cards "What it is", "Details", "Preview"; facts "Status", "Added", "Published", "Hidden" |
| Form: kind | Legend "Kind"; "Paper" ("A research paper, shown on Reading in its week."), "Book" ("Shown on Reading, after the other books."), "Learning resource" ("Shown under a roadmap task, after its other resources."); before choosing "Choose a kind first." |
| Form: where | "Week" + "The Monday its reading week starts. Papers show in week order."; "Choose a week"; options "Mon 7 Dec 2026 · 2 papers" / "· 1 paper" / " · this week"; book "Books show on Reading, after the existing books."; "Roadmap task" + "Choose a task", options "2.3 · {task title}"; context "This task has 11 learning resources, 4 of them core. This one becomes number 12." / "This task has no learning resources yet. This one starts its list." / no core: "This task has 5 learning resources. This one becomes number 6." / one: "This task has 1 learning resource, and it's core." or "This task has 1 learning resource." (v0.9.1); "By" hint before a kind is chosen "Who made it." (v0.9.1); fixed "Kind and task can't change after the first save. To move it, hide it and add a new one." |
| Form: details | Labels "Title", "Link", "By", "Type", "Length", "Level", "Core or optional", "Why it's worth it"; hints and options as in 11.4; counter "212 of 600 characters" |
| Form: problems | Table in 11.4 (aligned with `lib/content-items.ts`); form line "Fix the 2 problems above, then publish again." / "… then save again." ("1 problem") |
| Duplicate link | "This link is already in the app: “{title}”, on Reading, week of 7 Dec. You can still save it." / "…, on Reading, in Books." / "…, under “{task title}” on the Roadmap." / "…, on Courses & badges." (v0.9.1) / "…, in Content, as a draft." / "…, and 1 more place." |
| Preview | "How it will look in Research papers, on Reading." / "How it will look in Books, on Reading." / "How it will look under “{task title}”, as learning resource 12." / "Choose a kind to see a preview." |
| Buttons | "Publish" ("Publishing…"), "Save draft" ("Saving…"), "Save changes" ("Saving…"), "Hide" ("Hiding…"), "Unhide" ("Unhiding…") |
| Publish dialog | "Publish “{title}”?" / v0.9.1: "Everyone sees it on Reading and gets this notification:" or "Everyone sees it under “{task title}” on the Roadmap and gets this notification:", then on its own line "New reading: {title}" or "New resource for {task title}: {title}", then for core resources "It's core, so it counts in that task's core resources." / "Cancel", "Publish" |
| Hide dialog | "Hide “{title}”?" / "It disappears for everyone. Saved progress is kept." (draft: "Learners can't see drafts, so nothing changes for them. You can unhide it later.") / "Cancel", "Hide" |
| Hidden item line | "Hidden on 6 Dec 2026. Unhide it to make it a draft again, then publish it when it's ready." |
| Results | "Draft saved. Learners won't see it until you publish." / "Published. Everyone can see “{title}” now, and it's in their notifications." / "Changes saved. Everyone sees them now." / "“{title}” is hidden. Saved progress is kept." / "“{title}” is a draft again. Publish it when it's ready." / extra sentence "Removed tracking parts from the link: utm_source, utm_medium." |
| Stale tab (v0.10.2) | Message, from the server (`lib/content-db.ts`), shown as it comes: "Someone changed this item after you opened it, so your edits weren't saved. Copy anything you need, then load their version." / button "Load their version" ("Loading…") / result "Loaded their version. Your edits were discarded." |
| Admins tab permission | "Manage content": "Add, edit, publish and hide reading and learning resources." (the back end's `PERMISSION_COPY` has "Add, publish and hide …"; add "edit", because editing a published item changes it for everyone) |
| Audit log | Filter option "Content" (after "Accounts deleted"; `AUDIT_FILTERS.content`). Sentences, approved as drafted in `lib/admin-format.ts`: "Added the paper “{title}” as a draft." ("the book", "the learning resource") / "Edited the paper “{title}”." / "Published the paper “{title}”." / "Hid the paper “{title}”." / "Unhid the paper “{title}”, back to a draft." Long titles wrap; no link in the sentence |
| Navigation | "Notifications"; hidden names "Notifications, 3 new", "More, 3 new notifications" |
| Notifications page | `h1` "Notifications"; description "New readings and learning resources, newest first. Opening this page marks them all as seen."; card "Latest", "The 20 most recent."; rows "New reading: {title}" / "New resource for {task title}: {title}"; dates "Today", "Yesterday", "3 days ago", "Mon 30 Nov", "Mon 30 Nov 2025"; empty "Nothing new yet." |

### 11.11 What the back end needs to provide

1. **`content_item`** as in the scope, plus:
   - The hide date, for the "Hidden on" line and fact. No `hidden_at` column is needed: a hidden item can't be edited (11.4), so its `updated_at` is the hide date.
   - The display name of `created_by`, or null for a deleted account.
   - Type, length and level nullable for papers and books.
2. **List query:** filters `status` and `kind`; order `created_at` desc; 50 per page with a next offset (as Audit log).
3. **Save results.** `validateDraft` returns the first problem as `{ field, message }`. That's enough: the client checks every field first, with the same rules and words (11.4), so the server's answer is a fallback. Also needed:
   - the publish-time check for "By", "Why it's worth it" and the length (open question 3);
   - `removedParams`, for the banner sentence;
   - the duplicate matches.
4. **Duplicate lookup** for the blur check (read-only, `content.manage`): `findDuplicates` and `linkKey` already normalise as 11.4 says and skip hidden items and the item itself. The UI also needs each match's **where**: the week for a paper, "Books", the task title for a resource, and "draft" for an unpublished item. Code ids can be mapped with the existing id helpers. `duplicateWarning` builds a titles-only sentence ("“A”, “B” and 1 more"); use the 11.4 wording instead, which names one match and where it lives.
5. **Picker data:**
   - every Monday in the range, with the paper count per week (code plus published);
   - per task: the resource count, the core count and the next index (code plus published).
6. **Ids fixed at the first save** (draft), so kind and task can't change afterwards. If ids are allocated at publish instead, tell the designer: kind and task could then stay editable for drafts.
7. **Unhide** sets the status to `draft`. **Re-publishing** an item that already had a notification makes its old notification visible again, with its original date; it doesn't create a second one. The drafted schema already does this (`published_at` is set once; the notification index is unique per item). The first `published_at` also drives the 14-day "New" chip.
8. **Learner reads:** published items with `published_at`, merged in the orders of 11.5 (papers by week, code first within a week; books and resources after code, in id order). Per-task resource counts and core counts include them.
9. **Notifications:**
   - **For the nav:** a cheap unread count, the number unread among the latest 20 (0 to 20), cached per request.
   - **For the page:** the latest 20 not-hidden notifications, each with kind (reading or resource), the item's **current** title, the task title for resources, the item id (for the `#item-` link), `created_at` and `unread`. The drafted `notification.title` stores the sentence at publish time. Build the sentence from the item's current title instead (or rewrite `notification.title` when a published item's title is edited), so a fixed typo doesn't live on in everyone's list.
   - **`markNotificationsSeen(upTo)`:** `seen_at = greatest(seen_at, upTo)`, never during a render.
   - **No `user_notification_state` row counts as the user's sign-up time** (`user.created_at`), not as "never seen".
   - The publishing admin gets the notification like everyone else (simplest; say if you'd rather skip them).
10. **Audit:** the five actions and the "Content" filter value (11.10).
11. **Permission label** for the Admins tab (11.10). The Users tab's "Done" line includes admin items under "Resources" and "Reading", like code items.

### 11.12 Open questions (for the lead)

1. **Type, length and level for learning resources only.** The scope lists them as common fields, but papers and books have none in code, and Reading can't show them. The drafted schema already enforces this (`content_item_resource_fields`); confirm it's what the owner wants.
2. **Level options:** "Beginner" and "Intermediate", as code resources use and the drafted schema allows. "Advanced" would need a schema change.
3. **"By", "Why it's worth it" and the length required to publish** (not to save a draft). The scope sets limits but not which fields are required, and the drafted check allows them empty. Code items always have all three. (The 40-character length limit is now in the drafted schema.)
4. **What a draft needs** follows the drafted table checks (kind, week or task, title, https link; type and level for resources). If the back end relaxes them, drafts could save with less.
5. **Unhide returns to Draft, and re-publishing doesn't notify again** (11.11, point 7).
6. **The "New" chip goes once the item is ticked.** Simpler alternative: show it for the full 14 days regardless.
7. **Seven Admin tabs wrap to three rows at 390 px** for the owner. If that's too tall, the fallback is shorter labels below `md` (none suggested yet), not a scrolling strip.
8. **"Live" for duplicates** means draft or published, not hidden. Confirm.

### 11.13 M6b push notifications (v0.10)

Scope and rules: the "M6b" section of `M6-DESIGN.md` (service worker, `push_subscription` table, sending, privacy) and `PLAN.md` section 14. This subsection decides how push looks, reads and behaves. Written on 2026-12-05 from the scope and the code; no screens yet. **No new colour tokens**: every pair is already in section 2.2 (table at the end). Two new icons: `BellOffIcon` (lucide "bell-off") and `MonitorSmartphoneIcon` (lucide "monitor-smartphone"). `BellIcon` already exists.

**Words.** People see "notifications" and "this device", never "push", "subscription", "service worker", "VAPID" or "endpoint". The privacy page is the one place that names a push subscription, and it says what one is in the same sentence.

#### Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where the card goes | **Second card on Settings**: after Sections (and after Unlock Scaler course while that shows), before Your data | It's a preference like Sections. Your data, Claude export keys and Delete account are about data and stay together at the end |
| One card or two | **One card**, "Notifications on this device", holding the state of this device and, under a divider, the list **Your devices** | Turning on here adds a row to the list, so the cause and the effect stay in view together |
| Button labels | **"Turn on notifications"** and **"Turn off notifications"**, not bare "Turn on" | Matches `PLAN.md` section 14, and reads well on its own in a screen reader's list of buttons, beside the Sections switches |
| Test notification | **Yes**, "Send a test notification", in the On state only, to this device only | Push only fires when an admin publishes, which can be weeks apart. Without a test, the person can't tell whether the browser, the system's notification settings or Do Not Disturb blocks it until something is missed |
| Turn off asks first | **No** | Nothing is lost, and Turn on undoes it |
| Remove asks first | **No**, and the button is `secondary`, not red | It deletes nothing the person made. The device can be added again by turning notifications on there |
| Where results show | **A status line inside the card**, not the page banners | At 390 px the banner area is a screen or more above this card. The Claude keys card already uses an in-card status line for Copy |
| State shown how | **A chip in the card head**: "On", "Off", "Blocked", "Not available", "Home Screen only" | One glance tells the state; the chip has words, so it isn't colour alone |
| Prompt timing | **Only when "Turn on notifications" is pressed.** Never on first visit, never on page load, and the service worker is registered only then | The plan's rule, and the browser's prompt is easier to say yes to when the person has just asked for it |
| Per-kind on/off | **Not in M6b** (Later) | Not in the M6b scope; `PLAN.md` section 14 lists it, so it's open question 1 |

#### Settings: place and page header

- **Card order** (section 5, `/settings`): Sections, Unlock Scaler course (until unlocked), **Notifications on this device**, Your data, Claude export keys, Delete account.
- **PageHeader description:** "Choose your sections and notifications, download your data or delete your account."
- The card shows for every active user, the owner included. Its head and intro render on the server. The state part needs the browser, so it starts as a skeleton (state F1) and fills in after the first client check.

#### The card

Built like the other Settings cards (`components/settings/DataCards.tsx`): `section` with `aria-labelledby`, `CARD_STYLES`, `CardHead`, body `grid justify-items-start gap-3 px-4 pb-4`.

```
390 px (state Off)                         1280 px: the same card in the 640 px column
+------------------------------------+
| Notifications on this device  OFF  |     h2 and chip (chip wraps under the title when there's no room)
| Get a notification on this phone   |     intro, small muted
| or computer when new reading or a  |
| learning resource is added. The    |
| same news is always on the         |
| Notifications page, so nothing is  |
| lost if this stays off.            |
| When you turn them on, your        |     state text, small ink
| browser asks whether to allow      |
| notifications from FDE Journey.    |
| Choose Allow. …                    |
| [ (bell) Turn on notifications ]   |
| (status line, empty until an action)|
| ---------------------------------- |
| Your devices                  (h3) |
| (dev) Safari on iPhone   [Remove]  |
|       Added 2 Dec 2026, 09:10 IST  |
+------------------------------------+
```

**Head:** `CardHead` with `title` "Notifications on this device" and `chip` (variants below). The `h2` gets `tabindex="-1"`: it's a focus target (Accessibility, below).

**Intro** (every state, `type-small max-w-[34em] text-muted`): "Get a notification on this phone or computer when new reading or a learning resource is added. The same news is always on the Notifications page, so nothing is lost if this stays off." "Notifications page" is a link to `/notifications` (`text-accent underline underline-offset-2`, same tab). This sentence is the fallback for every state, so no state repeats it.

**State text:** `type-small max-w-[34em] text-ink`. **Buttons:** a `flex flex-wrap gap-2` row; each `buttonStyles.secondary` with `w-fit`, an 18 px icon (`flex-none`, hidden while the spinner shows, as on "Download my data") and the loading pattern from section 4 (`Spinner`, `aria-busy`, full opacity).

**Status line:** `<p role="status" class="type-small text-ink">`, under the buttons, **in the DOM from the first render and empty**, so screen readers announce what goes into it. It's only filled after something the person did, never by the first check on page load. **Error line:** `<p role="alert" class="type-small text-danger">` under the status line, rendered only after a failure and cleared by the next action.

**States** (the client works them out in this order, after mount and again on `visibilitychange` and on a permission change where `navigator.permissions` supports it):

| State | When | Chip | State text (exact copy) | Buttons |
|---|---|---|---|---|
| **A. Not available yet** | The server has no VAPID keys (`available: false`) | "Not available" (`neutral`) | "Notifications on this device aren't available yet." | None |
| **B1. Home Screen only** | iPhone or iPad (iPadOS reports a Mac: treat "Macintosh" with `navigator.maxTouchPoints > 1` as an iPad), not opened from the Home Screen (`navigator.standalone !== true` and not `(display-mode: standalone)`). Checked before feature detection | "Home Screen only" (`neutral`) | "On iPhone and iPad, add FDE Journey to your Home Screen first (Share → Add to Home Screen)." Then the steps panel (below) | None |
| **B2. This browser can't** | `serviceWorker`, `PushManager` or `Notification` is missing (old browsers, some private windows, an iPhone Home Screen app on iOS older than 16.4) | "Not available" (`neutral`) | "This browser can't show notifications from FDE Journey. Recent versions of Chrome, Edge, Firefox and Safari can. Private or incognito windows usually can't." | None |
| **C. Off** | Supported, and this browser has no subscription the server knows about | "Off" (`neutral`) | Permission not asked yet (`default`): "When you turn them on, your browser asks whether to allow notifications from FDE Journey. Choose Allow. You'll only get notifications about new reading and learning resources." Permission already `granted`: "Your browser already allows notifications from FDE Journey, so it won't ask again. You'll only get notifications about new reading and learning resources." | "Turn on notifications" (`BellIcon`; loading "Turning on…") |
| **D. Blocked** | `Notification.permission === "denied"` | "Blocked" (`warn`) | "Your browser is blocking notifications from FDE Journey, so the app can't ask again. To allow them:" then the allow panel (below) | None |
| **E. On** | Permission `granted`, this browser has a subscription, and the server confirms it's one of this person's devices | "On" (`ok`) | "This device gets a notification when new reading or a learning resource is added." | "Send a test notification" (loading "Sending…"), then "Turn off notifications" (`BellOffIcon`; loading "Turning off…") |
| **F1. Checking** | Before the first client check finishes | A 56 by 24 px `sunk` pill skeleton | Skeleton: one 16 px bar, 70% wide, and a 44 by 200 px block (`sunk`, `sm` radius). The state block has `aria-busy="true"` | None |
| **F2. Working** | After a button press, until the answer arrives (this includes the time the browser's own prompt is open) | The previous chip | The previous text | The pressed button shows its loading label; every other button in the card, Remove included, is disabled |

- **Offline:** the state is still worked out (from the browser alone if the server can't be asked: a local subscription shows E, none shows C). Every button in the card, Remove included, is disabled (shared rule); the page's offline banner explains. The device list stays readable.
- **Signed out mid-visit:** a failed action goes through the existing signed-out handling (`save.markSignedOut()`), as on the other Settings cards.

**B1 steps panel** (only in B1; never in A, B2, C, D or E, and never on Android or a computer): `<div class="w-full rounded-md bg-sunk px-3 py-2.5">` holding `<ol class="type-small grid list-decimal gap-1 pl-5 text-ink">`:
1. "Tap Share (the square with an arrow pointing up)."
2. "Choose Add to Home Screen, then Add."
3. "Open FDE Journey from your Home Screen, sign in, and come back here to turn notifications on."

and under the list, `type-small text-muted`: "Needs iOS or iPadOS 16.4 or later." In the lead line, the arrow is `<span aria-hidden="true">→</span><span class="sr-only">, then</span>`, so it's read as "Share, then Add to Home Screen", not "right arrow".

**D allow panel** (only in D), the same `sunk` panel with `<ul class="type-small grid list-disc gap-1 pl-5 text-ink">`, all three lines in this order, because guessing the platform wrong would hide the line the person needs:
- "On a computer: click the icon at the left of the address bar, find Notifications and choose Allow. Then reload this page."
- "On Android: tap the icon at the left of the address bar, then Permissions, and allow Notifications. Then reload this page."
- "In the Home Screen app on iPhone or iPad: open the Settings app, then Notifications, then FDE Journey, and turn on Allow Notifications."

and under it, `type-small text-muted`: "The steps can differ a little between browsers." Nothing promises the browser will ask again, and there's no button that can't work. When the browser starts allowing notifications (found on return to the tab or by the permission listener), the card moves to C with the "already allows" text and the status line says "Your browser now allows notifications. Turn them on to finish."

**Turn on, step by step** (for the engineer; the order matters on Safari):
1. In the click handler, call `Notification.requestPermission()` first, before any `await`, so the browser still counts it as the person's tap. Skip it if permission is already `granted`.
2. `granted`: register `/sw.js` with scope `/`, wait for `navigator.serviceWorker.ready`, then `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` with the public key from the server, then send the subscription to the server, with `standalone` and `isIpad` flags for the device name.
3. If the server save fails, call `subscription.unsubscribe()`, so the browser and the server agree.
4. `denied` (Block was chosen): the card moves to D. `default` (the prompt was closed without a choice): the card stays in C.

**Turn off:** delete this device's row on the server first, then `subscription.unsubscribe()`. If the server call fails, nothing changes locally, so the device never looks off while it still gets notifications. The service worker can stay registered: it has no `fetch` handler, so it changes nothing about loading or offline.

**Signing out** (v0.10.1, lead decision 4): every Sign out button in the app (the sidebar's account panel, the More sheet, and their fallbacks; not the waitlist page's, since waitlisted people can't turn notifications on) first removes this device, if this browser has a subscription: `unsubscribePush(endpoint)` on the server, then `subscription.unsubscribe()`, then the existing sign-out. The button shows "Signing out…" for the whole time. Each step gives up after a few seconds, and a failure never stops the sign-out. The service worker is never registered for this: the check uses `getRegistration()`. Other devices stay in the list.

**Results and focus**

| Action | Status line (`role="status"`) or error line (`role="alert"`) | State after | Focus after |
|---|---|---|---|
| Turn on, allowed and saved | "Notifications are on for this device." | E | "Send a test notification" (it takes the place of the pressed button, and the natural next step is harmless if pressed by mistake) |
| Turn on, Block chosen | "You chose Block, so notifications stay off. You can allow them later in your browser's settings." | D | The card's `h2` (the button is gone) |
| Turn on, prompt closed | "Nothing changed. Notifications are still off." | C | Stays on "Turn on notifications" |
| Turn on, the browser couldn't subscribe | Error: "Couldn't turn on notifications. Try again. Private or incognito windows often can't get them." | C | Stays on "Turn on notifications" |
| Turn on, server save failed | Error: "Couldn't turn on notifications, and nothing was changed. Try again." | C | Stays on "Turn on notifications" |
| Turn on, device limit | Error: "You have notifications on 10 devices. Remove one below, then try again." | C | Stays on "Turn on notifications" |
| Turn off | "Notifications are off for this device." | C | "Turn on notifications" |
| Turn off failed | Error: "Couldn't turn off notifications. They're still on. Try again." | E | Stays on "Turn off notifications" |
| Test sent | "Test sent. It should arrive within a minute. If it doesn't, check that this device allows notifications from your browser and that Do Not Disturb or Focus is off." | E | Stays on "Send a test notification" |
| Test failed | Error: "Couldn't send the test. Try again." | E | Stays on the button |
| Test: the push service says this device has gone (404 or 410; the server deletes the row) | Error: "Notifications on this device had stopped working, so they're off now. Turn them on again to fix it." | C (and the row leaves the list) | "Turn on notifications" |
| Test: too soon | Error: "You sent a test less than a minute ago. Try again in a minute." | E | Stays on the button |
| Remove, another device | "Removed Chrome on Mac." | Unchanged | The next row's Remove; if it was the last row, the previous row's Remove; if the list is now empty, the "Your devices" `h3` (`tabindex="-1"`) |
| Remove, this device | "Removed this device. Notifications are off for it." (Removing this device's row runs Turn off) | C | As the row above |
| Remove failed | Error: "Couldn't remove Chrome on Mac. Try again." | Unchanged | Stays on that Remove |
| Allowed again in the browser (D to C) | "Your browser now allows notifications. Turn them on to finish." | C | Unchanged (it happens while the person is elsewhere) |

#### "Your devices" list

Under the state part, inside the same card: a divider (`w-full border-t border-line pt-4`), then `<h3 class="type-body-strong text-ink" tabindex="-1">Your devices</h3>` and the list.

- **Shown** whenever the server has the VAPID keys (B1 to F), and in A only if rows exist, so old devices can still be removed.
- **Rows:** `<ul class="grid w-full">`; each `<li class="grid grid-cols-[18px_1fr_auto] items-start gap-x-3 border-t border-line py-3 first:border-t-0">`, like the key rows:
  - `MonitorSmartphoneIcon`, 18 px, `mt-0.5 text-muted`, `aria-hidden`;
  - the device name, `type-body-strong text-ink [overflow-wrap:anywhere]`: "Chrome on Mac";
  - under it a line `flex flex-wrap items-center gap-x-2 gap-y-1`: "Added 5 Dec 2026, 14:05 IST" (`type-small text-muted`, from `formatIstDateTime`), then on this browser's row the tag chip **"This device"** (StatusChip `tag`). The time is there for the same reason as on key rows: two "Chrome on Mac" rows added the same day must be told apart;
  - **"Remove"**: `buttonStyles.secondarySm`, top-aligned, loading "Removing…". Accessible name through visually hidden text: "Remove Chrome on Mac, added 5 Dec 2026, 14:05 IST"; on this device's row "Remove Chrome on Mac, this device".
- **Order:** this device first, then newest added first.
- **Never shown:** the endpoint, the keys, the push service's host, the full user agent, or `last_success_at`.
- **"This device"** needs the browser's own subscription: the server renders the rows, and the client adds the chip after its first check (the chip appears in the meta line, so nothing above it moves).
- **Empty:** "No devices yet." (`type-small text-muted`).
- **Device names** come from the server, worked out at Turn on from the User-Agent header plus the two flags the client sends: "{browser} on {system}". Browsers: Chrome, Edge, Firefox, Safari, Samsung Internet, Opera, otherwise "A browser". Systems: Mac, Windows, Linux, ChromeOS, Android, iPhone, iPad, otherwise left out ("A browser"). A Home Screen app on iOS is "Home Screen app on iPhone" or "Home Screen app on iPad". Only the name is stored, never the full user agent. Up to 60 characters.

#### The notification

| Part | Value |
|---|---|
| Title | "FDE Journey" |
| Body | "New reading: {title}" for papers and books; "New resource for {task title}: {title}" for learning resources. The same sentence as the in-app list (`notificationPrefix` plus the title), at publish time. Not cut short by the app: the system does that |
| Icon | **`/apple-icon.png`** (v0.10.1, lead decision 5): Next serves `app/apple-icon.png` there, 180 px, and the proxy's matcher already skips `.png`. No new icon files |
| Badge (Android's status bar) | **None** in M6b (lead decision 5): Android shows its generic bell |
| Tag | `item-{id}`, so a repeat replaces the earlier one instead of stacking |
| Data | `{ url: "/reading#item-xp3" }`: the same `href` as the in-app row (`contentItemHref`) |
| Timestamp | The item's `published_at` |
| Not used | Action buttons, `requireInteraction`, images, vibration patterns, a badge. `renotify` is set to `false`. One plain notice per item |

- **Payload** (JSON, sent by the server): `{ "title": "FDE Journey", "body": "…", "url": "/reading#item-xp3", "tag": "item-xp3" }`. The service worker adds the icon. If the payload is missing or not valid JSON, it still shows a notice (browsers require one for every push): "FDE Journey" / "Something new was added." with the url `/notifications`.
- **Tapping it:** close the notice. Take `data.url` only if it starts with `/` and not `//`, otherwise use `/notifications`. Look for an open window of the app (`clients.matchAll({ type: "window", includeUncontrolled: true })`). If there is one, focus it and navigate it to the url; if navigating fails (the page isn't controlled by the worker yet), or there's no window, `clients.openWindow(url)`.
- **What opens:** the page and row as in 11.5 ("Arriving from a notification"): `/reading` scrolls to the row; `/roadmap` opens the task's resource list, then scrolls to the row. The "New" chip marks it.
- **Known limits** (accepted):
  - Signed out: the proxy sends the person to `/login?next=/reading`. The `#item-…` part never reaches the server, so after signing in they land at the top of Reading, not on the row.
  - An item hidden after the notice went out: the page opens without that row. No error.
  - Tapping a notice doesn't mark it as seen in the app. The bell's badge clears only when `/notifications` is opened, as in M6a (11.6).
- **Test notification:** "FDE Journey" / "Test notification: notifications work on this device.", tag `test`, url `/settings`.

#### Privacy page

A new `h2` section, **"Notifications on your devices"**, between "Where it's stored" and "Who can see it". One paragraph:

> If you turn on notifications in Settings, your browser gives FDE Journey a push subscription: a private web address and two keys that let the app send notices to that browser, through a delivery service run by the browser's maker (such as Google, Apple or Mozilla). The app stores the subscription, a device name such as “Chrome on Mac”, when you turned it on and when a notice last got through. It uses them only to tell you about new reading and learning resources, and each notice is encrypted, so the delivery service can't read it. Turning notifications off, removing the device in Settings or deleting your account deletes all of it at once. Admins never see it.

Two existing bullets in "Download or delete your data" change to match:
- Download: "… gives you your GitHub profile details, ticks, notes, links, Weekly notes, section choices, activity history and the devices you get notifications on (each one's name and the date you added it), as a JSON file (a plain text format other apps can read)."
- Delete: "… removes your account, progress, notes, activity, settings, export keys, notification devices and sign-ins at once. …" (the rest unchanged).

Change `LAST_UPDATED` in the same commit (the v0.6 rule). The content order in section 5 (`/privacy`) becomes: In short; What's stored; Where it's stored; **Notifications on your devices**; Who can see it; What isn't done with it; Download or delete your data; Questions.

#### Download my data, and the other Settings cards

- **File:** inside the existing `notifications` object, a `devices` array, oldest first, with the name and the date only:
  ```json
  "notifications": {
    "seenAt": "2026-12-05T09:12:00.000Z",
    "devices": [
      { "label": "Chrome on Mac", "createdAt": "2026-12-05T08:35:00.000Z" }
    ]
  }
  ```
  An empty list is `[]`. Never the id, endpoint, keys or `last_success_at`. The field is an addition, so `version` can stay `1` (the back end decides). The Claude export (`/api/export`) never includes devices.
- **Your data card text:** "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)."
- **Delete account card text:** "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings, notification devices and sign-ins. It can't be undone, so download your data first if you want a copy." The Dialog body: "This deletes your progress, notes, links, Weekly notes, settings, notification devices and sign-ins at once. It can't be undone."

#### Responsive (390 and 1280; light and dark)

| Width | Card |
|---|---|
| 320 | 288 px card. The chip wraps under the title. The two E buttons stack, each `w-fit`. Device rows: the name column is about 150 px and wraps; Remove stays top-right |
| 390 | 358 px card. The chip still wraps under the title (the title is about 250 px at 18 px). "Send a test notification" and "Turn off notifications" don't fit one row (about 340 of 326 px), so they wrap to two rows. The steps and allow panels are full width |
| 768 and 1280 | The card in the 640 px column; the chip sits beside the title; the E buttons share one row |

No sideways scrolling: device names use `[overflow-wrap:anywhere]`, buttons wrap, and the panels are `w-full`. Light and dark use the existing tokens only.

#### Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `muted` | `surface` | Intro, "Added …" line, "Needs iOS …", "No devices yet." | 5.71 | 6.52 |
| Text | `ink` | `surface` | State text, status line, device names | 16.76 | 14.29 |
| Text | `ink` | `sunk` | Steps and allow panels | 14.42 | 13.11 |
| Text | `muted` | `sunk` | "Not available", "Off" and "Home Screen only" chips | 4.91 | 5.98 |
| Text | `accent` | `accent-soft` | "On" chip | 4.61 | 6.42 |
| Text | `warn` | `warn-soft` | "Blocked" chip | 4.95 | 7.36 |
| Text | `ink` | `surface` | "This device" tag chip | 16.76 | 14.29 |
| Text | `danger` | `surface` | Error line | 6.57 | 8.11 |
| Text | `accent` | `surface` | "Notifications page" link | 5.25 | 8.82 |

#### Accessibility (the checklist, applied)

- **Live regions:** one polite `role="status"` line per card, present and empty from the first render, filled only after the person acts (never by the page-load check or the skeleton swap). Failures use a `role="alert"` line. The chip and state text change silently: the status line says the same in a sentence.
- **Focus:** as the Results table says. It never falls to the page body when a button disappears: Turn on to D goes to the `h2`, the last Remove goes to the "Your devices" `h3`. Both headings have `tabindex="-1"`, like the key card's `h2`.
- **Names:** visible labels are the names, except Remove, whose name adds the device and date ("Remove Chrome on Mac, added 5 Dec 2026, 14:05 IST"). No icon-only controls. Icons are `aria-hidden`.
- **Wording for screen readers:** no arrows read aloud (the "→" in the iPhone line is hidden and replaced by ", then"); the Share button is described in words ("the square with an arrow pointing up"); no "push", "subscription" or "endpoint" outside the privacy page.
- **Busy:** a working button has `aria-busy="true"` and its loading label; the F1 state block has `aria-busy="true"` until the first check is done.
- **Keyboard:** everything is a native button or link, in DOM order: intro link, state buttons, then each row's Remove. The browser's own permission prompt is the browser's; the app adds no dialog of its own.
- **Targets:** state buttons 44 px; Remove is the `sm` button with its 44 px hit area, as Revoke.
- **Not colour alone:** every chip has words; errors say what happened in words.
- **Reduced motion:** only the existing spinner (`motion-safe`).
- **The notice itself** is drawn by the system, which reads the title and body aloud with its own screen reader. The body is a plain sentence that starts with what happened ("New reading: …").

#### What the back end provides (v0.10.1: the names as built, in `app/actions/push.ts` and `lib/push.ts`)

1. **Config for the page:** `available` (all three VAPID variables set) and the **public** key, passed to the card as props. The private key never leaves the server.
2. **`subscribePush({ ...subscription.toJSON(), standalone, isIpad })`:** session and active-user check; endpoint must be `https`, at most 2,048 characters (the draft schema's check), and on a known push service host (Google, Mozilla, Apple, Microsoft), because the server will send requests to it. Upsert by endpoint: an endpoint already stored for another user moves to this user (the same browser, a different person signed in). Device name worked out on the server (list above). **Limit: 10 devices per person** (proposal), with the error code the card maps to the device-limit message. Returns the new row (`id`, `label`, `createdAt`).
3. **`isThisDevice(endpoint)`:** returns `{ id }`, with `id: null` when it isn't one of the caller's rows, so the card can tell On from Off and mark "This device". The endpoint goes up from the browser; it's never sent down.
4. **`removeDevice(id)`** and **turn off by endpoint**, `unsubscribePush(endpoint)` (Turn off and sign-out): only the caller's own rows.
5. **`getMyPushState()`** for the server render (and the `getPushState()` action): `available`, the public key, and the devices (`id`, `label`, `createdAt`, newest first). Nothing else.
6. **`sendTestPush(id)`:** the caller's own device only; **one a minute** per person, across their devices (as in the back end's draft schema, `test_sent_at`); results the card can tell apart: sent, failed, gone (404 or 410, row deleted), too soon.
7. **Sending on publish:** the payload in "The notification"; to **active users only** (not waitlisted or suspended); the publishing admin too, as in 11.11; people who hid Reading too, as in-app. A TTL of about 3 days is suggested, since the in-app list keeps everything anyway. 404 and 410 delete the row; other errors log names and codes only. `last_success_at` set on success.
8. **Download my data:** `notifications.devices` as above.
9. **Account deletion:** rows go with the account (the planned cascade).
10. **Files and serving:**
    - `public/sw.js` (and `/apple-icon.png` for the icon). The proxy matcher already skips `.js` and `.png`, so both are served without the sign-in gate; an end-to-end test proves it.
    - **A web app manifest** (`app/manifest.ts`: name "FDE Journey", `start_url` "/", `display` "standalone", icons at 192 and 512 px). The iPhone steps only lead to working notifications if the Home Screen app opens as an app. This is open question 2.

#### Open questions (for the lead)

Settled on 2026-12-05 (`M6-DESIGN.md`, "M6b decisions"): 1 later, not in M6b; 2 yes, the manifest is in M6b; 3 a known risk, checked on a real iPhone after release; 4 replaced: signing out removes this device; 5 reuse `/apple-icon.png`, no badge; 6 ten devices, one test a minute. The original questions, for the record:

1. **Per-kind on/off.** `PLAN.md` section 14 says "A user can turn each kind off"; the M6b plan doesn't include it, and there are only two kinds today. Left out (Later). Confirm.
2. **The web app manifest.** iPhone and iPad need FDE Journey on the Home Screen as an app for notifications. That needs a manifest with `display: standalone`, which is the first piece of the "installable phone app" from the plan's list of later sections. It's the minimum to make the plan's iPhone line true. Confirm it's in M6b.
3. **Signing in on the Home Screen app.** On iOS a Home Screen app keeps its own cookies, so the person signs in once more there (step 3 says so). Whether GitHub sign-in completes inside the Home Screen app, rather than finishing in Safari, needs checking on a real iPhone before launch. If it doesn't, the steps need another line.
4. **Sign out doesn't remove the device.** Notices carry only public titles, the device list shows every device, and Remove works from anywhere. The alternative (remove this device on sign-out) loses notices for anyone who signs out by habit. Confirm.
5. **New icon files** (`notification-icon.png`, `notification-badge.png`) versus reusing `/apple-icon.png` with no badge.
6. **Device limit:** 10 per person is a proposal; the draft schema has none. The test limit follows the draft schema (one a minute).

### 11.14 Learner suggestions (M6c, v0.13)

Scope and rules: the section "M6c: learner suggestions" of `M6-DESIGN.md` (who, limits, server checks, duplicates, storage, audit, privacy). This subsection decides how it looks, reads and behaves. Written on 2026-12-06 from the scope, the code and the back end's draft migration `0008_m6c_suggestions.sql`; no screens yet. **No new colour tokens and no new icons**: every pair is already in section 2.2 (11.14.9), and the only icon used, `PlusIcon`, exists since M6a.

**Words.** Learners see "suggest", "suggestion", "paper", "book" and "learning resource" (the 11 rule: never "content item"). The four statuses read **Waiting**, **Accepted**, **Not added** and **Withdrawn** for learners; admins see **Declined** for the third, because "Decline" is the button they pressed. Nobody sees "queue", "status" or "draft" in learner copy.

**Privacy rule for every screen here:** what a learner writes is seen by that learner and by admins with `content.manage`, and by nobody else. A published item made from a suggestion never says who suggested it.

#### 11.14.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Is `/suggest` in the sidebar or the More sheet? | **No.** Reached only from its two entry points (Reading and each task's resource list) | Suggesting is rare and happens in context: you notice a gap while looking at a list. The entry on the roadmap preselects the task, which a menu link can't. The owner's sidebar already has twelve links and the More sheet needs its own scroll in landscape (3.1, 11.6). Cost: a learner checking a suggestion's status goes back through Reading or a task. Under Later if people look for it |
| Page title | `h1` **"Suggestions"**, cards **"New suggestion"** and **"Your suggestions"** | The page holds both the form and the list. The entry links already start with "Suggest …", so the page doesn't need a verb |
| Back link on `/suggest` | **Yes**: "← Roadmap" when opened with `?task=`, otherwise "← Reading" | The page sits outside the menu, so no nav item is current. The iPhone Home Screen app (M6b manifest, `standalone`) has no browser Back button |
| Reading entry point | **A link inside the page description**: "… Missing a good one? Suggest a paper or book." | Adds no row above the list (principle 5, calm and dense). A separate 44 px line at the top would push the weekly paper down on every visit for an action taken a few times a year |
| Roadmap entry point | **Inside each task's open resource list, under the list box** | Hidden while the list is closed, so closed task rows at 390 px don't change at all. It shows exactly when the learner is looking at that task's resources. All 57 tasks have a resource list today |
| Withdraw asks first | **No**, one tap | Nothing is lost: the row stays (as Withdrawn) with everything the learner wrote, and the same link can be suggested again. A Dialog for this would break "everyday changes stay one tap" (section 1). Open question 2 |
| Decline asks first | **Yes**, a destructive Dialog | It can't be undone in M6c, and the learner sees the result. "Nothing is destroyed or given away by one tap" (section 1) |
| Admin view: table or cards | **Cards at every width** (two parts from `xl`) | Each row holds up to 600 characters of the learner's text and a full link. A table cell can't hold that readably; the Admins tab made the same call for its checkboxes (section 5) |
| Waiting count | **On the Content tab** ("Content 3", like "Waitlist 7") **and** on the Suggestions link on `/admin/content`, **only when above 0** | The tab is seen from every admin page; the link is where the admin acts. "Content 0" would read as "no content", so no zero (the Waitlist tab keeps its "0", where zero means something) |
| Withdrawn suggestions on the admin page | **Not shown** | There's nothing for an admin to do, and the learner took it back. Open question 3 |
| Status chips | Waiting `warn`, Accepted `ok`, Not added / Declined `neutral`, Withdrawn `neutral` | Existing variants (4, StatusChip). `warn` already means "waiting on someone" (Waitlisted, Draft); `ok` means done and positive (Published, Active). Red stays for "not saved" |

#### 11.14.2 The learner's page (`/suggest`)

Route `app/(app)/suggest`, every active user (admins included); `<title>` "Suggestions · FDE Journey". The usual app frame; **no nav item is current** (as on a hidden section's page, section 6). Waitlisted people go to `/waitlist`, signed-out people to `/login?next=/suggest…` as everywhere. **Column: at most 640 px**, left-aligned in the 960 px column, as Settings and the Content form (a label and its field must not drift apart).

Order (the same at every width):
1. **Back link** (the ContentFrame look: `type-small font-semibold text-accent inline-flex min-h-11 items-center gap-1`, leading "←" `aria-hidden`): "Roadmap" to `/roadmap#item-{task}` when the page was opened with a valid `?task=` (ScrollToHash brings the learner back to the task), otherwise "Reading" to `/reading`.
2. **PageHeader:** `h1` "Suggestions"; description "Suggest a paper, a book or a learning resource you found useful. An admin looks at each one and may add it for everyone. Only admins see what you send, with your name."
3. Banners (offline, signed out, page-level failures only).
4. Card **"New suggestion"** (the form).
5. Card **"Your suggestions"** (the list).

```
390 px (opened from a task)                 1280 px: the same column, 640 px wide, left-aligned in 960
+------------------------------------+
| ← Roadmap                          |
| Suggestions                  (h1)  |
| Suggest a paper, a book or a       |
| learning resource you found …      |
| +--------------------------------+ |
| | New suggestion                 | |
| | WHAT IS IT?                    | |
| | ( ) Paper                      | |
| | ( ) Book                       | |
| | (o) Learning resource          | |
| | Roadmap task                   | |
| | [2.3 · Embeddings and vect… v] | |
| | Title / Link / By (optional)   | |
| | Why it's worth it              | |
| | [                            ] | |
| | 0 of 600 characters            | |
| | [ Send suggestion ]            | |
| | (status line, empty)           | |
| +--------------------------------+ |
| | Your suggestions               | |
| | Only you and the admins see …  | |
| | Example Guide to Evals WAITING | |
| | Learning resource for “Embed…” | |
| | example.com · Sent 4 Dec 2026  | |
| | [ Withdraw ]                   | |
| | ------------------------------ | |
| | Example Paper on …    ACCEPTED | |
| | Paper                          | |
| | arxiv.org · Sent 1 Dec 2026    | |
| | Accepted on 3 Dec 2026.        | |
| | See it on Reading →            | |
| +--------------------------------+ |
+------------------------------------+
```

**Card "New suggestion"** (`section aria-labelledby`, `CARD_STYLES`, `CardHead` title "New suggestion", `h2` `tabindex="-1"`; then `<form noValidate class="grid gap-5 px-4 pb-4">`). Fields use the Content form's shared look (11.4, "Fields, shared look"): label `body-strong`, hint `small muted` between label and field, `type-input h-11 w-full max-w-full`, `aria-describedby` = hint, then the error. In this order:

0. **Limit line** (only when the learner already has 5 waiting, known at render and after each send or withdraw): first in the form, `type-small text-warn max-w-[34em]`: "You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them." Not a live region (it's there on load); it's in the Send button's `aria-describedby`. The fields stay usable and Send stays enabled (a disabled button can't say why; section 4, Dialog, typed confirm): pressing it gets the server's `limit` answer.
1. **"What is it?"**: radio rows exactly as 11.4 ("Radio rows"), `<fieldset>` with that legend, no default:
   - "Paper": "A research paper, for Reading."
   - "Book": "A book, for Reading."
   - "Learning resource": "A video, article, docs page or course for one roadmap task."
   - Opened with a valid `?task=`, "Learning resource" is checked and the task selected.
2. **"Roadmap task"** (only while "Learning resource" is checked; inserted under the radios, nothing above moves). Hint "The task it helps with." The Content form's task select (11.4): "Choose a task", one `<optgroup label="Phase 2 · RAG and retrieval">` per phase, options "2.3 · {task title}", `w-full max-w-full` (the longest task title is 125 characters; the closed select cuts it, the page never scrolls sideways). **No context line**: the counts and "becomes number 12" are for admins.
3. **"Title"**. Hint "As it appears on the page. Up to 200 characters."
4. **"Link"**. Hint "Starts with https://. Tracking parts such as utm_source are removed." `type="url"`, `inputmode="url"`, `autocomplete="off"`, `spellcheck="false"`, placeholder "https://…". No duplicate check on blur: duplicates come back from the server on Send (below).
5. **"By (optional)"**: "(optional)" in the label in `font-normal text-muted`; the only optional field, so it's the only one marked. Hint by kind, as 11.4: paper "Authors and year, for example “Example and Sample, 2024”."; book "Author or publisher, for example “Sam Example”."; resource "Who made it, for example “Example Labs”."; no kind yet "Who made it."
6. **"Why it's worth it"**. Hint "What it covers and why it helped you, for the admins. Up to 600 characters." Textarea (`min-h-[120px] resize-y`), then the counter "212 of 600 characters" (`type-num text-muted`, `danger` when over; in `aria-describedby`, not live), as 11.4.
7. The **form error line** (only after a failed Send): `<p role="alert" class="type-small text-danger">`.
8. **"Send suggestion"**: primary, `w-fit`, the form's only `type="submit"` (Enter in a text field sends; Enter in the textarea is a new line). Loading "Sending…" with `Spinner`, `aria-busy`, full opacity.
9. **Status line:** `<p role="status" class="type-small text-ink empty:sr-only">`, in the DOM from the first render and empty (10.10.2, part 4).

**When fields are checked** (as 11.4): format and length rules on blur when the field isn't empty; "required" only on Send. On a failed Send nothing is sent, focus moves to the first field with a problem, and the form error line reads "Fix the 2 problems above, then send again." ("1 problem"). The server checks everything again and answers with the same words (11.14.8).

**Field messages** (the client uses the server's rules and words; the M6a messages where the rule is the same):

| Field | Problem | Message |
|---|---|---|
| What is it? | Not chosen | "Choose paper, book or learning resource." |
| Roadmap task | Not chosen, or not on the roadmap (server) | "Choose the roadmap task it helps with." |
| Title | Empty / over 200 | "Add a title." / "Titles can be up to 200 characters. This has 214." |
| Link | Empty / not https / over 2,000 / user name or password | "Add the link." / "Use a link that starts with https://" / "Links can be up to 2,000 characters." / "Links can't include a user name or password." |
| Link | Already in the app, published or in code (`duplicate`, server) | "This is already in the app: “{title}”, on Reading, week of 30 Nov." Places as 11.4: "on Reading, in Books", "under “{task title}” on the Roadmap", "on Courses & badges" |
| Link | An admin has it as a draft (`duplicate`, server) | "An admin is already adding this link." **Never the draft's title or place**: a draft is admin-only (open question 4) |
| Link | The same person has it waiting (`duplicate`, server) | "You've already suggested this link, and it's still waiting." |
| By | Over 120 | "“By” can be up to 120 characters. This has 131." |
| Why it's worth it | Empty / over 600 | "Add a sentence on why it's worth it." / "“Why it's worth it” can be up to 600 characters. This has 640." |

A link another learner is waiting on is accepted with no message (the plan: the admin sees both). Hidden admin items don't count as duplicates (as 11.4).

**Results and focus** (in the card, not the page banners: at 390 px the banners are a screen above the button, the Settings card rule of 11.13)

| Action | Status line (`role="status"`) or error line (`role="alert"`) | After | Focus |
|---|---|---|---|
| Send, OK | Status "Thanks. An admin will look at it." | The form empties (kind and task go back to what the address preselected); the new row appears at the top of Your suggestions as Waiting; the limit line appears if this was the fifth | Stays on "Send suggestion" |
| Send, field problem (client, or `invalid` / `duplicate` from the server) | The field's message; the form error line "Fix the 1 problem above, then send again." | Typed values stay | The field |
| Send, `limit` | Error "You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them." | Typed values stay | Stays on "Send suggestion" |
| Send, `limit` (daily cap, added after review) | Error "You've sent 20 suggestions in the last day, the most for now. Try again tomorrow." It stays after a Withdraw (withdrawing doesn't free a place); no limit line in the form | Typed values stay | Stays on "Send suggestion" |
| Send, `failed` | Error "Couldn't send your suggestion. Check your connection and try again." | Typed values stay | Stays on "Send suggestion" |
| Send, `signed-out` | `save.markSignedOut()` (the error banner with "Sign in") | Typed values stay, readable | Unchanged |

Status and error lines clear when the next Send starts. Offline: "Send suggestion" is disabled (the shared rule); the fields stay editable; the page's offline banner explains.

**Card "Your suggestions"** (`section aria-labelledby`, `CardHead` title "Your suggestions", sub line "Newest first. Only you and the admins see these."; `h2` `tabindex="-1"`, a focus target). Every suggestion the person has, newest sent first, no paging (five can wait at once; a person adds a few a month at most).

- **Rows:** `<ul class="grid">`, each `<li class="grid gap-1 border-t border-line py-3 first:border-t-0">`, like the device rows (11.13):
  - **Head** (`flex flex-wrap items-start justify-between gap-x-3 gap-y-1`): the title, `type-body-strong text-ink [overflow-wrap:anywhere]`, plain text (not a link); then the StatusChip, which wraps under the title when there's no room (the Card head rule).
  - **Kind line** (`type-small text-muted max-w-[34em] [overflow-wrap:anywhere]`): "Paper", "Book", or "Learning resource for “{task title}”".
  - **Sent line** (`type-small text-muted`): "{host} · Sent 4 Dec 2026" (host as on the Content list, `www.` dropped, plain text; the date in the person's time zone, M5c).
  - **Outcome line** (`type-small text-ink max-w-[34em]`), by status:
    - Waiting: none.
    - Accepted, item published: "Accepted on 3 Dec 2026." then, on its own line, a link **"See it on Reading"** or **"See it on the Roadmap"** with a trailing "→" (`aria-hidden`), `type-small font-semibold text-accent inline-flex min-h-11 items-center gap-1`, to `/reading#item-{id}` or `/roadmap#item-{id}` (`contentItemHref`; the Roadmap opens the task's list and scrolls to the row, 11.5). Accessible name "See it on Reading: “{title}”" (the visible text first, then the title; set with `aria-label`).
    - Accepted, item still a draft: "Accepted on 3 Dec 2026. An admin is getting it ready."
    - Accepted, item hidden (or gone): "Accepted on 3 Dec 2026. It isn't in the app at the moment."
    - Not added: "An admin looked at it on 3 Dec 2026 and didn't add it."
    - Withdrawn: "You withdrew it." (the table stores no withdrawal date).
  - **"Withdraw"** (Waiting only): `buttonStyles.secondarySm`, `w-fit`, after the sent line, loading "Withdrawing…". Accessible name "Withdraw “{title}”" (visually hidden suffix). Disabled offline.
- **Chips:** "Waiting" (`warn`), "Accepted" (`ok`), "Not added" (`neutral`), "Withdrawn" (`neutral`). The widest, "NOT ADDED", is about 90 px.
- **Empty:** "Nothing suggested yet." (`type-small text-muted`).
- The card has its own status line and error line, as the form card (part 9 and part 7 above), under the list.

| Action | Status line or error | After | Focus |
|---|---|---|---|
| Withdraw, OK | Status "Withdrew “{title}”." | Chip "Withdrawn", outcome "You withdrew it.", the button goes; the limit line goes if it showed | The next row's Withdraw below; else the nearest one above; else the card's `h2` |
| Withdraw, `not-waiting` (an admin decided it a moment ago) | Error "An admin already looked at “{title}”, so it can't be withdrawn." | The row refreshes to its real status | As the row above |
| Withdraw, `failed` | Error "Couldn't withdraw “{title}”. Try again." | Unchanged | Stays on that Withdraw |
| Withdraw, `signed-out` | `save.markSignedOut()` | Unchanged | Unchanged |

**Page states**

| State | What shows |
|---|---|
| Loading | Back link, PageHeader at once. Skeleton: a form card (a 20 by 120 px bar, three 44 px radio rows, three 44 px field blocks, a 120 px block, a 44 by 170 px button) and a list card with three 72 px rows. `aria-busy="true"` on the wrapper, as the other skeletons |
| First visit | Empty form; "Nothing suggested yet." |
| At the limit | The limit line at the top of the form (above) |
| Offline | Offline banner; Send and Withdraw disabled; fields editable; the list readable |
| Signed out mid-visit | The error banner with "Sign in"; buttons disabled; typed text stays readable and copyable |
| Page error | The page error card (section 6) |
| `?task=` unknown or malformed | Ignored: no kind checked, back link "Reading". No message (it can only come from an edited address) |

**URL and kept pages.** `?task=` is read on the server (`searchParams`) and passed in as a prop; the form is keyed by it, so arriving from a second task's link starts a fresh form with that task, even when Next shows the kept page (the Cache Components rule in the conventions skill: never read it with `useSearchParams` in the client).

#### 11.14.3 Entry points

**Reading** (`/reading`): the PageHeader description gains one sentence with a link (`READING_DESCRIPTION` becomes a ReactNode or the page appends it):

> One core paper a week, plus books. Tracked separately from roadmap progress. Missing a good one? [Suggest a paper or book](/suggest).

- The link: `text-accent underline underline-offset-2`, same tab, no arrow. A text link in a sentence, so WCAG 2.5.8 spacing applies (section 4, shared rules); it's the only target on that line.
- Height: 390 px, the description goes from two lines to three (+19 px); 1280 px, from two to two or three. Nothing else moves.
- Shown for everyone with Reading open, including people who hid Reading from their menu and open it directly.

**Roadmap** (`/roadmap`, each task's ResourceList body, `components/ItemRow.tsx`): after the `sunk` list box, inside the body that `hidden` controls, so it shows only while the list is open:

```
|      › Learning resources 4/11 · core 3/4                    |
|        [=========---------]                                  |
|        Start here: …                                         |
|        +--------------------------------------------------+  |
|        | [ ] 1. Example resource ↗                        |  |
|        | …                                                |  |
|        +--------------------------------------------------+  |
|        + Suggest a resource for this task                    |   44 px tall, on `surface`
```

- `<Link href="/suggest?task={taskId}" prefetch={false}>`: a 16 px `PlusIcon` (`aria-hidden`) and "Suggest a resource for this task", `type-small font-semibold text-accent underline underline-offset-2 inline-flex min-h-11 w-fit items-center gap-1.5 mt-1`. The plus tells it apart from the resource titles, which carry "↗" and open a new tab; this one stays in the app.
- **Accessible name:** "Suggest a resource for this task, {task title}" (visually hidden suffix), so 57 links aren't 57 identical names in a links list (7, "Buttons in repeated rows"). It contains the visible text (WCAG 2.5.3).
- Not a row, so search and the status filter don't hide it; it shows whenever the list body does. Tab order: after the last resource's controls, before the next task.
- Closed lists are unchanged, so the 390 px task rows keep today's height. Open, the list grows by 48 px (4 px gap and the 44 px link).

#### 11.14.4 The admin "Suggestions" view (`/admin/content/suggestions`)

Permission `content.manage` (not-found otherwise, as every admin page). `<title>` "Suggestions · Admin · FDE Journey". The Content tab is current (`currentAdminTab` matches by prefix). A static segment, so it wins over `/admin/content/[id]` (content ids are `xp…`, `xb…`, `xr…`, never "suggestions").

**Getting there**
- **Content tab count** (AdminTabs): when at least one suggestion is waiting, "Content" is followed by the count, exactly as Waitlist's (`type-num text-muted`; visible "3", `aria-hidden`; visually hidden ", 3 suggestions waiting", "1 suggestion"). Nothing at 0. The count comes from `getWaitingSuggestionCount()` in the admin layout, only for admins with `content.manage`, cached per request, and failing quietly like the waitlist count.
- **On `/admin/content`**, the first row becomes `flex flex-wrap gap-2`: "Add content" (primary, unchanged), then a **"Suggestions"** link styled `buttonStyles.secondary`, `w-fit`, with the count after the label when above 0 (`type-num text-muted`; name "Suggestions, 3 waiting"). It navigates, so it's a link. At 320 px the two wrap to two rows.

**Frame** (the Content pages' frame, 11.4, but at the full 960 px width: the cards use it from `xl`):
1. AdminTabs.
2. Back link "← All content" to `/admin/content`.
3. AdminHeader: eyebrow "Admin", `h1` "Suggestions", description **"Papers, books and learning resources that learners suggested, with who sent them. Their progress, notes and email addresses are never shown here."** (A new constant beside `CONTENT_HEADER_LINE`. The admin privacy line would be false here, because the page shows learner-written text and links.)
4. Banners (results, offline, failures).
5. `h2` **"Waiting"** (`type-title`, `tabindex="-1"`) with the count beside it (`type-num text-muted`, "3"), and the sub line "Oldest first. Use one as a draft to add it, or decline it." (`type-small text-muted`). Then the waiting cards in a `<ul class="grid gap-3">`, **on the page, not inside a card** (as the Waitlist queue), oldest sent first, all of them.
   - Empty: EmptyState "Nothing waiting. When learners suggest something, it shows up here."
6. `h2` **"Decided"** (`tabindex="-1"`), sub line "Newest first." Accepted and declined cards, most recently decided first, 50 at a time with a secondary "Show 50 more" (focus to the first new card's `h3`). Withdrawn suggestions are not listed (11.14.1).
   - Empty: "Nothing decided yet." (`type-small text-muted`, no box: it's the lesser list).

**The card** (`surface`, 1 px `line`, `lg` radius, padding 14 px 16 px; `<li>` holding an `<article aria-labelledby>`):

```
390 px (waiting)                          1280 px (waiting): two parts from xl
+------------------------------------+    +----------------------------------------------------------------------+
| Example Guide to Evals     WAITING |    | Example Guide to Evals                 WAITING | SUGGESTED BY        |
| Learning resource for Phase 2,     |    | Learning resource for Phase 2, task 3:         | (SE) Sam Example    |
| task 3: Embeddings and vector      |    | Embeddings and vector databases                |      @sam-example ↗ |
| databases                          |    | https://example.com/guides/evals ↗             | SENT                |
| https://example.com/guides/evals ↗ |    | BY                                             | 4 Dec 2026,         |
| BY                                 |    | Example Labs                                   | 14:05 IST           |
| Example Labs                       |    | WHY IT'S WORTH IT                              |                     |
| WHY IT'S WORTH IT                  |    | A short, clear walkthrough of building an      | [Use as draft]      |
| A short, clear walkthrough of      |    | eval set, with worked examples. It helped me … | [Decline]           |
| building an eval set …             |    |                                                |                     |
| SUGGESTED BY                       |    +----------------------------------------------------------------------+
| (SE) Sam Example                   |      main column 1fr, side column 240 px, gap 24 px, 1 px `line` between
|      @sam-example ↗                |
| SENT  4 Dec 2026, 14:05 IST        |
| [ Use as draft ] [ Decline ]       |
+------------------------------------+
```

- **Head:** `h3` the title (`type-body-strong text-ink [overflow-wrap:anywhere]`, plain text) and the chip (Waiting `warn`, Accepted `ok`, Declined `neutral`), wrapping under the title when there's no room.
- **Kind line** (`type-small text-muted`): "Paper", "Book", or "Learning resource for Phase 2, task 3: {task title}" (the task title wraps).
- **Link:** the full cleaned URL as the visible text, so the admin sees where it goes before opening it. `ExternalLink` (`type-small`, `accent`, underline, "↗", "(opens in a new tab)"), with `rel="noopener noreferrer nofollow"` (the plan; `ExternalLink` needs a `rel` option, as it sets "noopener noreferrer" today) and `dir="ltr"`. `[overflow-wrap:anywhere]`, never cut short: a cut link could hide where it really goes.
- **Facts**, a `<dl class="grid gap-2">` with stacked terms (`type-label text-muted`) and values (`type-small text-ink max-w-[34em] [overflow-wrap:anywhere]`):
  - "By": the text, or "Not given" (`text-muted`).
  - "Why it's worth it": the text with `whitespace-pre-line`, so the learner's line breaks show (never HTML).
- **Side part** (below the facts under `xl`; the right column from `xl`, `xl:grid-cols-[minmax(0,1fr)_240px] xl:gap-6`, with `xl:border-l xl:border-line xl:pl-6` on the side):
  - "Suggested by": the **person cell** from the Users tab (`PersonCell`: Avatar, name, "@username" linking to the GitHub profile, "↗"). Suggestions are deleted with the account, so there's no "deleted account" case.
  - "Sent": "4 Dec 2026, 14:05 IST" (`type-num`; Admin pages stay in IST, 10.11.3).
  - **Decided cards only:** "Accepted 5 Dec 2026 by Alex Example" or "Declined 5 Dec 2026 by Alex Example" (`type-small text-muted`; "by a deleted account" when `decided_by` is null). Accepted cards add a link "Open the item" to `/admin/content/{itemId}` (`type-small font-semibold text-accent inline-flex min-h-11`; name "Open the item made from “{title}”"); none when the item id is null.
  - **Waiting cards only, actions** (a `flex flex-wrap gap-2` row; stacked below 360 px):
    - **"Use as draft"**: a link styled `buttonStyles.secondarySm` to `/admin/content/new?suggestion={id}`. Name "Use as draft: “{title}”" (the visible text first, then the title; set with `aria-label`).
    - **"Decline"**: `buttonStyles.dangerSecondarySm`, opens the Dialog. Name "Decline “{title}”". Disabled offline.
- **Escaping:** every learner-written string (title, by, why, the link text) renders as a React text node, never `dangerouslySetInnerHTML`. Where a learner's title sits inside a sentence (banner, Dialog title, accessible names) wrap it in `<bdi>`, so right-to-left or control characters in it can't reorder the words around it.

**Decline** (destructive Dialog, 4; focus starts on Cancel):
- Title "Decline “{title}”?"
- Body "{name} will see it as “Not added” in their suggestions, with no reason given. This can't be undone."
- Buttons "Cancel", "Decline" (`danger`, loading "Declining…").
- **Success:** the Dialog closes; the card moves to the top of Decided; info banner "Declined “{title}”. {name} sees it as Not added."; focus to the next waiting card's "Use as draft", else the previous one's, else the "Waiting" `h2`.
- **`not-waiting`** (another admin acted, or the learner withdrew it): the Dialog closes, the page refreshes, and the info banner reads "That suggestion isn't waiting any more, so nothing changed." Focus as on success.
- **`failed`:** the Dialog stays open with "That didn't work, and nothing was changed. Try again." (`role="alert"`). **`forbidden`:** "You no longer have permission to do this." (the admin rule, section 6).

**Page states:** loading (tabs, back link and header at once; the skeleton of two 220 px cards under the "Waiting" heading); page error card; offline (warning banner, Decline disabled, the list readable; "Use as draft" still navigates).

#### 11.14.5 The add form from a suggestion (`/admin/content/new?suggestion={id}`)

The M6a add page (11.4) with four changes. Everything else (fields, checks, Preview, Publish dialog, stale-tab guard) is unchanged.

1. **Back link** "← Suggestions" to `/admin/content/suggestions` (instead of "← All content"). `ContentFrame` takes the back link as a prop.
2. **"From a suggestion" panel**, after the banners and before "What it is": `<div class="grid gap-1 rounded-md bg-sunk px-3 py-2.5">`, with `type-body-strong text-ink` "From a suggestion", then `type-small text-ink max-w-[34em]`: "Sam Example (@sam-example) suggested this on 4 Dec 2026. Their kind, task, title, link, by and reason are filled in below. Check them, then set the rest. Saving marks the suggestion accepted." (The username as plain text here, no profile link: the Suggestions card has it.)
3. **Prefilled:** Kind (checked, still changeable: the learner may have called a book a paper), the task for resources (with its usual context line), Title, Link, By and "Why it's worth it". Not filled: the week (papers), Type, Length, Level; Core or optional stays "Optional". The Preview shows the prefilled values at once.
   - The "Why it's worth it" hint gains a sentence while the form came from a suggestion: "One or two sentences, shown under the title. This is the learner's note to admins: edit it into a line for everyone."
   - The duplicate-link check (11.4) runs once when the page opens, because the link was checked when sent, and the app may have changed since. A warning shows as usual and never blocks.
4. **Saving** (Save draft, or Publish straight away) sends the suggestion id with `createContentItem`; the server marks it accepted in the same transaction. The page then moves to `/admin/content/{id}` as in 11.4, with the usual banner plus one sentence: "Draft saved. Learners won't see it until you publish. The suggestion is marked accepted." / "Published. Everyone can see “{title}” now, and it's in their notifications. The suggestion is marked accepted." Focus as in 11.4. The learner sees "Accepted" on their next visit and, once published, gets the same "New reading" or "New resource" notification as everyone (nothing personal).

**When the suggestion can't be used**
- **On opening** (unknown id, or not waiting any more): the plain, empty add form with the back link "← Suggestions" and a warning banner "That suggestion isn't waiting any more, so nothing was filled in." No panel.
- **On saving** (it stopped waiting while the form was open: `not-waiting`): nothing is saved. The message shows in the form error line's place, above the buttons (`role="alert"`): "Nothing was saved: this suggestion isn't waiting any more. Another admin may have used it, or the learner withdrew it. Check Suggestions before adding it." The typed values stay so they can be copied; focus stays on the button pressed (after Publish, back on "Publish", as the stale-tab rule). Open question 6.

**Kept pages:** read `?suggestion=` on the server and key the form by it, so opening a second suggestion while Next keeps the add page mounted starts from that suggestion, and the plain "Add content" link (no id) starts empty.

#### 11.14.6 Privacy page, Download my data and Settings

**Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit, the v0.6 rule):
- "What's stored", the "What you add" bullet ends: "… your weekly goal if you set one, your time zone if you choose one, and the papers, books and learning resources you suggest."
- "Who can see it", the admin bullet, a sentence before its last one: "Admins who manage content also see what you suggest, with your name and username, so they can decide whether to add it. Other learners never see it, and anything added from it doesn't say who suggested it." (The last sentence, "Never your notes, links, Weekly notes, time zone or email address.", stays.)
- "Download or delete your data", Download: "… and the devices you get notifications on (each one's name and the date you added it), and your suggestions, as a JSON file …"
- Delete: "… removes your account, progress, notes, activity, settings, suggestions, export keys, notification devices and sign-ins at once. Anything already added to the app from your suggestions stays, without your name. The audit log keeps …" (the rest unchanged).
- **Recommended, not in the plan's list** ("In short", third bullet): "Admins see counts and dates, and what you suggest to them; never your notes, links, Weekly notes or email address." Without it the summary says admins see only counts and dates, which stops being true. Open question 7.

**Download my data:** a top-level `suggestions` array, oldest first, with the person's own words and the outcome only:
```json
"suggestions": [
  { "kind": "resource", "taskId": "l2-3", "title": "Example Guide to Evals", "url": "https://example.com/guides/evals",
    "by": "Example Labs", "why": "A short, clear walkthrough …", "status": "accepted",
    "createdAt": "2026-12-04T08:35:00.000Z", "decidedAt": "2026-12-05T10:00:00.000Z" }
]
```
`taskId` and `decidedAt` are `null` when they don't apply; an empty list is `[]`. Never the suggestion's id, the item id or who decided (that's another person). The Claude export never includes suggestions (the plan).

**Settings card texts** (the Your data and Delete account cards, `components/settings/DataCards.tsx`):
- Your data: "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history, the devices you get notifications on and your suggestions. It comes as a JSON file (a plain text format other apps can read)."
- Delete account: "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings, suggestions, notification devices and sign-ins. It can't be undone, so download your data first if you want a copy." The Dialog body: "This deletes your progress, notes, links, Weekly notes, settings, suggestions, notification devices and sign-ins at once. It can't be undone."
- The Settings PageHeader description doesn't change (suggestions aren't set there).

**Audit log** (the back end's `AUDIT_FILTERS.content` already includes both actions, so they show under the "Content" filter; no new filter option). Sentences, with no learner name, text or link (the plan):
- `suggestion_accepted`: "Accepted a learner's suggestion as the paper “{title}”." ("the book", "the learning resource"), `{title}` being the item's current title; "Accepted a learner's suggestion." if the item is gone.
- `suggestion_declined`: "Declined a learner's suggestion."

#### 11.14.7 Responsive (320, 390, 768, 1280; light and dark)

| Width | `/suggest` | Entry points | Admin Suggestions | Add form from a suggestion |
|---|---|---|---|---|
| 320 | 288 px cards. Radio rows wrap their descriptions. Task select `w-full`, long titles cut by the select. List rows: the chip wraps under a long title | Reading description four lines. Roadmap link fits on one line (about 240 px of the 256 px list column, estimated) | Cards stacked; actions stacked below 360 px; the URL wraps anywhere; "Content 3" and "Suggestions 3" wrap their rows | As 11.4; the panel wraps to about eight lines |
| 390 | 358 px cards; "Send suggestion" `w-fit`; chips beside short titles | Description three lines; link one line | Cards stacked; "Use as draft" and "Decline" on one row (about 120 + 90 px) | As 11.4 |
| 768 | The 640 px column | As 390, wider | Cards stacked at 720 px; facts capped at `34em` | The 640 px column |
| 1280 | 640 px, left-aligned in 960 | Description two or three lines | Two-part cards in the 960 px column (side 240 px) | The 640 px column |

- **No sideways scrolling:** titles, kind lines, URLs, names and why text use `[overflow-wrap:anywhere]`; selects are `w-full max-w-full`; nothing has a fixed width over 240 px, and the side column only exists from 1280.
- **Light and dark:** existing tokens only. The panel and the resource list box are `sunk`; everything else is `surface` or `page`.

#### 11.14.8 Copy

| Where | Copy |
|---|---|
| `/suggest` frame | `<title>` "Suggestions · FDE Journey"; back link "Roadmap" / "Reading"; `h1` "Suggestions"; description "Suggest a paper, a book or a learning resource you found useful. An admin looks at each one and may add it for everyone. Only admins see what you send, with your name." |
| Form | Card "New suggestion"; legend "What is it?"; "Paper" ("A research paper, for Reading."), "Book" ("A book, for Reading."), "Learning resource" ("A video, article, docs page or course for one roadmap task."); "Roadmap task" + "The task it helps with." + "Choose a task"; "Title" + "As it appears on the page. Up to 200 characters."; "Link" + "Starts with https://. Tracking parts such as utm_source are removed."; "By (optional)" + the hints by kind (11.14.2); "Why it's worth it" + "What it covers and why it helped you, for the admins. Up to 600 characters."; counter "212 of 600 characters"; button "Send suggestion" ("Sending…") |
| Form messages | The table in 11.14.2; form line "Fix the 2 problems above, then send again." ("1 problem") |
| Form results | "Thanks. An admin will look at it." / limit "You have 5 suggestions waiting, the most at one time. Withdraw one below, or wait until an admin looks at them." / failed "Couldn't send your suggestion. Check your connection and try again." |
| Your suggestions | Card "Your suggestions", "Newest first. Only you and the admins see these."; kind "Paper" / "Book" / "Learning resource for “{task title}”"; "{host} · Sent 4 Dec 2026"; chips "Waiting", "Accepted", "Not added", "Withdrawn"; "Accepted on 3 Dec 2026." + "See it on Reading" / "See it on the Roadmap" / "An admin is getting it ready." / "It isn't in the app at the moment."; "An admin looked at it on 3 Dec 2026 and didn't add it."; "You withdrew it."; button "Withdraw" ("Withdrawing…"); empty "Nothing suggested yet." |
| Withdraw results | "Withdrew “{title}”." / "An admin already looked at “{title}”, so it can't be withdrawn." / "Couldn't withdraw “{title}”. Try again." |
| Reading | Description "One core paper a week, plus books. Tracked separately from roadmap progress. Missing a good one? Suggest a paper or book." (the last four words are the link) |
| Roadmap | "Suggest a resource for this task" (name adds ", {task title}") |
| Admin entry | Tab "Content 3" (", 3 suggestions waiting"); link "Suggestions 3" ("Suggestions, 3 waiting") |
| Admin Suggestions | `<title>` "Suggestions · Admin · FDE Journey"; back link "All content"; `h1` "Suggestions"; description "Papers, books and learning resources that learners suggested, with who sent them. Their progress, notes and email addresses are never shown here."; "Waiting" + "Oldest first. Use one as a draft to add it, or decline it."; "Decided" + "Newest first."; facts "By" ("Not given"), "Why it's worth it", "Suggested by", "Sent"; "Accepted 5 Dec 2026 by Alex Example" / "Declined 5 Dec 2026 by Alex Example" / "by a deleted account"; "Open the item"; buttons "Use as draft", "Decline"; chips "Waiting", "Accepted", "Declined"; empty "Nothing waiting. When learners suggest something, it shows up here." / "Nothing decided yet."; "Show 50 more" |
| Decline dialog | "Decline “{title}”?" / "{name} will see it as “Not added” in their suggestions, with no reason given. This can't be undone." / "Cancel", "Decline" ("Declining…") |
| Admin results | "Declined “{title}”. {name} sees it as Not added." / "That suggestion isn't waiting any more, so nothing changed." |
| Add form from a suggestion | Back link "Suggestions"; panel "From a suggestion" / "{name} (@{username}) suggested this on 4 Dec 2026. Their kind, task, title, link, by and reason are filled in below. Check them, then set the rest. Saving marks the suggestion accepted."; why hint "One or two sentences, shown under the title. This is the learner's note to admins: edit it into a line for everyone."; results add "The suggestion is marked accepted."; unusable on open "That suggestion isn't waiting any more, so nothing was filled in."; on save "Nothing was saved: this suggestion isn't waiting any more. Another admin may have used it, or the learner withdrew it. Check Suggestions before adding it." |
| Audit log | "Accepted a learner's suggestion as the paper “{title}”." / "Accepted a learner's suggestion." / "Declined a learner's suggestion." |
| Privacy, Settings, export | 11.14.6 |

#### 11.14.9 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `accent` | `page` | "Suggest a paper or book" in the Reading description; the back links on `/suggest` and the admin pages | 4.83 | 9.57 |
| Text | `accent` | `surface` | "Suggest a resource for this task" (outside the `sunk` list box), "See it on …", "Open the item", URLs on admin cards | 5.25 | 8.82 |
| Text | `warn` | `warn-soft` | "Waiting" chip | 4.95 | 7.36 |
| Text | `accent` | `accent-soft` | "Accepted" chip | 4.61 | 6.42 |
| Text | `muted` | `sunk` | "Not added", "Declined", "Withdrawn" chips | 4.91 | 5.98 |
| Text | `warn` | `surface` | The limit line | 5.67 | 9.24 |
| Text | `danger` | `surface` | Field errors, form and card error lines, counter over its limit | 6.57 | 8.11 |
| Text | `ink` | `surface` | Titles, status lines, outcome lines, why text | 16.76 | 14.29 |
| Text | `muted` | `surface` | Hints, kind and sent lines, fact labels, "Not given" | 5.71 | 6.52 |
| Text | `ink` | `sunk` | "From a suggestion" panel | 14.42 | 13.11 |
| Text | `muted` | `page` | Page descriptions, "Decided" and "Waiting" sub lines | 5.25 | 7.07 |
| UI | `line-strong` | `surface` | Field and select borders, radio circles, secondary button borders | 3.93 | 3.68 |
| UI | `accent` | `surface` / `page` | Checked radio, focus rings | 5.25 / 4.83 | 8.82 / 9.57 |
| UI | `danger` | `surface` | "Decline" button border, invalid field border | 6.57 | 8.11 |

Lowest text pair: 4.61 (the "Accepted" chip, light). Every pair is already in 2.2 or 11.8.

#### 11.14.10 Accessibility (the checklist, applied)

- **Live regions:** on `/suggest`, one `role="status"` line per card (`empty:sr-only`, present from the first render, filled only after Send or Withdraw) and one `role="alert"` error line per card. The limit line is not live (it's there on load); the counter is not live. Admin results use the page's info banner (`role="status"`), as every admin action; Dialog errors are `role="alert"`.
- **Focus:** never falls to the page body. Send keeps focus on its button; a field problem moves it to the field; Withdraw moves it to the next Withdraw, the one above, or the card `h2`; Decline moves it to the next or previous "Use as draft" or the "Waiting" `h2`; saving from a suggestion follows 11.4. After a client navigation, focus goes to the page `h1` as everywhere.
- **Keyboard:** native form controls and links, in DOM order; arrow keys inside the radio group; Enter in a text field sends; Escape closes the Decline dialog (as Cancel).
- **Names:** every field has a visible label; hints and errors through `aria-describedby`. Repeated controls name their row: "Withdraw “{title}”", "Use as draft: “{title}”", "Decline “{title}”", "Suggest a resource for this task, {task title}", "See it on Reading: “{title}”". Visible text is always part of the name (WCAG 2.5.3).
- **Targets:** fields, selects, radio cells, buttons and the back links 44 px; `sm` buttons have a 44 px hit area; "Suggest a resource for this task" and "See it on …" are 44 px tall; the Reading link and URLs on cards are text links in sentences or lines (WCAG 2.5.8).
- **Headings:** `/suggest` has one `h1` and two card `h2`s. The admin page has `h1`, the `h2`s "Waiting" and "Decided", and an `h3` per card.
- **Not colour alone:** every chip has words; the limit line and errors are sentences.
- **Learner text:** shown as text only, never HTML; titles inside sentences are isolated with `<bdi>`; URLs are shown in full with `dir="ltr"`.
- **Reduced motion:** only the existing button spinner (`motion-safe`).

#### 11.14.11 What the back end provides (names from the brief and the draft migration, 2026-12-06)

1. **Table `content_suggestion`** (draft `0008`): as the plan, with the "by" text in `by_line`. No withdrawal date is stored, which is why a withdrawn row says "You withdrew it." with no date.
2. **`suggestContent(input)`**: `{ kind, taskId?, title, url, by, why }`. Session and active-user checks, M6a field rules (`cleanUrl`, lengths, the task must exist). Returns the new row in the `getMySuggestions()` shape. Errors:
   - `invalid` with `field` (`kind`, `taskId`, `title`, `url`, `by`, `why`) and the 11.14.2 message;
   - `duplicate` with `field: "url"` and a ready message for the three cases in 11.14.2 (built on the server, which knows where the match is). **A match on a draft must not send the draft's title or place to the learner**;
   - `limit` (a sixth waiting one); `signed-out`; `failed`.
3. **`withdrawSuggestion(id)`**: own rows only, waiting only. Returns the updated row. Errors `not-waiting` (proposed, below), `signed-out`, `failed`. No audit row.
4. **`getMySuggestions()`**: newest first, the caller's own rows: `id`, `kind`, `taskId`, `taskTitle`, `title`, `url`, `by`, `why`, `status`, `createdAt`, `decidedAt`, and for accepted rows `item: { href, state: "published" | "draft" | "hidden" } | null` (`contentItemHref` for the link). Nothing about who decided.
5. **`getSuggestionsForAdmin({ offset })`** (`content.manage`): `waiting` (all, oldest first) and `decided` (accepted and declined, `decided_at` newest first, 50 per page with `nextOffset`); withdrawn rows left out. Each row: the fields above, `suggestedBy` as `AdminPerson` (for `PersonCell`), `decidedBy: { name } | null`, `contentItemId`.
6. **`getSuggestionForDraft(id)`** (proposed name; `content.manage`): the prefill values plus the suggester's name, username and `createdAt`, or `null` when unknown or not waiting.
7. **`getWaitingSuggestionCount()`** (`content.manage`): one indexed count (`content_suggestion_status_created_idx`), cached per request, for the tab and the Suggestions link.
8. **`declineSuggestion(id)`** (`content.manage`): waiting only; sets `declined`, `decided_at`, `decided_by`; writes `suggestion_declined`. Errors `not-waiting`, `forbidden`, `signed-out`, `failed`.
9. **`createContentItem(input, suggestionId?)`**: with an id, in the same transaction, checks the suggestion is still waiting, sets it `accepted` with the new item's id, `decided_at`, `decided_by`, and writes `suggestion_accepted` (details: both ids only). If it isn't waiting: `not-waiting` and nothing saved. Publish straight from the add page goes through this too (it creates first, 11.4).
10. **One error code more than the brief's list: `not-waiting`.** Withdraw, Decline and "save from a suggestion" each need to tell "someone else already acted" apart from a broken connection, because the right answer is to refresh, not to try again. `conflict` is taken by the stale-tab guard, whose form reacts with "Load their version", which would be wrong here.
11. **Revalidation:** Send and Withdraw refresh `/suggest`; Decline and an accepting save refresh `/admin/content/suggestions`, `/admin/content` and the admin layout's count.
12. **Download my data:** `suggestions` as in 11.14.6. **Account deletion:** rows go with the account (the cascade); items made from them stay.
13. **Audit sentences** (11.14.6) in `lib/admin-format.ts`: the accepted one needs the item's kind and current title from its id.

#### 11.14.12 Open questions (for the lead)

1. **`/suggest` stays out of the menu.** Reached only from Reading and the task lists (11.14.1). A learner who wants to check a status goes through one of them. The alternative is a row in the More sheet's second group and the sidebar, which every user would see on every page.
2. **Withdraw is one tap**, with no Dialog: nothing is lost and the link can be suggested again. Confirm.
3. **Admins don't see withdrawn suggestions** (11.14.4). Showing them as a third chip under Decided is easy if the owner wants a full record.
4. **Duplicate of a draft:** the plan's message names where a link already is. For a draft, learners get "An admin is already adding this link." with no title or place, because drafts are admin-only. Confirm, and the back end must build the message that way.
5. **New error code `not-waiting`** (11.14.11, item 10). Say if the back end would rather reuse `not-found` with its own message.
6. **Saving from a suggestion that stopped waiting is refused** (nothing saved, values kept). The alternative is to save the item anyway and ignore the suggestion, which could add a link a learner just withdrew, or one another admin just added.
7. **"In short" on the privacy page** (11.14.6): not in the plan's list, but without it the summary under-states what admins see. Recommended.
8. **The Reading entry is a link inside the description**, not its own line (11.14.3). If the owner wants it more visible, the fallback is a 44 px link line under the description, the same look as the roadmap's.
9. **The Content tab count hides at 0**, unlike the Waitlist tab's "0" (11.14.1).

### 11.15 Job applications (M8a, v0.14)

Scope and rules: `M8-DESIGN.md` v0.2, approved by the owner on 2026-12-09 with their answers (one optional Contact line; applications in the Claude export; the nine stages kept). This subsection decides how it looks, reads and behaves. Written on 2026-12-09 from the scope and the code; no screens yet. **No new colour tokens**: every pair but one is already in section 2.2, and the new one (`warn` on `page`) is computed in 11.15.10. **One new icon**, `ClipboardListIcon` (lucide "clipboard-list"), because every menu item has an icon beside its label (3.2) and Career already uses the briefcase; two identical icons next to each other in the sidebar would tell the two apart by label alone.

**Words.** The section is **"Jobs"** (menu, Settings, `h1`). One entry is an **"application"**. Its place in the process is its **"stage"** (never "status" on screen). An application's name in sentences and accessible names is **"{role} at {company}"** ("AI Engineer at Example Corp"), with each part wrapped in `<bdi>`. Open stages are Interested, Applied, Screening, Interviewing and Offer; closed ones are Accepted, Rejected, Withdrawn and No reply. Examples use made-up companies and people only ("Example Corp", "Sample Labs", "Pat Example").

**Privacy rule for every screen here:** applications are seen by the person and nobody else. No admin page, count or audit sentence mentions them. Company and role never go into a page address or a page `<title>`: titles show in tab strips while sharing a screen in an interview, and addresses reach the host's request logs.

#### 11.15.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| The stage on a list row | **The stage select is the stage display**; no chip beside it (a deviation from the scope's "stage as a chip"; open question 1) | A chip and a select both saying "Applied" on every row doubles the reading for no gain. With nine stages and no good colour for most of them (filled `ok` means done, `now` means current, red means a problem; section 4, StatusChip), the chip would be a grey pill repeating the select. Offline, where the select is disabled, it keeps full-contrast text (below), so the stage stays readable |
| How the stage select saves | **At once, like a tick**: 500 ms after the last change, or on blur if sooner. The value changes on screen immediately | "Saves at once" from the scope. The short wait stops a desktop keyboard user stepping through a closed select with the arrow keys (each step fires `change` in Chrome and Firefox on Windows) from saving, and recording in the history, every stage they passed. Picking from the open list saves half a second later |
| A row whose stage moves it to the other list | **Stays where it is for the rest of the visit**, with a line "Moves to Closed the next time you open Jobs." | A row jumping into a collapsed fold under the person's thumb loses their place and their focus. They can also change it back at once |
| Add application | **A short form that opens in place**, under the button, not a page or a Dialog | Four fields. On a phone after spotting a posting: tap, paste, type two words, save. No focus trap, no navigation. The full form is on the application's page |
| List layout | **Rows in a card at every width** (like the section pages), reflowing to three columns from `md`; **not** a DataTable | Each row holds a live select and up to three short lines; the section pages' row pattern already handles that at 320 px, and one DOM means one set of tests. 3.4's "tables from 1280" rule is for read-only admin lists |
| Closed applications | **A CollapsibleCard "Closed (N)", closed on every visit**, opened automatically while a search or stage filter has matches in it | As scoped ("collapsed"). Not remembered per device: it's opened rarely, and a remembered open fold would push nothing useful above the fold |
| The edit page's layout | **Stage first** (its own card, saves at once), then the form (Next step, then Details) with one Save, then Stage history, then Delete | The two edits made most often (stage, next step) are first at 390 px. Keeping the at-once stage select out of the form means nobody wonders whether Save is needed for it |
| Page `<title>` of `/jobs/{id}` | **"Job application · FDE Journey"**, not the company | Screen sharing in an interview shows tab titles; browser history syncs them |
| "N next steps due this week" | As scoped, **plus "· 2 overdue"** when any open application's next step is past its date, this week or earlier (the back end's `overdue`; open question 2) | On a Monday, a step due last Friday would otherwise leave "Nothing due this week" on screen while it's still undone. The two numbers can share an application (due Monday, read on Wednesday); each is true on its own |
| Menu count | **The number of open applications**, as a single number, hidden at 0 (open question 4) | Jobs has no "done of total". The open count is the size of the working list |

#### 11.15.2 The menu and the Settings switch

**Menu** (3.2 and 3.5). A new section `jobs`, after Career in `NAV_HREFS` and `SECTIONS`: `{ href: "/jobs", label: "Jobs", countKey: "jobs", Icon: ClipboardListIcon }`.
- **Icon:** `ClipboardListIcon`, lucide "clipboard-list", added to `components/icons.tsx` like the others (paths copied from `lucide-static`; check the current version on npm and note it in the comment), 1.75 px stroke, `aria-hidden`.
- **Sidebar:** a 44 px link like the others, current on `/jobs` and every `/jobs/...` page (`isCurrentSection` already matches by prefix). **Count:** the number of open applications (`num`, `muted`), shown only when above 0; read as "Jobs, 5 open" (the visible number `aria-hidden`, a visually hidden ", 5 open"). Nothing at 0, as the Content tab's count (11.14.1).
- **Bottom bar and More sheet:** Jobs is a visible section like Career, so the existing rule places it (3.5). Owner: the bar stays Home, Roadmap, Reading, Scaler, More; Jobs is the row after Career in the sheet. A person who turns on Jobs and turns off enough others gets it in the bar ("Jobs" fits a cell; no short label needed).
- **Height:** the owner's sidebar has 13 links (Home, Insights, eight sections, Notifications, Settings, Admin). Estimated at about 830 px with the lockup and the foot, so it still fits at 1280×900 (to check on the build); below that the nav part scrolls (3.5, v0.7). The owner's More sheet grows by one 52 px row (about 580 px in all); the sheet-height rule (3.1) scrolls it in landscape.
- **Hidden-section banner:** `hiddenSectionBanner("jobs")` gives "You've hidden Jobs from your menu." with "Turn it back on in Settings", on `/jobs` and `/jobs/{id}`, as on the other sections (section 5). No nav item is current then.
- **First-visit banner on Home** (section 8): Jobs joins the list of sections that are off, short label "Jobs": "Want Scaler, Projects, Career or Jobs too? Turn them on in Settings." No other Home change: Jobs has no tile and no NowPanel part in M8a.

**Settings, Sections card** (section 5): a new switch row after Career, the last row (after the locked Courses & badges row and the others, in menu order).
- Label "Jobs"; description "Job applications: where each one stands and the next step." Off for new users; on for the owner (migration 0009).
- It behaves as every switch row (section 4, Switch): changes at once, "Couldn't save this change." with Try again, disabled offline. Turning it off never deletes anything; the card's sub line already says so.

#### 11.15.3 The page `/jobs`

Route `app/(app)/jobs`, `<title>` "Jobs · FDE Journey". The usual app frame and the 960 px column. It reads the person's settings (for the hidden banner) and their applications inside one Suspense boundary; the PageHeader renders at once. The page includes the existing `MidnightRefresh`, so "Due today" becomes "Overdue by 1 day" at the person's midnight (M5c).

Order (the same at every width):
1. **PageHeader:** `h1` "Jobs"; description "The roles you're applying for: where each one stands and what to do next. Admins never see these."
2. **Banners** (hidden section, offline, save failed, signed out, the Delete result; section 6 order).
3. **Summary** (only when there's at least one application; part of the streamed content):
   - The **due line**, `type-body-strong text-ink`: "3 next steps due this week", "1 next step due this week", or "Nothing due this week." (`dueThisWeek`: due Monday to Sunday of this week, overdue days of this week included). When any open application's next step is past its date, it adds " · 2 overdue" ("1 overdue"; `overdue`, this week's and earlier). "This week" is Monday to Sunday in the person's time zone (M5c), as on Insights. Only open applications count.
   - **Stage counts**, a `Facts` list (section 4): "Interested 3", "Applied 5", "Screening 1", "Interviewing 2", "Offer 0". All five open stages always show, zeros included, so the line keeps its shape. Counts are for every application, whatever the search or filter.
4. **"Add application"** (primary Button with the 20 px `PlusIcon`, `w-fit`), its status line, and the limit line at 300 (11.15.4). When open, the add form card takes the button's place.
5. **Toolbar** (search and stage), hidden when there are no applications (as the Content list, 11.3).
6. **Card "Open"** with its rows.
7. **CollapsibleCard "Closed (N)"**, only when N is above 0.
8. **EmptyState** when there are no applications, or when the search and filter hide everything.

```
390 px                                        1280 px (content column 960 px)
+------------------------------------+        +--------------------------------------------------------------------------+
| Jobs                         (h1)  |        | Jobs                                                               (h1)  |
| The roles you're applying for:     |        | The roles you're applying for: where each one stands and what to do      |
| where each one stands and what to  |        | next. Admins never see these.                                            |
| do next. Admins never see these.   |        | 3 next steps due this week · 1 overdue                                   |
| 3 next steps due this week ·       |        | INTERESTED 3  APPLIED 5  SCREENING 1  INTERVIEWING 2  OFFER 0            |
| 1 overdue                          |        | [+ Add application]                                                      |
| INTERESTED 3  APPLIED 5            |        | [Search jobs…                                  ] [All stages   v]        |
| SCREENING 1  INTERVIEWING 2        |        | +----------------------------------------------------------------------+ |
| OFFER 0                            |        | | Open                                                             11  | |
| [+ Add application]                |        | | Soonest next step first.                                             | |
| [Search jobs…      ] [All stages v]|        | |----------------------------------------------------------------------| |
| +--------------------------------+ |        | | Example Corp           Next: Send take-home        [Applied      v] | |
| | Open                        11 | |        | | AI Engineer            Overdue by 2 days           jobs.example.com ↗| |
| | Soonest next step first.       | |        | |----------------------------------------------------------------------| |
| |--------------------------------| |        | | Sample Labs            Next: Prep system design    [Interviewing v] | |
| | Example Corp                   | |        | | Forward Deployed Eng.  Due today                   careers.sample… ↗ | |
| | AI Engineer                    | |        | |----------------------------------------------------------------------| |
| | Next: Send take-home           | |        | | Demo Systems           No next step yet            [Interested   v] | |
| | Overdue by 2 days    (danger)  | |        | | Solutions Engineer                                                   | |
| | [Applied      v] jobs.example… ↗ |        | +----------------------------------------------------------------------+ |
| |--------------------------------| |        | +----------------------------------------------------------------------+ |
| | Sample Labs                    | |        | | › Closed (4)                                                         | |
| | Forward Deployed Engineer      | |        | |   Accepted, rejected, withdrawn or no reply.                         | |
| | Next: Prep system design round | |        | +----------------------------------------------------------------------+ |
| | Due today                      | |        +--------------------------------------------------------------------------+
| | [Interviewing v] careers.sam… ↗| |
| +--------------------------------+ |
| +--------------------------------+ |
| | › Closed (4)                   | |
| |   Accepted, rejected, withdrawn| |
| |   or no reply.                 | |
| +--------------------------------+ |
+------------------------------------+
```

**Card "Open"** (`Card`): head `h2` "Open" with a Count-like number on the right (`num`, `muted`, "11"; visually hidden " applications", "1 application"), sub line "Soonest next step first." Rows in a `<ul>`, 1 px `line` dividers.
- **Order** (as built in `jobsOverview`): by next step due, soonest first (overdue ones are therefore first), the same date most recently changed first; then the open applications with no due date, most recently changed first (a new one is at the top of those).
- **Empty** (no open applications, some closed, no search or filter): one line in the card body, "No open applications. Closed ones are below." (`small`, `muted`, padding 12 px 16 px).

**CollapsibleCard "Closed (N)"** (section 4, CollapsibleCard: an `h2` holding the button, `aria-expanded`, stretched hit area). Title "Closed (4)", sub line "Accepted, rejected, withdrawn or no reply.", no chip or count group (the count is in the title, as the scope words it). Closed on every visit (not stored); forced open while a search or stage filter is active and matches a closed row, as modules are. Rows: most recently changed first (`updatedAt`).

**Row anatomy** (`<li>`, padding 12 px 16 px, `grid gap-1`; from `md` a three-column grid `md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_10rem] md:gap-x-4`):
1. **Who** (column 1): one link to `/jobs/{id}` (same tab, no arrow) holding two block lines: the company (`type-body-strong text-accent underline underline-offset-2`) and the role (`type-body text-ink`), both `[overflow-wrap:anywhere]`. The whole two-line block is the target. Its name is "Example Corp, AI Engineer" (a visually hidden comma between the lines; the name is the visible text). Hover: the role underlines too.
2. **Next step** (column 2; open rows only):
   - "Next: Send take-home": "Next:" in `muted`, the step in `ink`, `type-small max-w-[34em] [overflow-wrap:anywhere]`. With no next step: "No next step yet" (`type-small text-muted`).
   - The **due line** under it, `type-small`, only when there's a date (wording in 11.15.4).
   - Closed rows have no next-step part: the step isn't due any more. It stays saved and shows on the edit page.
3. **Stage and posting** (column 3 from `md`; below `md` a `flex flex-wrap items-center gap-x-3` row under the rest):
   - The **stage select** (11.15.5), `w-40` (160 px; the longest option, "Interviewing", needs about 136 px), so selects line up down the list.
   - The **posting link**, only when there's one: the host with `www.` dropped ("jobs.example.com"), `ExternalLink` style (`type-small text-accent underline`, "↗", visually hidden "(opens in a new tab)"), `dir="ltr"`, `[overflow-wrap:anywhere]`, `inline-flex min-h-11 items-center` (a 44 px target beside the select), `rel="noopener noreferrer"`. Name: "jobs.example.com, posting for AI Engineer at Example Corp (opens in a new tab)". From `md` it sits under the select.
   - Under them, only when needed: the row's **stage lines** (11.15.5): "Saving…", the failure line with Try again, or "Moves to Closed the next time you open Jobs."

**Search and stage filter** (section 4, Toolbar, with the stage select in the status filter's place):
- SearchField, placeholder **"Search jobs…"**, matching company, role and next step only (the scope), case-insensitive.
- **Stage** select (visually hidden label "Stage", natural width, 44 px): "All stages", then `<optgroup label="Open">` Interested, Applied, Screening, Interviewing, Offer, and `<optgroup label="Closed">` Accepted, Rejected, Withdrawn, No reply. A closed stage hides the Open card (no rows match) and opens the fold.
- Both in the address (`?q=`, `?stage=`, `history.replaceState`, tied to the page's own path, `syncFromUrl`), as on every page. The live region says "4 applications shown" ("1 application shown"), 400 ms after the last change.
- A card with no matching rows is hidden (Card rule). Nothing matches anywhere: EmptyState "Nothing matches this search or filter." with "Clear search and filter" (focus to the search field), the existing copy.
- At 320 px the toolbar wraps: search on its own row, the stage select under it at its natural width (3.4).

**EmptyState, no applications yet** (first visit, or after deleting the last one): summary and toolbar hidden; under "Add application", the dashed EmptyState "No applications yet. Add a role you're applying for, then keep its stage and next step up to date here." No button inside: "Add application" is right above it (as the Content list, 11.3).

**Skeleton** (while the streamed part loads; the PageHeader is already there): a 20 by 260 px bar (the due line), a 16 by 300 px bar (the facts), a 44 by 190 px block (the button), the toolbar block, then a card with four 96 px rows. `aria-busy="true"` and a visually hidden "Loading", pulsing only with `motion-safe` (section 4, Skeleton).

#### 11.15.4 Add application, due wording and the 300 limit

**The button.** "Add application" opens the form card in its place: the button is removed after focus has moved into the form (to "Company"), and comes back when the form closes, with focus on it. One "Add application" on screen at a time, so speech input and the links list never see two. It navigates nowhere, so it's a button.

**The form card** (`section aria-labelledby`, `CARD_STYLES`, `CardHead` title "New application", `h2` `tabindex="-1"`; `<form noValidate class="grid gap-5 px-4 pb-4">`; from `md` the four fields sit in two columns, `md:grid-cols-2`; the shared field look of 11.4):
1. **"Company"**. Hint "Up to 120 characters." Text field, `autocomplete="organization"`.
2. **"Role"**. Hint "Up to 120 characters." Text field, `autocomplete="off"`.
3. **"Link to the posting (optional)"** ("(optional)" `font-normal text-muted`, as 11.14). Hint "Starts with https://. Tracking parts such as utm_source are removed when you save." `type="url"`, `inputmode="url"`, `autocomplete="off"`, `spellcheck="false"`, placeholder "https://…".
4. **"Stage"**. Hint "Applied or later fills in today as the date you applied." The stage select (all nine, in their two groups), "Interested" selected.
5. The form error line (only after a failed save), `<p role="alert" class="type-small text-danger">`.
6. Buttons: **"Save application"** (primary, the form's only submit; Enter in a text field saves; loading "Saving…" with `Spinner`, `aria-busy`, full opacity) and **"Cancel"** (secondary). Below `md` stacked, full width, in that order; from `md` one row, left-aligned, gap 8 px.

**Checks** (as 11.4: format and length on blur when the field isn't empty; "required" only on save; on a failed save nothing is saved, focus moves to the first field with a problem, and the form line reads "Fix the 2 problems above, then save again." ("1 problem")). Messages are in 11.15.6 and shared with the edit page.

**Results and focus**

| Action | Line (under the button, `role="status"`, or the form's error line) | After | Focus |
|---|---|---|---|
| Save, OK | Status "Added AI Engineer at Example Corp." then the link **"Add details"** to `/jobs/{id}` (`type-small font-semibold text-accent underline`, `inline-flex min-h-11`; name "Add details: AI Engineer at Example Corp"). When tracking parts were removed: "Added AI Engineer at Example Corp. Removed tracking parts from the link: utm_source." | The form closes and empties; the new row appears in its place in the list (with no date: the top of the undated open rows); the summary updates | "Add application" |
| Save, field problem (client or `invalid`) | The field's message; the form line "Fix the 1 problem above, then save again." | Typed values stay | The field |
| Save, `limit` | Form line "You have 300 applications, the most you can keep. Delete one you no longer need, then add this one." (as built) | Typed values stay | Stays on "Save application" |
| Save, `failed` | Form line "Couldn't save the application. Check your connection and try again." | Typed values stay | Stays on "Save application" |
| Save, `signed-out` | `save.markSignedOut()` (the error banner with "Sign in") | Typed values stay, readable | Unchanged |
| Cancel | Nothing | The form closes and empties | "Add application" |

The status line is in the DOM from the first render, empty (`empty:sr-only`, 10.10.2 part 4); it clears when the form opens again. Escape in the form does nothing special (closing it would throw away typing).

**The 300 limit.** When the person already has 300 applications (open and closed), a line shows under "Add application" from the first render: "You have 300 applications, the most you can keep. Delete one you no longer need to add another." (`type-small text-warn max-w-[34em]`, not live, in the button's `aria-describedby`). The button stays enabled (a disabled button can't say why; 11.14.2 did the same): the form opens, and saving gets the `limit` answer above. The line goes once one is deleted.

**Due wording** (rows only; dates in the person's time zone, from the server's "today"; days counted as calendar days):

| Due date | Text | Look |
|---|---|---|
| Before today | "Overdue by 1 day" / "Overdue by 12 days" | `danger`, weight 500. The words carry the meaning; the colour only repeats it |
| Today | "Due today" | `ink`, weight 500 |
| Tomorrow | "Due tomorrow" | `ink`, weight 500 |
| Later | "Due Fri 18 Dec"; another year: "Due Mon 4 Jan 2027" | `muted` |

No "this week" word on rows: the summary line counts the week. "Overdue" uses no icon and no chip (no new icons; the line is already unmissable in red words).

#### 11.15.5 Changing the stage (row and edit page)

**The select.** A native `<select>` (`SELECT_STYLES`, 44 px, 16 px text), options as the filter's minus "All stages": `<optgroup label="Open">` Interested, Applied, Screening, Interviewing, Offer; `<optgroup label="Closed">` Accepted, Rejected, Withdrawn, No reply. The groups tell people which choices move a row into Closed.
- **Name on a row:** a visually hidden `<label>` "Stage, AI Engineer at Example Corp" (each of up to 300 selects is told apart; there is no visible label text to contain). On the edit page the label "Stage" is visible.
- **Saving:** the value changes on screen at once. 500 ms after the last change (or on blur, if sooner) the page saves the value showing then. One save at a time per application: a change made while a save is running is saved when it returns, and only the latest value. Nothing is saved if the value is back to the saved one.
- **Offline, signed out:** `disabled`, but **at full opacity in the read-only look** (`bg-sunk`, `text-ink`, `border-line-strong`, `cursor: not-allowed`), an exception to the shared 0.5 rule like the NoteEditor's read-only fields: the stage must stay readable. The page's banner explains why it can't change.

**On a row**
- **Saving:** no visible line unless the save takes over 1 s, then "Saving…" (`type-small text-muted`) under the select, as a closed note row (section 4, NoteEditor).
- **Saved:** no visible line. A visually hidden polite live region for the page announces "Stage saved: Screening, AI Engineer at Example Corp." (the debounce means the save is no longer the moment of choosing, so it's worth confirming).
- **Moved list** (open to closed, or back): the row stays in place for the rest of the visit, and a line appears under the select, `type-small text-muted`: "Moves to Closed the next time you open Jobs." ("Moves to Open …"). The same if the new stage no longer matches the stage filter: the row stays until the search or filter changes. The summary's counts and the menu count follow the saved stage at once; the fold's "(N)" counts the rows actually in it, so it matches what opens. Mechanism: the list (a client component) keeps a per-visit map of rows whose placement is held; it's cleared when the search or filter changes, when the page is shown again after leaving it (it's a kept page), and on reload.
- **Failed:** the select goes back to the saved stage, and a line appears under it, `type-small text-danger`: "Couldn't save the stage. It's still Applied." with the "Try again" inline text button (44 px; `aria-describedby` the words). Try again moves focus to the select first, then saves the stage that failed. The page's save-failed banner shows too (section 6). Not retried by itself.
- **`not-found`** (deleted in another tab): the line "This application was deleted in another tab or on another device." and the row leaves on the next refresh; focus moves to the next row's stage select, else the previous one's, else the "Open" `h2`.
- **`signed-out`:** `save.markSignedOut()`; every write control on the page is disabled.

**On the edit page** (Card "Stage", 11.15.6): the same save rules, with the visible label "Stage", the hint "Saves as soon as you choose. The first move to Applied or later fills in the date you applied.", and a status line under the select (`num` style as NoteEditor, at least 44 px tall so Try again fits):
- "Saving…" (`muted`, shown, not announced), then "Saved." (`muted`, announced, clears after 2.5 s), or, when the server filled in the date you applied: "Saved. The date you applied is set to 9 Dec 2026." (stays until the next change).
- Failed: "Couldn't save the stage. It's still Applied." (`danger`) with Try again (focus to the select first).
- After a save, the Stage history card gains its new line, and the form's "Applied on" field takes the server's date **only if the person hasn't edited that field**; edited text is never overwritten.

**Applied on, filled in by the server** (as built, `fillsAppliedOn`). When an application's stage is saved as Applied or later and "Applied on" is empty, the server sets it to today in the person's time zone. **Withdrawn is the exception**: people withdraw an interest before applying, and a filled-in date would then be wrong (open question 3). The page knows the date was filled in by comparing `appliedOn` before and after the save.

#### 11.15.6 The application's page (`/jobs/{id}`)

Route `app/(app)/jobs/[id]`, `<title>` "Job application · FDE Journey" (11.15.1). Scoped to the session user: an unknown id, a malformed one or another person's shows the in-app not-found (section 5; it never says whether the id exists). **Column: at most 640 px**, left-aligned in the 960 px column, as Settings and the Content form. The same layout at every width. Read `[id]` on the server and key the form by it, so going from one application to another while Next keeps the page mounted starts a fresh form (the conventions skill's Cache Components rule).

Order:
1. **Back link** "← Jobs" (`BackLink`), to `/jobs`.
2. **PageHeader:** `h1` "AI Engineer at Example Corp" (the saved values; `[overflow-wrap:anywhere]`; updates after a save). Facts: "Added" "4 Dec 2026", "Last changed" "9 Dec 2026" (dates in the person's time zone).
3. **Banners** (hidden section, offline, signed out, "Loaded the saved version…", failures that aren't the form's).
4. **Card "Stage"** (`h2`): the stage select, hint and status line (11.15.5).
5. **The form** (`<form noValidate>`), in two cards, then its error line, the stale-tab message (below), "Save changes" and the form's status line:
   - **Card "Next step"** (`h2`): Next step, Next step due (side by side from `md`: `md:grid-cols-[minmax(0,1fr)_12rem]`).
   - **Card "Details"** (`h2`): Company, Role, Link to the posting, Where you found it, Applied on, Contact, Notes.
6. **Card "Stage history"** (`h2`).
7. **Card "Delete application"** (`h2`).

```
390 px                                        1280 px: the same column, 640 px wide, left-aligned in 960
+------------------------------------+
| ← Jobs                             |
| AI Engineer at Example Corp  (h1)  |
| ADDED 4 Dec 2026                   |
| LAST CHANGED 9 Dec 2026            |
| +--------------------------------+ |
| | Stage                          | |
| | Stage                    (lbl) | |
| | Saves as soon as you choose. … | |
| | [Screening                  v] | |
| | (status line)                  | |
| +--------------------------------+ |
| +--------------------------------+ |
| | Next step                      | |   from md: [Next step     ] [Due     ]
| | Next step (optional)           | |
| | [Send take-home              ] | |
| | Next step due (optional)       | |
| | [11/12/2026                  ] | |
| +--------------------------------+ |
| +--------------------------------+ |
| | Details                        | |
| | Company / Role                 | |
| | Link to the posting (optional) | |
| | Where you found it (optional)  | |
| | Applied on (optional)          | |
| | Contact (optional)             | |
| | Notes (optional)               | |
| | 212 of 4,000 characters        | |
| +--------------------------------+ |
| [        Save changes          ]   |
| (status line)                      |
| +--------------------------------+ |
| | Stage history                  | |
| | Interested    1 Dec 2026       | |
| | Applied       2 Dec 2026       | |
| | Screening     6 Dec 2026       | |
| +--------------------------------+ |
| +--------------------------------+ |
| | Delete application             | |
| | Deletes this application and … | |
| | [Delete application]  (danger-secondary)
| +--------------------------------+ |
+------------------------------------+
```

**Fields** (the shared look of 11.4: label `body-strong`, "(optional)" in `font-normal text-muted`, hint `small muted` between label and field, `aria-describedby` = hint then error; `w-full max-w-full`; 16 px text):

| Field | Control | Hint |
|---|---|---|
| Next step (optional) | Text, `autocomplete="off"` | "The next thing to do, such as “Send take-home” or “Prep system design round”. Up to 200 characters." |
| Next step due (optional) | `type="date"`, `max-w-[12rem]` below `md` too | "Needs a next step." |
| Company | Text, `autocomplete="organization"` | "Up to 120 characters." |
| Role | Text | "Up to 120 characters." |
| Link to the posting (optional) | `type="url"`, as the add form | "Starts with https://. Tracking parts such as utm_source are removed when you save." |
| Where you found it (optional) | Select: "Not set" (empty), "Company site", "Job board", "LinkedIn", "Referral", "Recruiter", "Other" | None |
| Applied on (optional) | `type="date"`, `max-w-[12rem]` | "Filled in with today the first time the stage moves to Applied or later. Change it if you applied on another day." |
| Contact (optional) | Text, `autocomplete="off"` | "A name or a profile link. Don't keep phone numbers or email addresses here." (the scope's words) |
| Notes (optional) | Textarea (`TEXTAREA_STYLES`, `min-h-[160px]`), then the counter "212 of 4,000 characters" (`type-num text-muted`, `danger` when over; in `aria-describedby`, not live) | "Anything worth keeping, such as what they asked or what to prepare. Up to 4,000 characters. Don't keep phone numbers or email addresses here." |

Dates use the native date field: the phone's own picker, the browser's own format, and an empty value when cleared. The contact line is plain text everywhere, never turned into a link.

**Field messages** (shared with the add form; the server answers `invalid` with `field` and the same words; the client adds "This has 131." because it has the text):

| Field | Problem | Message |
|---|---|---|
| Company | Empty | "Add the company." |
| Company | Over 120 | "Company names can be up to 120 characters. This has 131." |
| Role | Empty | "Add the role." |
| Role | Over 120 | "Roles can be up to 120 characters. This has 131." |
| Link | Not https, or not a link | "Use a link that starts with https://" |
| Link | Over 2,000 | "Links can be up to 2,000 characters." |
| Link | Holds a user name or password | "Links can't include a user name or password." |
| Where you found it | Not on the list (server only) | "Choose where you found it, or leave it empty." (the build says "where it came from"; reword to the label's words) |
| Stage | Not on the list (server only) | "Choose a stage." (as built) |
| Applied on, Next step due | Not a real date, or outside 2000 to 2100 (server; the native field gives an empty value for a half-typed date) | "Use a real date between 2000 and 2100." (as built) |
| Contact | Over 200 | "The contact can be up to 200 characters. This has 214." |
| Next step | Over 200 | "The next step can be up to 200 characters. This has 214." |
| Next step due | A date with no next step | "Add the next step, or clear its due date." (as built, on the date field, which is the one focused) |
| Notes | Over 4,000 | "Notes can be up to 4,000 characters. This has 4,120." |

One-line fields are cleaned as content titles are (control and direction-override characters dropped, line breaks become spaces); the fields show the cleaned text after a save, with no message.

**Save changes** (primary, `w-fit` from `md`, full width below; always enabled, saving unchanged values is harmless; loading "Saving…"). The form sends the application's `updatedAt` as this page last had it (11.4's rule).

| Action | Form status line (`role="status"`) or form error line (`role="alert"`) | After | Focus |
|---|---|---|---|
| Save, OK | "Saved." (clears after 2.5 s); with tracking removed "Saved. Removed tracking parts from the link: utm_source." (stays until the next change) | Fields show the saved, cleaned values; `h1` and facts update; the page's `updatedAt` becomes the returned one | Stays on "Save changes" |
| Field problem | The field's message; error line "Fix the 2 problems above, then save again." | Typed values stay | The first field with a problem |
| `conflict` (stale tab) | See "Changed in another tab" below | | |
| `not-found` (deleted elsewhere) | Error line "This application was deleted, so your changes weren't saved." with the link "Go to Jobs" | Typed values stay, so they can be copied | Stays on "Save changes" |
| `failed` | Error line "Couldn't save your changes. Check your connection and try again." | Typed values stay | Stays on "Save changes" |
| `signed-out` | `save.markSignedOut()` | Fields become read-only (readable, copyable) | Unchanged |

**Changed in another tab** (11.4's stale-tab guard, adapted: there is only one person, so "their version" becomes "the saved version"):
- **When:** Save changes, after this application was saved, its stage changed or it was edited in another tab or on another device since this page got its copy. Nothing is saved.
- **What shows:** in the error line's place, above "Save changes": "This application was changed in another tab or on another device after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version." (`role="alert"`, announced again if it comes back), and under it a secondary **"Load the saved version"** (described by the message; full width below `md`; loading "Loading…"; disabled offline).
- **The typed values stay**, editable, until that button is pressed. Save stays enabled and gets the same answer again. Focus stays on "Save changes", never on "Load the saved version", so a second Enter can't throw the edits away.
- **"Load the saved version":** refreshes the page; fields, facts, the stage card and history are replaced by the saved application; the info banner reads "Loaded the saved version. Your edits were discarded."; focus moves to the `h1` (the button is gone). If the refresh fails: the error banner "That didn't work, and nothing was changed. Try again." and the edits stay.
- **The Stage card isn't guarded** (last change wins, like a tick), but it must not hide staleness: a stage save sends the page's `updatedAt`, and the page takes the returned one only when the server says the page's copy was current (`stale: false`, a proposed addition, 11.15.13 item 7). Otherwise the next "Save changes" is refused as above, which is right.

**Card "Stage history"** (`h2`; sub line "Oldest first. Each change of stage, with its date."): an `<ol>` of rows (`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3`, 1 px `line` dividers, padding 8 px 16 px, at least 40 px tall; not interactive): the stage (`type-body-strong`) and the date (`type-num text-muted`, "6 Dec 2026", in the person's time zone). The first row is where it started: the stage it was added with, on the date it was added. Going back shows as a row too ("Applied" after "Interviewing"). Several changes on one day are separate rows. Never times (the scope: dates only). It updates after each stage save. Screen readers hear each row as "Screening, 6 Dec 2026" (the date `span` is preceded by a visually hidden comma).

**Card "Delete application"** (`h2`): text "Deletes this application, its notes and its stage history for good. It can't be undone." (`small`, `muted`), then a `danger-secondary` Button "Delete application" (disabled offline).
- It opens the **destructive Dialog** (section 4; focus starts on Cancel; a backdrop click does nothing): title "Delete AI Engineer at Example Corp?"; body "This deletes the application, its notes and its stage history for good. It can't be undone."; buttons "Cancel" / "Delete" (`danger`, loading "Deleting…"; Cancel disabled and Escape ignored while pending).
- **Success:** the Dialog closes and the page moves to `/jobs` with `router.replace` (so Back doesn't return to a deleted page). There, the info banner (`role="status"`) reads "Deleted AI Engineer at Example Corp." Pass it through the app's client notices (`useNotices`), **never in the address** (company and role would reach the request logs). Focus goes to the `h1` "Jobs", as after any client navigation.
- **`not-found`** (already deleted in another tab): the same move to `/jobs`, with the banner "That application was already deleted."
- **`failed`:** the Dialog stays open with "Couldn't delete the application. Nothing was deleted. Try again." (`role="alert"`); focus stays on "Delete".
- **`signed-out`:** the Dialog closes; `save.markSignedOut()`.

Leaving the page with unsaved changes gives no warning (as the Content form; Later).

**Page states**

| State | What shows |
|---|---|
| Loading | Back link at once. Skeleton: a 32 by 280 px bar (the `h1`), a 16 by 200 px bar (facts), a card with a 44 px block (stage), a card with two 44 px blocks (next step), a card with five 44 px blocks and a 160 px block, a 44 by 160 px button. `aria-busy="true"` |
| Offline | Offline banner. Stage select disabled in the read-only look; "Save changes", "Load the saved version" and "Delete application" disabled; fields stay editable (nothing is lost, and Save works once back online). Nothing saves by itself on return: this form has an explicit Save |
| Signed out mid-visit | The error banner with "Sign in"; fields `readonly` with full-contrast text (NoteEditor's read-only look); buttons disabled |
| Hidden section | The page works; the hidden-section banner shows |
| Not found | The in-app not-found card (section 5) |
| Page error | The page error card (section 6) |

#### 11.15.7 Read-only and offline on `/jobs`

| State | `/jobs` |
|---|---|
| Offline | The offline banner (section 8). Stage selects disabled in the read-only look; "Add application" still opens the form, its fields work, "Save application" is disabled; posting links, search, filter, the fold and the links to each application all work |
| Signed out mid-visit | The error banner with "Sign in" (section 6). Every write control disabled; an open add form's fields become `readonly`, still readable and copyable |
| Read-only (not an active user) | Doesn't happen in practice: the gate sends such visitors to `/login` or `/waitlist`, and applications are only ever the session user's own, so there is nothing to show. Every Jobs action refuses on the server as the others do |
| Save failed (stage) | The row's line with Try again and the page's save-failed banner (section 6) |

#### 11.15.8 Responsive (320, 390, 768, 1280; light and dark)

| Width | `/jobs` | `/jobs/{id}` |
|---|---|---|
| 320 | Card rows 254 px inside; the stage select (160 px) and the host link wrap to two lines; summary facts wrap to three lines; toolbar on two rows; add form one column | 288 px cards; Next step and its date stacked; date fields 12 rem; Dialog buttons stacked |
| 390 | As in the layout above: rows stacked, select and host on one line when the host is short | As above |
| 768 | Rows in three columns (`md`); facts on one or two lines; add form fields in two columns | The 640 px column; Next step and its date side by side |
| 1280 | The 960 px column, three-column rows, facts on one line | 640 px, left-aligned in 960 |

- **No sideways scrolling, 320 to 1920:** company, role, next step, notes, contact, hosts and `h1` use `[overflow-wrap:anywhere]`; every select and field is `w-full max-w-full` except the row select (`w-40`, inside a column at least 254 px wide) and date fields (`max-w-[12rem]`); grid columns are `minmax(0, …)`.
- **Light and dark:** existing tokens only. The disabled stage select and the skeleton use `sunk`; everything else is `surface` or `page`.

#### 11.15.9 Privacy page, Download my data, Claude export and Settings

**Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit, the v0.6 rule). The scope asks the page to say that the Contact line may hold someone else's name, that only the person can see it, and that it's deleted with the application.
- "In short", third bullet: "Admins see counts and dates, and what you suggest to them; never your notes, links, Weekly notes, job applications or email address."
- "What's stored", a **new bullet after "What you add"**: "Job applications, if you use Jobs: the company, role, posting link, where you found it, stage, the dates you applied and your next step is due, your next step and notes, and each change of stage with its date. The optional contact line may hold someone else's name or profile link: only you can see it, and it's deleted with the application."
- "Where it's stored", the Vercel bullet's last sentence: "The app never writes your notes, links, job applications, email address or keys to these logs." (The back end must keep it true: no company, role or field text in log lines.)
- "Who can see it", the admin bullet's last sentence: "Never your notes, links, Weekly notes, job applications, time zone or email address."
- "Who can see it", the export key bullet: "… your ticks, notes, links, section choices, weekly goal, time zone and job applications (without their contact line), until you revoke the key in Settings."
- "Who can see it", the owner bullet: "… and they don't read your notes, links, Weekly notes or job applications." (approved by the owner on 2026-12-09, open question 6).
- "Download or delete your data", Download: "… the devices you get notifications on (each one's name and the date you added it), your suggestions, and your job applications with their stage history, as a JSON file (a plain text format other apps can read)."
- Delete: "… removes your account, progress, notes, activity, settings, suggestions, job applications, export keys, notification devices and sign-ins at once. …" (the rest unchanged).

**Settings card texts** (`components/settings/DataCards.tsx`):
- Your data: "Download everything you've saved: your GitHub profile details, ticks, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history, the devices you get notifications on, your suggestions and your job applications. It comes as a JSON file (a plain text format other apps can read)."
- Claude export keys, first sentence: "An export key lets Claude (the AI assistant) read your progress (ticks, notes, links, section choices, weekly goal and time zone) and your job applications, without their contact line." (The rest unchanged.)
- Delete account: "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings, suggestions, job applications, notification devices and sign-ins. It can't be undone, so download your data first if you want a copy." Dialog body: "This deletes your progress, notes, links, Weekly notes, settings, suggestions, job applications, notification devices and sign-ins at once. It can't be undone."
- The Settings PageHeader description doesn't change (the Sections card covers the switch).

**Download my data and the Claude export** (as built: `JobExport` and `ClaudeJobExport` in `lib/jobs.ts`): a top-level array of applications in both files, included whether or not the Jobs section is shown (it's the person's data either way; open question 8). No ids. **The Claude export leaves out `contact`** (the back end's choice, so a third party's name never leaves the app through a key; open question 10).
```json
{ "company": "Example Corp", "role": "AI Engineer", "url": "https://jobs.example.com/123",
  "source": "job_board", "status": "screening", "appliedOn": "2026-12-02", "contact": "Pat Example",
  "nextStep": "Send take-home", "nextStepDue": "2026-12-11", "notes": "Asked about evals.",
  "createdAt": "2026-12-01T05:10:00.000Z", "updatedAt": "2026-12-06T09:00:00.000Z",
  "history": [ { "from": null, "to": "interested", "at": "2026-12-01T05:10:00.000Z" },
               { "from": "interested", "to": "applied", "at": "2026-12-02T04:00:00.000Z" },
               { "from": "applied", "to": "screening", "at": "2026-12-06T09:00:00.000Z" } ] }
```
Empty text fields are `""`, empty dates and source `null`; no applications is `[]`. Values are the stored keys (`no_reply`, `company_site`), not the labels.

**Admin pages:** nothing changes. No count, column, filter or audit sentence mentions applications. "Last active" moves with Jobs saves, as with any save (`touchActivity`); that's a time, not content.

#### 11.15.10 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `page` | The due line, fact values | 15.41 | 15.50 |
| Text | `muted` | `page` | Page description, fact labels | 5.25 | 7.07 |
| Text | `accent` | `page` | "← Jobs" back link, "Add details" | 4.83 | 9.57 |
| Text | `accent` | `surface` | Company links, posting hosts, "Go to Jobs" | 5.25 | 8.82 |
| Text | `ink` | `surface` | Roles, next steps, "Due today", field text, history stages | 16.76 | 14.29 |
| Text | `muted` | `surface` | "Next:", "No next step yet", later due dates, hints, history dates, "Moves to Closed…" | 5.71 | 6.52 |
| Text | `danger` | `surface` | "Overdue by 2 days", field errors, failure lines, the Delete button | 6.57 | 8.11 |
| Text | `warn` | `page` | The 300 limit line (under "Add application", on the page) | 5.21 | 10.02 |
| Text | `ink` | `sunk` | A disabled stage select (read-only look), the info banner | 14.42 | 13.11 |
| Text | `accent-ink` | `accent` | "Add application", "Save application", "Save changes" | 5.25 | 8.69 |
| Text | `danger-ink` | `danger` | "Delete" in the Dialog | 6.57 | 8.66 |
| UI | `line-strong` | `surface` / `page` | Field and select borders, secondary buttons | 3.93 / 3.61 | 3.68 / 3.99 |
| UI | `line-strong` | `sunk` | The disabled select's border | 3.38 | 3.37 |
| UI | `accent` | `surface` / `page` | Focus rings | 5.25 / 4.83 | 8.82 / 9.57 |
| UI | `danger` | `surface` | `danger-secondary` border, invalid field border | 6.57 | 8.11 |

`warn` on `page` is the one pair not listed in 2.2 before (the limit line sits on the page, not in a card): light `#9a5600` on `#f3f6f5` is 5.21:1 and dark `#f0b35a` on `#0e1412` is 10.02:1 (WCAG 2.x formula, computed 2026-12-09). Lowest text pair: 4.83 (light `accent` on `page`).

#### 11.15.11 Accessibility (the checklist, applied)

- **Text contrast:** every pair above is 4.83:1 or more; UI pairs 3.37:1 or more.
- **Focus:** visible ring on every control, including the two-line row links and the date fields. Never falls to the page body: opening the add form focuses Company; Cancel and Save return to "Add application"; a field problem focuses the field; Try again focuses the select first; a deleted row's failure moves focus to the next or previous row's select, else the "Open" `h2`; Load the saved version and Delete move to the `h1` of the page that's showing. Below `lg`, `scroll-padding-bottom` keeps focused fields above the bottom bar (3.1).
- **Keyboard:** native controls only. Enter in a text field saves its form; Enter in Notes is a new line. Arrow keys on a closed stage select change the value and the save waits 500 ms (11.15.5). Escape closes the Delete Dialog (as Cancel) and does nothing in the add form.
- **Names (WCAG 2.5.3, visible text first):** "Add application"; "Save application"; row link "Example Corp, AI Engineer"; row select "Stage, AI Engineer at Example Corp" (no visible label on rows); posting link "jobs.example.com, posting for AI Engineer at Example Corp (opens in a new tab)"; "Add details: AI Engineer at Example Corp"; "Try again" described by its line; edit page select "Stage"; "Save changes"; "Load the saved version" described by the message; "Delete application"; the Dialog's "Delete" (its title names the application); fold button "Closed (4)"; menu link "Jobs, 5 open".
- **Labelled controls:** every field has a visible label except the row selects and the toolbar's search and stage select (visually hidden labels "Stage, …", "Search this page", "Stage"). Hints and errors through `aria-describedby`; errors set `aria-invalid`.
- **Status messages:** one polite live region on `/jobs` for stage saves ("Stage saved: …") and the filter count; the add form's status line (`role="status"`) and error line (`role="alert"`); on the edit page the Stage card's and the form's status lines (polite) and error lines (`alert`). "Saving…" is shown, never announced. Counters and the limit line are not live.
- **Targets:** fields, selects, buttons, the back link, posting links, "Add details", Try again and the fold head are at least 44 px tall; row links are two-line blocks at least 44 px tall.
- **Not colour alone:** "Overdue by 2 days" and "Due today" are words; the danger colour repeats them. Stages are words in the select.
- **Structure:** `/jobs` has one `h1`, `h2`s "Open" and "Closed (4)" (and "New application" while the form is open); `/jobs/{id}` has one `h1` and `h2`s "Stage", "Next step", "Details", "Stage history", "Delete application". The history is an `<ol>`; the rows a `<ul>`.
- **User text:** shown as text only, never HTML; company and role in sentences (status lines, banners, Dialog title, accessible names) wrapped in `<bdi>`; hosts with `dir="ltr"`.
- **Reduced motion:** only the existing button spinner and skeleton pulse, both `motion-safe`.
- **Zoom and reflow:** at 200% text zoom on a 1280 px laptop the page behaves as at 640 px (rows stacked), with no sideways scroll.

#### 11.15.12 Copy

| Where | Copy |
|---|---|
| Menu | "Jobs"; count "5" (name "Jobs, 5 open"), none at 0 |
| Settings, Sections | "Jobs" / "Job applications: where each one stands and the next step." |
| Home first-visit sentence | "Want Scaler, Projects, Career or Jobs too? Turn them on in Settings." (only the sections that are off) |
| Hidden banner | "You've hidden Jobs from your menu." + "Turn it back on in Settings" |
| `/jobs` header | `<title>` "Jobs · FDE Journey"; `h1` "Jobs"; "The roles you're applying for: where each one stands and what to do next. Admins never see these." |
| Summary | "3 next steps due this week" / "1 next step due this week" / "Nothing due this week."; "· 1 overdue" / "· 2 overdue"; facts "Interested", "Applied", "Screening", "Interviewing", "Offer" |
| Add | Button "Add application"; card "New application"; "Company" + "Up to 120 characters."; "Role" + "Up to 120 characters."; "Link to the posting (optional)" + "Starts with https://. Tracking parts such as utm_source are removed when you save."; "Stage" + "Applied or later fills in today as the date you applied."; buttons "Save application" ("Saving…"), "Cancel" |
| Add results | "Added AI Engineer at Example Corp." + "Add details"; "… Removed tracking parts from the link: utm_source."; "Couldn't save the application. Check your connection and try again." |
| Limit | Line "You have 300 applications, the most you can keep. Delete one you no longer need to add another."; error "You have 300 applications, the most you can keep. Delete one you no longer need, then add this one." |
| Toolbar | Placeholder "Search jobs…"; stage filter "All stages", groups "Open" and "Closed"; live region "4 applications shown" / "1 application shown"; no matches "Nothing matches this search or filter." + "Clear search and filter" |
| Lists | "Open" + "Soonest next step first."; "No open applications. Closed ones are below."; "Closed (4)" + "Accepted, rejected, withdrawn or no reply."; empty "No applications yet. Add a role you're applying for, then keep its stage and next step up to date here." |
| Row | "Next: {step}"; "No next step yet"; "Overdue by 1 day" / "Overdue by 12 days" / "Due today" / "Due tomorrow" / "Due Fri 18 Dec" / "Due Mon 4 Jan 2027" |
| Stages | "Interested", "Applied", "Screening", "Interviewing", "Offer", "Accepted", "Rejected", "Withdrawn", "No reply" |
| Stage saving | "Saving…"; announced "Stage saved: Screening, AI Engineer at Example Corp."; "Couldn't save the stage. It's still Applied." + "Try again"; "Moves to Closed the next time you open Jobs." / "Moves to Open the next time you open Jobs."; "This application was deleted in another tab or on another device." |
| Edit page | `<title>` "Job application · FDE Journey"; back link "Jobs"; `h1` "{role} at {company}"; facts "Added", "Last changed"; cards "Stage", "Next step", "Details", "Stage history", "Delete application" |
| Stage card | "Stage" + "Saves as soon as you choose. The first move to Applied or later fills in the date you applied."; "Saved." / "Saved. The date you applied is set to 9 Dec 2026." |
| Edit fields | The hints in 11.15.6; "Where you found it" options "Not set", "Company site", "Job board", "LinkedIn", "Referral", "Recruiter", "Other"; counter "212 of 4,000 characters" |
| Edit messages | The table in 11.15.6; "Fix the 2 problems above, then save again." ("1 problem"). `not-found` copy is chosen by context (row, form, Dialog), not the server's generic "That application isn't there any more. Reload the page." |
| Edit results | "Saved." / "Saved. Removed tracking parts from the link: utm_source." / "This application was deleted, so your changes weren't saved." + "Go to Jobs" / "Couldn't save your changes. Check your connection and try again." |
| Stale tab | "This application was changed in another tab or on another device after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version."; button "Load the saved version" ("Loading…"); banner "Loaded the saved version. Your edits were discarded." |
| Stage history | Sub line "Oldest first. Each change of stage, with its date."; rows "Screening" + "6 Dec 2026" |
| Delete | Card text "Deletes this application, its notes and its stage history for good. It can't be undone."; button "Delete application"; Dialog "Delete AI Engineer at Example Corp?" / "This deletes the application, its notes and its stage history for good. It can't be undone." / "Cancel", "Delete" ("Deleting…"); banner "Deleted AI Engineer at Example Corp." / "That application was already deleted."; failed "Couldn't delete the application. Nothing was deleted. Try again." |
| Privacy, Settings, exports | 11.15.9 |

#### 11.15.13 What the back end provides (names from the back end in progress, 2026-12-09: `lib/jobs.ts`, `lib/jobs-db.ts`, `lib/my-jobs.ts`, `app/actions/jobs.ts`)

1. **Sections** (built): `jobs` in `SECTIONS`, `SWITCHABLE_SECTIONS`, `DEFAULT_SECTIONS` (off), `OWNER_SECTIONS` (on) and `SECTION_LABELS` ("Jobs"). Still to do: `"/jobs"` in `NAV_HREFS` after `"/career"`, the `SECTIONS` nav entry with `ClipboardListIcon`, the Settings row's description, and **`SHORT_LABELS.jobs = "Jobs"`** for the first-visit sentence (the comment in `lib/nav.ts` leaves it to this spec: settled, "Jobs").
2. **Constants** (built, `lib/jobs.ts`, client-safe): `JOB_STAGES`, `JOB_OPEN_STAGES`, `JOB_CLOSED_STAGES`, `JOB_STAGE_LABELS`, `JOB_SOURCES`, `JOB_SOURCE_LABELS`, `JOB_LIMITS`, `JOBS_MAX` (300), `JOB_DATE_MIN` and `JOB_DATE_MAX`, `fillsAppliedOn`, `dueState(today, due)` (for the due wording of 11.15.4), `isOpenStage`, and `JOB_MESSAGES`. The stage field is called **`status`** in data and actions; the screen says "Stage".
3. **`getMyJobs()`** → `JobsOverview` (built): `today`, `week { start, end }`, `open` and `closed` already in the 11.15.3 order, `counts` per open stage, `dueThisWeek`, `overdue`, `total`, `max`. List rows are `JobListItem` (no contact or notes). The page builds the posting's host from `url`.
4. **`getMyJob(id)`** → `JobApplication | null` (built): every field plus `history: { from, to, at }[]` oldest first, whose first row has `from: null` (the stage it was added with, at `createdAt`). The Stage history card shows each row's `to` and the date of `at` in the person's zone. `null` → `notFound()`.
5. **`createJob(input)`** → `{ job, removedParams }` (built). The add form sends `{ company, role, url, status }`. Errors `invalid` with `field`, `limit`, `signed-out`, `failed`. `removedParams` feeds "Removed tracking parts from the link: …".
6. **`updateJob(id, input, loadedUpdatedAt)`** → `{ job, removedParams }` (built; `status` in `input` is ignored). Errors `invalid` with `field`, `conflict`, `not-found`, `signed-out`, `failed`.
7. **`setJobStage(id, stage)`** → `{ job }` (built). **Proposed addition:** an optional third argument, the page's `updatedAt`, and a `stale: boolean` in the answer (true when the row had changed since that time). The edit page takes `job.updatedAt` only when `stale` is false (11.15.6, "Changed in another tab"). Without it the page must choose between refusing its own next save (the built conflict message counts stage changes) and hiding another tab's edit. The row select on `/jobs` sends nothing extra. Writes a history row only when the stage changes (as built: `changed`).
8. **`deleteJob(id)`** → `{ deleted: true }` (built; history goes with it). Errors `not-found`, `signed-out`, `failed`.
9. **Menu count, still to do:** the number of open applications for the sidebar (one indexed count on (`user_id`, `status`), cached per request, failing quietly to no count, like the unread badge). `NavCount` today shows a done-of-total Count, so Jobs needs its own small variant (a single number, hidden at 0).
10. **Every action** (built): session and active-user checks, the person's own rows only (another person's id is `not-found`), read-only refusals, `touchActivity`, revalidation of `/jobs` and `/jobs/[id]`. Add the layout, for the menu count. Log lines carry names and codes only, never field text.
11. **Exports** (built): `JobExport` in Download my data, `ClaudeJobExport` (no `contact`) in `/api/export` (11.15.9).
12. **Rewordings** for `JOB_MESSAGES` (the comment there invites them):
    - `source`: "Choose where you found it, or leave it empty." (the label is "Where you found it").
    - `conflict`: "This application was changed in another tab or on another device after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version." (it pairs with the "Load the saved version" button; the built text says "reload").
    - The rest stay as built; the front end chooses its own copy for `not-found` by context (11.15.12).

#### 11.15.14 Open questions (for the lead)

**Decided 2026-12-09.** The lead took every recommendation below: 1 no chip, 2 yes, 3 Withdrawn never fills it, 4 open applications hidden at 0, 5 the 500 ms wait, 7 keep `?q=`, 8 include, 9 held placement, 11 the `stale` flag. The owner decided 6 (add "or job applications": "… and they don't read your notes, links, Weekly notes or job applications.") and 10 (leave the contact line out of the Claude export). The list is kept as asked.

1. **No stage chip on rows** (11.15.1): the select shows the stage. If the lead wants the scope's chip anyway: a `neutral` chip in the row's head (Accepted `ok`, the only "done and positive" stage), and the row select keeps its hidden label. Recommended: no chip.
2. **"· 2 overdue"** after the scope's "N next steps due this week" (11.15.3), from the back end's `overdue` (already built). Recommended: yes; without it a step due last Friday disappears from the summary on Monday.
3. **Withdrawn doesn't fill in "Applied on"** (11.15.5). The scope says "Applied or later", and Withdrawn sorts after Offer; the back end already leaves Withdrawn out (`APPLIED_ON_STAGES`). Recommended: keep it; a note in `M8-DESIGN.md` asks the lead to confirm.
4. **Menu count** = open applications, hidden at 0 (11.15.2). The alternative is no count, like Insights.
5. **The 500 ms wait before a stage saves** (11.15.5). Without it, arrow keys on a closed select on Windows save, and record in the history, every stage passed. Confirm that "at once" allows it.
6. **Privacy page, owner bullet:** add "or job applications" to "they don't read your notes, links or Weekly notes". It's a promise about the owner's own behaviour, so it needs their yes (11.15.9).
7. **Search text in the address** (`?q=`), as on every page, so reload and Back keep it. On a reload it reaches the host's request logs, which may then hold a company name. Recommended: keep it, for consistency; the alternative is `?stage=` only on `/jobs`.
8. **Exports while the section is hidden:** recommended to include applications anyway (hiding only tidies the menu; the data stays saved, as the scope says). As built, the exports don't look at the switch.
9. **A row whose stage moved stays in place for the visit** (11.15.5): it needs a small client-side "held placement" map. The simpler alternative, letting the row move at once, loses the person's place and focus.
10. **The Claude export leaves out the contact line** (the back end's choice). The owner chose "include applications"; leaving out a third party's name follows the scope's "as little third-party personal data as possible". Recommended: keep it, and the copy in 11.15.9 says so. Tell the owner.
11. **`setJobStage` with a `stale` flag** (11.15.13, item 7). Recommended; the alternative is that a stage change on the edit page makes the next "Save changes" there refuse with the stale-tab message.

## 12. Stars and In progress (v0.15)

Scope: approved by the owner on 2026-12-09 (through the lead), milestone **M9** in `PLAN.md`, one migration for both. A signed-in person can:
- **star** any item: mark it as important, to find it again;
- mark any item **In progress**: they've started it and not finished.

The parts: two toggles in every item row (beside the note button), "Starred" and "In progress" options in each page's status filter, a "Starred" card on Home, an "In progress" chip on certification cards, and an "In progress" card on Insights. Written on 2026-12-09 from the scope and the code; no screens yet. **No new colour tokens**: every pair is already in section 2.2 (12.9). **One new icon**, `StarIcon` (Lucide "star"; copy the path from `lucide-static` and note the version in its comment, as for `BellIcon`). The In progress toggle draws its own small circle (12.4).

**Rules.**
- Both are per person and private: admins never see them or count them.
- Both save at once, like a tick, and neither is progress: they add no activity (no `progress_event` row), so Insights' streaks, weekly chart, activity calendar and This month never move because of them.
- Stars and ticks are independent: a done item can stay starred, and starring never ticks or unticks anything.
- In progress and ticks are not independent: **ticking an item done clears In progress** (in the same save), unticking doesn't bring it back, and a done item can't be marked In progress (its toggle is hidden, 12.4).
- Stars and In progress are independent of each other.

**Words.** "Star" (the verb and the button) and "starred" (the state and the filter); never "favourite", "bookmark", "pin" or "flag". "In progress" (the toggle, the filter, the chip, the Insights card), with "started" for when ("started 12 days ago"); never "doing", "active", "WIP" or "ongoing". The roadmap's items stay "tasks" in the UI (the Insights kind label is "Roadmap tasks"), though the owner calls them topics.

### 12.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where the controls sit | **In the row's action cell, with the note button**, in the order note button, In progress, star. From `md`: column 3, the star last at the row's right edge. Below `md`: the note line under the text, the star at its right end | Costs no text width (the text column at 320 px stays 222 px, which phase chips need: section 4, StatusChip) and, where the line fits, no extra row height (the note line is already there). Stars line up down a card on both widths |
| Star look | Outline star (not starred) and **filled** star (starred), 20 px, in a 32 px box with a 44 px hit area | Filled versus outline is a shape difference, so it doesn't rely on colour. 32 px matches the note button's visible height |
| Star colour | Outline `muted`; filled `accent` (teal). **Owner's decision, 2026-12-09** | Teal is the app's one accent. `warn` amber would read as "behind" (its only meaning today). Both pass 3:1 on `surface` and `sunk` (12.9) |
| Star icon-only? | **Yes, the app's one icon-only control.** Its name carries the words | A visible "Star" label on about 400 rows would double the row chrome (principle 5); a star is a widely known symbol |
| Star name | "Star: {title}" with `aria-pressed`. **Owner's decision, 2026-12-09** | The pattern of "Mark done: {title}". A toggle button keeps one name; the state is "pressed" or "not pressed" |
| In progress label | **Always the visible text "In progress"**, with a hollow circle when off and a filled dot when on. Off looks like "Add note", on like "Edit note" | The owner asked for a visible label, a constant name "In progress: {title}" and `aria-pressed`. A label that changes ("Start" when off) would break WCAG 2.5.3 (Label in Name, level A): a speech user saying "click Start" wouldn't match the name "In progress: …", and a toggle that both renames itself and reports "pressed" says its state twice. The off look borrows "Add note" (a muted outlined button, an action), not a chip, so it doesn't read as a status |
| In progress on a done item | **Hidden**, not disabled | A disabled button can't say why (the v0.6 rule for locked switches), and done rows get calmer. Ticking happens on the tick box, so focus is never on the toggle when it goes |
| Three controls at phone width | One line when it fits (about 248 px: card rows from 375 px, resource lists from 390 px); otherwise the controls wrap and the star stays at the right end of its line (12.3) | Keeps the title column whole. A wrap costs one 40 px line only on the narrowest phones and on rows that aren't done |
| Failure | As a tick: back to the saved state, an inline line with Try again, and the page's save-failed banner | Principle 4 (section 1: never lose work quietly), and one pattern for every one-tap save |
| Rows leaving a filter | Unstarring under "Starred" (or clearing In progress under "In progress") removes the row once the save returns, as ticking under "Not done" does. **Owner's decision, 2026-12-09** | One behaviour for every filter |
| Certification card chip | "In progress" **replaces the priority chip** while the certification is started but not passed; "Passed" still wins | Two chips and a count need about 277 px at 320 px, where the head has 254 px (12.6) |
| Home Starred card when empty | **Hidden** | Calm Home (principle 5). The star is on every row, so it needs no hint |
| Home cap and "See all" | 8 entries; past 8, one link per section to that page with the Starred filter (`/roadmap?status=starred`) | There is no all-sections page (Later); the filtered section page lists them, with search |
| Insights In progress card | **After "Done per week", before "Active days"**; every group shows at most 3 items, oldest first, then a "{n} more" link | 12.8 |
| Claude export | **Includes stars and In progress. Owner's decision, 2026-12-09** | A mentor session can see what the owner marked as important and what is under way (12.10) |

### 12.2 Where they appear

Every `ItemRow` (`components/ItemRow.tsx`) gets both, so every row with a tick box has a star and an In progress toggle:

| Page | Rows | Ids |
|---|---|---|
| `/roadmap` | Roadmap tasks, in the nine phase cards | `l{phase}-{task}` |
| `/roadmap` | Learning resources, inside each task's ResourceList box (`components/ResourceList.tsx`), admin-added ones included | `r{phase}-{task}-{n}`, `xr…` |
| `/reading` | Research papers and books, admin-added ones included | `pp{n}`, `xp…`, `bk{n}`, `xb…` |
| `/scaler` | Classes, inside each module card | `s{module}-{class}` |
| `/certs` | Certification steps (and the card's derived chip, 12.6) | `c{cert}-{task}` |
| `/courses` | Courses & badges | `cr{n}` |
| `/projects` | Project steps | `p{project}-{task}` |
| `/career` | Career milestones | `k{n}` |

Neither appears on: Weekly notes on Career (`journal` is a text card, not an item), the static row in the admin Content Preview (11.4; it has no note button either and is `aria-hidden`), Home's "Up next" links, the Notifications page, and Insights' own rows.

### 12.3 The action cell

```
1280 px (md and wider): column 3
| [ ]  Embeddings and vector databases      [ Add note ] [○ In progress] (☆) |
|      Embeddings · Qdrant                                                   |
|      › Learning resources 4/11                                             |

390 px (below md): one line
| [ ]  Embeddings and vector databases            |
|      Embeddings · Qdrant                        |
|      [ Add note ] [○ In progress]          (☆)  |
|      › Learning resources 4/11                  |

320 px card row: the star wraps         320 px resource list: two lines
| [ ]  Week 3 lab               |       | [ ]  Hybrid search quickstart |
|      [ Add note ] [○ In progr…|       |      [ Add note ]             |
|                          (☆)  |       |      [○ In progress]    (☆)   |

Done row, any width: no In progress toggle
| [✓]  Week 2 lab                   [ Add note ]  (★) |
```
(The diagrams shorten some text with "…"; in the build, labels never truncate.)

- **Cell.** The note button's wrapper becomes the row's **action cell**: `flex flex-wrap items-center gap-2`. DOM and visual order: note button, In progress toggle, star; the star gets `ml-auto`. Grid placement unchanged (`col-start-2 md:col-start-3 md:row-start-1`).
  - Below `md` the cell is the text column's width, so `ml-auto` pushes the star to the right end of its line. From `md` the cell is only as wide as its content (column 3 is `auto`), so the three sit 8 px apart with the star last.
  - **Widths** (worked out from the type sizes and classes, not measured): note button about 82 to 88 px ("Add note", "Edit note", "Hide note"), In progress about 112 px, star 32 px; one line needs about 248 px with the two 8 px gaps.
  - **Where one line fits:** a card row's text column is 222 px at 320, 277 px at 375 and 292 px at 390; a resource list's is 192 px at 320, about 247 px at 375 and 262 px at 390. So one line from 375 px for card rows and from 390 px for resource lists (375 is too close to call; it may wrap).
  - **When it doesn't fit:** whatever doesn't fit moves to a second line, in order, and the star stays at the right end of the line it lands on. In practice: at 320 px in a card, the star alone wraps; at 320 px in a resource list, In progress and the star share the second line. That adds one 40 px line (32 px plus the 8 px gap) to rows that aren't done, only at those widths. Done rows (no toggle, about 128 px) never wrap.
  - From `md` the cell is about 248 px wide (128 px on a done row), so column 3 grows by 160 px over the note button alone; at 1024 px the text column keeps about 400 px.
  - **Why this order:** on a phone the note button stays at the left and the star at the right whether or not the toggle shows, so ticking an item done (which hides the toggle) moves nothing under the thumb. From `md` the note button shifts right by 120 px when the toggle goes; that happens away from the tick box and the pointer, and is accepted.
- **Hit areas.** The note button and the In progress toggle extend 6 px above and below only (`after:inset-x-0 after:-inset-y-1.5`), so 8 px apart they never overlap. The star extends 6 px on every side, so it clears the toggle by 2 px. At the right edge the star's `::after` runs into the row's 16 px (12 px in a list) right padding, never past the card.

**The star button.**
- `<button type="button">`, a visible 32 by 32 px box with `md` radius, a transparent background and no border, the icon centred. Hit area 44 by 44 px (an `::after` 6 px out on every side).
- Icon: `StarIcon`, 20 px, the shared 1.75 px stroke, `aria-hidden`. Not starred: `fill="none"`, stroke `muted`. Starred: `fill="currentColor"`, in `accent`. The icon takes a `filled` prop, so the path lives once.
- Name: `aria-label="Star: {title}"`, `aria-pressed="true"` or `"false"`. Screen readers say "Star: Claude Code 101, toggle button, not pressed". Speech users say "click star" and get a numbered choice, as for any repeated row control.

| State | Look | Behaviour |
|---|---|---|
| Not starred | Outline star, `muted` | Click, tap, Enter or Space stars it |
| Starred | Filled star, `accent` | The same press removes the star. A done row keeps its star; the line-through never touches it |
| Hover | `hover` background on the 32 px box; an outline star turns `accent` | `cursor: pointer`; colour transition only, `motion-safe` (2.5) |
| Focus | The shared ring (2 px `accent`, 2 px offset) round the 32 px box | At once, never transitioned |
| Saving | None: it changes at once (optimistic, as ticks) | No "Saving…", no spinner |
| Save failed | Back to its saved state; "Couldn't save this star." with Try again (12.5) | As a tick |
| Offline, read-only, signed out | Disabled (shared rule), showing the saved state | `useCanWrite`, as the tick box |

### 12.4 The In progress toggle

- `<button type="button">`, built like the NoteButton: 32 px visible height in a 44 px hit area, `md` radius, padding 0 12 px 0 10 px, `small` 500, `whitespace-nowrap`, `inline-flex items-center gap-1.5`. Before the words, a 10 px circle drawn as an inline SVG (`viewBox="0 0 10 10"`, a circle at 5,5 with radius 4, 1.75 px `currentColor` stroke, `aria-hidden`).
- **Off:** "Add note" look: 1 px `line-strong` border, `muted` text, the circle hollow (`fill="none"`).
- **On:** "Edit note" look: `accent-soft` background, `accent` text, no border, the circle filled (`fill="currentColor"`).
- The words are "In progress" in both states. Filled versus hollow (and border versus fill) carries the state, so it isn't colour alone. The dot is SVG, not a CSS background, so it survives forced-colours mode, where backgrounds are dropped.
- **Name:** `aria-label="In progress: {title}"`, `aria-pressed`. It contains the visible "In progress" (WCAG 2.5.3). Read as "In progress: Claude Code 101, toggle button, pressed".

| State | Look | Behaviour |
|---|---|---|
| Off | Hollow circle, outlined, `muted` | Press: marks it In progress (saves `started_at` = now) |
| On | Filled dot, `accent` on `accent-soft` | Press: clears it (`started_at` = null). Pressing it on again later starts the clock again |
| Hover | Border and text `accent` (as NoteButton) | `cursor: pointer`; `motion-safe` colour transition |
| Focus | The shared ring round the 32 px box | At once |
| Saving | None: it changes at once (optimistic) | |
| Save failed | Back to its saved state; "Couldn't mark this in progress." (turning on) or "Couldn't clear In progress." (turning off), with Try again | As a tick: Try again moves focus to the toggle first; the page's save-failed banner shows; no retrying by itself |
| Done item | **Not rendered** | Comes back (off) when the item is unticked |
| Offline, read-only, signed out | Disabled (shared rule), showing the saved state | `useCanWrite` |

- **Ticking done clears it.** When the tick box goes on (including "Mark done anyway" in the soft lock), the toggle disappears at once, in the same optimistic step, and the tick's save also clears `started_at`. If that save fails, both come back as they were, and only the tick's failure line shows ("Couldn't save this tick."), because it was one save. A learning resource's tick clears only that resource; its task keeps its own In progress.
- **Unticking** shows the toggle again, **off**. The old start date is gone; pressing it starts again from now.

### 12.5 Saving and failure, both toggles

- Optimistic, as ticks: the row changes at once; the counts and filters follow the saved data when the save returns (the page refreshes, as for a tick).
- Failure lines sit under the title in the text column, built like `TickError` (`small`, `danger`, "Try again" as an inline text button with the 44 px rule and `aria-describedby` on its message). Order when several fail at once: tick, In progress, star.
- Signed out while using: the control goes back and the "signed out" error banner with "Sign in" shows (`markSignedOut`), as for ticks.
- Offline: both disabled, like ticks; the offline banner explains. They never wait and save later (that is only for note text).
- Motion: none. The swap is instant; no pop, burst or slide in any motion setting.

### 12.6 Certification cards: the "In progress" chip

Today a certification card's head shows one chip: "Passed" (`ok`) when its last step is ticked, otherwise its priority ("First", "Second", "When eligible", …, `neutral`; `certChip` in `lib/status.ts`).

- **New rule, derived (nothing stored):** a certification is **in progress** when it isn't passed and at least one of its steps is In progress or done. Then the chip reads **"In progress"** (`neutral`, the label and style projects and Scaler modules already use for "In progress"). Order: Passed, then In progress, then the priority.
- **Why it replaces the priority:** two chips and the count would need about 277 px ("IN PROGRESS" about 106 px, "WHEN ELIGIBLE" about 123 px, the count, and two 12 px gaps). At 320 px the head has 254 px, and the chip-and-count group must never split (section 4, Card), so it would overflow. "Passed" already replaces the priority the same way. The priority isn't lost: the cards are in priority order, and the chip comes back if every step is cleared.
- The chip follows saved data: it changes when a step's save returns (the page refreshes), not at the moment of the tap.
- Not on Insights' Certifications card (10.2 F): its rows already show "2/4" steps done.

### 12.7 The status filter: "In progress" and "Starred"

- `STATUS_OPTIONS` (`lib/filter.ts`) reads: All items, Not done, **In progress**, Done, With notes, **Starred**. In progress sits between Not done and Done, in the order things happen. Values `in-progress` and `starred`, in the URL as `?status=in-progress` and `?status=starred` (as the others), so the Home and Insights links open a page already filtered.
- **Width:** "In progress" is now the longest option, about 8 px longer than "With notes", so the select is about 136 px wide. At 390 px the search keeps about 162 px for its placeholder, which needs 150 (Toolbar, section 4). At 320 px the toolbar already wraps.
- **What matches:** rows whose **saved** state is on (`FilterEntry.inProgress`, `FilterEntry.starred`). Changing a row's state while its filter is chosen removes it once the save returns (12.1, owner's decision).
- **Context rule, unchanged:** a matching learning resource shows its task row and opens its list. A matching task doesn't pull in its resources.
- **Weekly notes** stay out of both (they show under "All items" and "With notes" only).
- **Empty states** (`emptyKind` gains `"no-in-progress"` and `"no-starred"`): when the filter is chosen and nothing on the page matches it, whatever the search:
  - In progress: **"Nothing in progress on this page. Use In progress on an item you've started."**
  - Starred: **"Nothing starred yet. Use the star on any item."**
  - No button, as "Nothing marked done yet.". When something matches but the search hides it: the usual "Nothing matches this search or filter." with "Clear search and filter".
- Search text includes neither state: typing "starred" or "progress" finds nothing new.

### 12.8 Insights: the "In progress" card

**Place: the second card**, after "Done per week" and before "Active days" (10.1, item 4a).
- **Why there:** the first screen keeps the week at a glance (the tiles, then the weekly chart with its goal line). The list goes before the 26-week calendar, the slowest-changing block, which only moves down by the card's height.
- At 1280×900 the card's head should show on the first screen (estimated: the tiles end near 330 px and the chart card is about 400 px tall).
- On a phone it is the second card; with a few items it adds about 250 px.
- Placed first it would push the main chart below the fold on a phone.

```
390 px                                         1280 px (entries in two columns per group)
+----------------------------------------+     +--------------------------------------------------------+
| In progress                            |     | In progress                                            |
| Oldest first. Ticking an item done     |     | Oldest first. Ticking an item done takes it off.       |
| takes it off.                          |     | COURSES & BADGES                                       |
| COURSES & BADGES                       |     | → Building with the API    → Prompt design basics     |
| → Building with the API                |     |   started 21 days ago        started 3 days ago        |
|   started 21 days ago   (warn)         |     | CERTIFICATIONS                                         |
| CERTIFICATIONS                         |     | → Study official materials                             |
| → Study official materials             |     |   Example Cert (EX-01) · started 9 days ago            |
|   Example Cert (EX-01) · started 9 days|     | ROADMAP TASKS                                          |
| ROADMAP TASKS                          |     | → Embeddings and vector…   → Hybrid search             |
| → Embeddings and vector databases      |     |   Phase 2 · started 5 days   Phase 2 · started today   |
|   Phase 2 · started 5 days ago         |     | → Chunking strategies                                  |
| → Hybrid search                        |     |   Phase 2 · started today                              |
|   Phase 2 · started today              |     | 2 more on Roadmap                                      |
| → Chunking strategies                  |     +--------------------------------------------------------+
|   Phase 2 · started today              |
| 2 more on Roadmap                      |
+----------------------------------------+
```

- **Card:** `<section aria-labelledby>`, `CardHead` with `h2` "In progress" and sub "Oldest first. Ticking an item done takes it off." No chip or count.
- **Groups, in this order** (owner's order, then the remaining sections in navigation order): **Courses & badges**, **Certifications**, **Roadmap tasks**, **Learning resources**, **Scaler classes**, **Reading**, **Projects**, **Career**. Only groups with items show; a section that is switched off (or a locked Scaler) shows nothing, as everywhere on Insights. Each group: an `h3` in `label` type (`muted`, the GroupLabel look), then a `<ul>`; from `md` the entries sit in two columns (`md:grid-cols-2 gap-x-6`), filled row by row.
- **Entry:** a link to the item, built like Home's Starred entries: `flex min-h-11 items-start gap-2 rounded-sm py-2.5`, "→" (`accent`, `aria-hidden`), the title (`body` 500, `ink`), and a second line (`small`, `muted`) with the place, then the age:
  - Place by group: Certifications the certification's name (its "(CODE)" `whitespace-nowrap`); Roadmap tasks "Phase 2"; Learning resources "Phase 2 · {task title}"; Scaler classes "Module 3"; Reading "Paper" or "Book"; Projects the project's name; Courses & badges and Career none (the line is the age alone).
  - Age, in IST days from `started_at` to today: "started today", "started yesterday", "started 12 days ago". A date in the future (a device clock ahead) reads "started today".
  - **Stale:** from **14 days**, the age is `warn` and `font-medium` ("started 21 days ago"). The words carry it; the colour only draws the eye. 14 days because a roadmap phase is about 10 days (8 phases in 12 weeks), so anything older has outlived its phase.
  - Link target: `/{page}#item-{id}`, the same targets as Home's Starred card (12.11), which scroll to the row and open a closed resource list or Scaler module.
- **Order inside a group:** oldest `started_at` first, so stale items lead. Ties: content order.
- **Cap: 3 per group.** Beyond that, a line under the group: "{n} more on {Page}" (`small`, a link in `accent`, to `/{page}?status=in-progress`: Roadmap for tasks and for learning resources, Courses & badges, Certifications, Scaler course, Reading, Projects, Career). Its name: "2 more on Roadmap, in progress" (the visible words first, so a speech user can say them, WCAG 2.5.3). Why per group rather than one cap for the card: one cap would let the first groups (Courses & badges, Certifications) hide the roadmap entirely.
- **Empty** (nothing in progress in shown sections): the card stays, as every Insights block does (10.2), with one line (`small`, `muted`): "Nothing in progress. Use In progress on an item you've started, and it shows here with how long it's been going."
- **Skeleton** (in `InsightsSkeleton`, between the two chart skeletons): head blocks (20 px at 25%, 14 px at 60%), then three 14 px lines at 70%, 55% and 65%.
- **Loading, errors, offline:** as the rest of Insights (10.6): it loads with the page's one data load. The list is read-only, so offline changes nothing.
- **Hidden-sections line** (10.2 A) already says hidden sections aren't counted; it covers this card too.

### 12.9 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| UI | `muted` | `surface` / `sunk` | Outline star; In progress circle and text when off | 5.71 / 4.91 | 6.52 / 5.98 |
| UI | `accent` | `surface` / `sunk` | Filled star; focus rings; In progress on hover | 5.25 / 4.52 | 8.82 / 8.09 |
| UI | `line-strong` | `surface` / `sunk` | In progress border when off | 3.93 / 3.38 | 3.68 / 3.37 |
| UI and text | `accent` | `accent-soft` | In progress when on: words and dot | 4.61 | 6.42 |
| UI | `accent` / `muted` | `hover` | Star on hover | 4.68 / 5.09 | 7.61 / 5.62 |
| Text | `danger` | `surface` / `sunk` | Failure lines | 6.57 / 5.66 | 8.11 / 7.44 |
| Text | `muted` | `sunk` | "In progress" chip on certification cards | 4.91 | 5.98 |
| Text | `ink` | `surface` | Home and Insights entry titles, card titles | 16.76 | 14.29 |
| Text | `muted` | `surface` | Place lines, ages, done titles, sub lines | 5.71 | 6.52 |
| Text | `warn` | `surface` | Insights: a stale age ("started 21 days ago") | 5.67 | 9.24 |
| Text | `accent` | `surface` | "→", the check mark, "See all" and "{n} more" links | 5.25 | 8.82 |

Every control pair passes 3:1 (WCAG 1.4.11) and every text pair 4.5:1. The lowest is the off border in a resource list, 3.37 (dark), already used by tick boxes there. Disabled controls (0.5 opacity) are exempt, as everywhere.

### 12.10 Accessibility (the checklist, applied)

- **Contrast:** 12.9.
- **Visible focus:** the shared ring round each 32 px box, at once.
- **Keyboard:** native buttons, so Enter and Space toggle them. Tab order in a row: tick, title link, note button, **In progress** (when not done), **star**, note link, Learning resources (section 7). After Try again, focus goes to the control that failed. Ticking done hides In progress while focus is on the tick box, so focus is never lost. On Home and Insights each entry is one Tab stop, then the "See all" or "{n} more" links.
- **Labelled controls:** "Star: {title}" and "In progress: {title}" contain the item's visible title, like the tick box; the states are `aria-pressed`. The In progress name contains its visible words (WCAG 2.5.3). Section 7's "Icon-only controls do not exist" now has one exception, the star.
- **Targets:** 44 px tall for both; the star 44 by 44. Hit areas don't overlap (12.3).
- **Status messages:** a press is announced through `aria-pressed`, with no live region. Failures are announced by the page's error banner (`role="alert"`); each "Try again" is described by its message. The filter's "{n} items shown" covers both new options.
- **Not colour alone:** star filled versus outline; In progress dot filled versus hollow, plus border versus fill; on Home "· Done" and "· In progress" in words; on Insights the age in words, `warn` only adds weight.
- **Structure:** the Insights card is a `section` with an `h2`, and each group has an `h3`, so the groups appear in heading navigation.
- **Reduced motion:** only the shared colour transitions, `motion-safe`.
- **Reflow:** no text width is taken from rows; the action cell wraps (12.3). At 200% text size the controls wrap onto as many lines as they need, and never off the card.

### 12.11 Home

**The "Starred" card.** Place: after the NowPanel, before the footer note (section 5, Home, item 4a). The NowPanel stays first after the tiles (principle 2), and a card that is often absent sits last, so it never pushes anything down or makes the page jump when it streams in. It renders with the rest of `HomeContent` and has no skeleton of its own.

```
390 px                                            1280 px (from md: two columns, row by row)
+------------------------------------------+      +-----------------------------------------------------------+
| Starred                             3/14 |      | Starred                                              3/14 |
| Open items first, then done ones.        |      | Open items first, then done ones.                         |
| → Embeddings and vector databases        |      | → Embeddings and vector databases   → Book the exam       |
|   Roadmap · Phase 2 · In progress        |      |   Roadmap · Phase 2 · In progress     Certifications · …  |
| → Book the exam                          |      | → Agent design patterns             → Week 3 lab          |
|   Certifications · Example Cert (EX-01)  |      |   Reading · Paper                     Scaler course · Mo… |
| ... (8 entries in all)                   |      | ✓ Hybrid search quickstart          ✓ Mock interview       |
| ✓ Hybrid search quickstart               |      |   Roadmap · Phase 2 · learning…       Career · Done       |
|   Roadmap · Phase 2 · learning resource  |      |                                                           |
|   · Done                                 |      | 8 of 14 shown. All starred: Roadmap 9 · Reading 5         |
| 8 of 14 shown. All starred:              |      +-----------------------------------------------------------+
| Roadmap 9 · Reading 5                    |
+------------------------------------------+
```

(The diagrams shorten some lines with "…"; in the build, titles and place lines wrap, never truncate.)

- **Card:** `<section aria-labelledby>` with `CARD_STYLES`; `CardHead` with title "Starred", sub line "Open items first, then done ones.", and a Count of starred items done ("3/14", read as "3 of 14 done"). No chip.
- **Which items:** starred items the person can see: in sections they show (a switched-off section hides its stars here, as it hides its tile), admin-added items only while published, Scaler items only while Scaler is unlocked.
- **Order:** open (not done) items first, then done ones; inside each, the most recently starred first (`starredAt` descending).
- **Cap: 8 entries.** One column below `md`; two from `md` (`md:grid-cols-2`, gap 4 px by 24 px), filled row by row in DOM order.
- **Entry:** a link, built like an "Up next" link (`flex min-h-11 items-start gap-2 rounded-sm py-2.5`, hover `accent`): a 16 px leading mark, then two lines:
  1. the title (`body` 500, `ink`, `overflow-wrap: anywhere`);
  2. the place (`small`, `muted`): "Roadmap · Phase 2"; "Roadmap · Phase 2 · learning resource"; "Reading · Paper" or "Reading · Book"; "Scaler course · Module 3"; "Certifications · {certification name}" (its "(CODE)" `whitespace-nowrap`); "Courses & badges"; "Projects · {project name}"; "Career". A done item adds " · Done"; an item in progress adds " · In progress".
  - Leading mark: "→" (`accent`, mono) for an open item; `CheckIcon` 16 px (`accent`) for a done one, whose title is `muted` with a line-through, as a done row. Both marks are `aria-hidden`; the words carry the state.
  - One link per entry; its name is the title and the place line. No tick box, star or In progress toggle on Home: the item's page acts on it (Later).
- **Link targets** (shared with Insights, 12.8): `/{page}#item-{id}` (Roadmap for `l…`, `r…`, `xr…`; Reading for `pp…`, `bk…`, `xp…`, `xb…`; and so on). Arriving must scroll to the row on every section page, so `ScrollToHash` (today only on Roadmap and Reading) goes on **Scaler, Certifications, Courses & badges, Projects and Career** too. On Scaler a class inside a closed module first opens that module and stores it as open, as a click would (the way a resource link opens its task's list today); then it scrolls. Focus doesn't move.
- **More than 8:** under the list, a `small` `muted` line: "8 of 14 shown. All starred:" then one link per section with starred items, in navigation order, separated by " · ": "Roadmap 9", "Reading 5", each to `/{page}?status=starred`. Each link's name adds a hidden word: "Roadmap 9 starred". WCAG 2.5.8 spacing; the line wraps between links. 8 or fewer: no line.
- **Empty:** nothing starred in shown sections → no card and no heading.
- **Responsive:** full width at 320 and 390 px, place lines wrap; two columns of about 450 px at 1280 px. No sideways scrolling.

**In progress on Home (recommended; small, no new block).** Home stays calm: the full list lives on Insights, which Home already links to.
- In the Starred card, an in-progress item's place line ends " · In progress" (above).
- In the NowPanel's "Up next this phase", a task that is In progress gets " · In progress" after its title (`small`, `muted`, inside the link), so the person sees which of the next three they've already started. The order doesn't change.
- No "In progress" card on Home, and no change to the Insights link line. If the owner wants one later, it would be Insights' card in short form, under the NowPanel (Later).

### 12.12 Copy

| Where | Copy |
|---|---|
| Star button (accessible name) | "Star: {title}", with `aria-pressed` |
| In progress toggle | Visible "In progress" in both states; name "In progress: {title}", with `aria-pressed` |
| Failures (inline) | "Couldn't save this star." / "Couldn't mark this in progress." / "Couldn't clear In progress."; each + "Try again" |
| Save failed (banner) | Unchanged: "A change wasn't saved. Check your connection, then use Try again next to it." |
| Status filter options | "In progress" (after "Not done"); "Starred" (last) |
| Filter empty states | "Nothing in progress on this page. Use In progress on an item you've started." / "Nothing starred yet. Use the star on any item." |
| Certification card chip | "In progress" (`neutral`) |
| Home Starred card | `h2` "Starred"; sub "Open items first, then done ones."; Count "3/14" ("3 of 14 done") |
| Home place lines | "Roadmap · Phase 2" / "Roadmap · Phase 2 · learning resource" / "Reading · Paper" / "Reading · Book" / "Scaler course · Module 3" / "Certifications · Example Cert (EX-01)" / "Courses & badges" / "Projects · Example Project" / "Career"; then " · Done" or " · In progress" |
| Home, more than 8 | "8 of 14 shown. All starred:" then "Roadmap 9" · "Reading 5" (hidden word "starred" in each link's name) |
| Home, Up next | "{task title} · In progress" for a started task |
| Insights card | `h2` "In progress"; sub "Oldest first. Ticking an item done takes it off."; groups "Courses & badges", "Certifications", "Roadmap tasks", "Learning resources", "Scaler classes", "Reading", "Projects", "Career"; ages "started today" / "started yesterday" / "started 12 days ago"; overflow "2 more on Roadmap" (name "2 more on Roadmap, in progress"); empty "Nothing in progress. Use In progress on an item you've started, and it shows here with how long it's been going." |
| Settings, Your data text | "Download everything you've saved: your GitHub profile details, ticks, stars, what's in progress, notes, links, Weekly notes, section choices, weekly goal, activity history and the devices you get notifications on. It comes as a JSON file (a plain text format other apps can read)." |
| Settings, Claude export keys text | First sentence: "An export key lets Claude (the AI assistant) read your progress: ticks, stars, what's in progress, notes, links, section choices and weekly goal." |
| Privacy page | "What you add": "What you add: what you mark done and when, the items you star or mark in progress and when, your notes and links, your Weekly notes, which sections you show, and your weekly goal if you set one." "Who can see it", export key bullet: "… your ticks, stars, what's in progress, notes, links, section choices and weekly goal, until you revoke the key in Settings." Download bullet: "… ticks, stars, what's in progress, notes, links, Weekly notes, section choices, weekly goal, activity history and the devices you get notifications on …". Change `LAST_UPDATED` in the same commit |

### 12.13 What the back end provides, decisions and open questions

1. **Storage** (one migration): nullable `starred_at` and `started_at` on the progress row (null = off). They give the state, the Home order and the Insights age. App only: the tracker artifact has neither. The lead updates the field list in `CLAUDE.md` with the code.
2. **Save:** `toggleStar(itemId, starred)` and `toggleStarted(itemId, on)` in `app/actions/progress.ts`, with the checks of `toggleDone` (session, published admin items only, Scaler unlocked) and its error codes (`signed-out`, `failed`). `toggleStarted(id, true)` on a done item is refused (`invalid`); the UI never offers it. **`toggleDone(id, true)` sets `started_at` to null in the same write.** **No `progress_event` row** for either toggle: Insights counts every event as activity. Touching "last active" (`touchActivity`) is fine; that is the admin "used the app" count, not Insights. Both revalidate like a tick.
3. **Read:** `RowModel.starred`, `RowModel.inProgress`, `FilterEntry.starred`, `FilterEntry.inProgress` from the saved progress. Certifications: `certChip` takes the steps' done and in-progress states (12.6). Home: the starred list (id, title, place line, done, in progress, `starredAt`, link) and the "Up next" tasks' in-progress flag. Insights: the in-progress list (id, title, group, place, `startedAt`, link), already limited to shown sections and published items, oldest first per group, with each group's total for the "{n} more" line.
4. **Exports:** Download my data and the Claude export include each item's `starredAt` and `startedAt` (owner's decision, 2026-12-09).

**Decided by the owner, 2026-12-09:** star colour `accent`; the Claude export includes stars and In progress; rows leave the Starred (and In progress) filter once saved, as ticks do under "Not done"; the star's name "Star: {title}".

Open questions:
1. **The toggle's off label.** The brief suggested "Start" when off. This spec keeps "In progress" in both states, for WCAG 2.5.3 and the toggle pattern (12.1). If the owner prefers "Start", the control should become two plain buttons that swap ("Start" ↔ "In progress", each with its own name and no `aria-pressed`), so the name always matches what is shown.
2. **Certification chip:** "In progress" replaces the priority while a certification is under way (12.6). If the owner wants both, the chip group has to wrap below about 360 px, against the card-head rule.
3. **Stale threshold:** 14 days (12.8). Easy to change; one constant.
4. **Up next on Home:** " · In progress" after a started task's title is recommended, not requested (12.11). Drop it if Home should not change.

## 13. Learning log and spaced revision (M10, v0.16)

Scope and rules: `M10-DESIGN.md` v0.2, approved by the owner on 2026-12-09 with every proposed default ("Decided by the owner": build it; a "Can add to my learning log" switch set when a key is made; 3, 7 and 21 days, then Learned; score and a one-line note only; off for new users, on for the owner; the menu name "Log"). This section decides how it looks, reads and behaves. Written on 2026-12-09 from the scope and the code; no screens yet. **No new colour tokens**: every pair is already in section 2.2 or 11.15.10 (13.13). **One new icon**, `NotebookPenIcon` (Lucide "notebook-pen"; copy the path from `lucide-static`, check the current version on npm and note it in the comment, as for `ClipboardListIcon`), because every menu item has an icon beside its label (3.2) and no existing one says "notes about what I learned".

**Words.** The section is **"Log"** in the sidebar and the More sheet, and **"Learning log"** everywhere a sentence needs the full name (Settings, `h1`, the hidden banner, privacy page). One entry is a **"topic"**. Quizzing yourself on a topic again is a **"revision"**; what you record is its **"result"**: **Good**, **Shaky** or **Missed**. A topic's place in the schedule is its **"stage"**, shown only as the gap it's on: **"3-day"**, **"7-day"**, **"21-day"**. A topic past the last stage is **"Learned"**. A **"weak area"** is a short note about something you keep getting wrong; it's **"open"** or **"resolved"**. "Spaced revision" is defined once, in the page description; nowhere else uses "spaced repetition", "SRS", "interval", "flashcard", "quiz score" or "review". Examples use made-up generic topics only ("Chunking strategies", "Reranking", "Embedding models", "Prompt caching", "Eval metrics").

**Privacy rule for every screen here:** the log is seen by the person and nobody else. No admin page, count or audit sentence mentions it. Topic names, notes and weak areas never go into a page address or a page `<title>` (the Jobs rule, 11.15): `/log/{id}` uses the id, and its title is generic. Search text in `?q=` is the one exception, as on every page (11.15.14, question 7).

### 13.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Where "Log" sits in the menu | **Sidebar: after Insights, before Roadmap.** **Phone: never in the bottom bar; the More sheet's second row, after Insights** | The scope places it after Insights because it's about learning across sections. Taking a bar cell by being "first visible section" would push Scaler out of the owner's bar; Log is reached once or twice a day, like Insights, and Home's "Revision due" card is the daily way in (13.11) |
| Menu count | **Topics due today, overdue included**, a single number, hidden at 0 (the Jobs variant of `NavCount`, 11.15.13 item 9). Name "Log, 3 due" | The one number worth seeing from anywhere. Hidden at 0, so a person who isn't revising sees nothing (principle 5) |
| Due topics in two lists? | **No. A due topic shows only in "Due for revision"**; the "Topics" card lists topics that aren't due yet. Learned ones are in "Learned (N)" | The scope's Topics list is "every topic that isn't learned", which repeats every due topic a few centimetres lower on a phone. Two rows with the same name and two "Overdue by 2 days" lines read as two topics, and the filter count would double them (question 1) |
| The "toast" after Record revision | **A status line at the top of the card the Dialog was opened from** ("Due for revision", or "Revision" on the topic page), not a floating toast | The app has no toast component, and adding one brings timing, stacking and focus rules for one message. The card's line sits where the person is looking, is a `role="status"` region, and stays until the next action, so it can be re-read (question 2) |
| Result choice in the Dialog | **Three radio buttons, none chosen at first**, each showing what it does: "Moves to the 7-day stage. Next revision: Wed 16 Dec." | Seeing the next date before choosing makes the rules visible without a help page. No default, so an Enter can't record a Good nobody chose |
| "Add as a weak area" after Missed | **A checkbox inside the Dialog, shown only when Missed is chosen, off by default**, with the weak area's text filled in with the topic's name (editable). One save does both, all or nothing | The scope: "the form offers it, with the topic's name filled in". A second step after the Dialog closes would be easy to miss on a phone |
| Linked item picker | **Two native selects: "Section", then "Item"** (grouped by phase, module, paper or book), only sections the person shows. Never a typed id | People don't see ids anywhere in the app. Native selects work with every phone picker, screen reader and keyboard; a typeahead combobox would be the app's first, with its own focus rules (Later) |
| Stage chip | **`neutral` StatusChip** "3-day", "7-day", "21-day"; **`ok`** "Learned" | Neutral is the app's "a label, not a judgement" chip. `ok` already means done (section 4, StatusChip). The chip names the gap, so it doubles as the explanation of the stage |
| "Claude" chip | **`neutral` StatusChip** "Claude", after the stage chip, on topics, revisions and weak areas a Claude session added | As scoped. Words, not a colour or an icon. Nothing marks "You": it's the default |
| Settings switch row | **Last row of Sections, after Jobs** | The menu order would put it above Roadmap, the locked first row. Roadmap stays first so the card still starts with what can't be turned off; Log, like Jobs, is an add-on |
| Write-enabled key: control | **A checkbox above "Create a key"**, not a Switch | Every Switch in the app saves at once (section 4). This one only says what the next key will be able to do, so it's a form choice; a switch that "does nothing yet" breaks that rule |
| Page `<title>` of `/log/{id}` | **"Learning topic · FDE Journey"** | As Jobs (11.15.1): titles show in tab strips while sharing a screen |
| Revisions on a Learned topic | **Not offered.** The topic page shows "Revise again" instead of "Record revision" | The scope takes Learned topics off the due lists and gives them "Revise again". Recording a result on a topic with no schedule has no defined effect |

### 13.2 The menu, the More sheet and the Settings switch

**Menu.** A new switchable section `log`, `{ href: "/log", label: "Log", countKey: "log", Icon: NotebookPenIcon }`.
- **Sidebar** (3.2, 3.5): Home, Insights, **Log**, Roadmap, … A 44 px link like the others, current on `/log` and every `/log/...` page (`isCurrentSection` matches by prefix). **Count:** topics due today, overdue included (`num`, `muted`), shown only above 0; read as "Log, 3 due" (the visible number `aria-hidden`, a visually hidden ", 3 due"). The count follows saved data and the person's time zone (M5c), and fails quietly to no count, like the Jobs count.
- **Bottom bar:** Log **never takes a bar cell**, like Insights (3.5, v0.8). The bar is still Home and the first three visible sections that aren't Log, then More. Owner: Home, Roadmap, Reading, Scaler, More (unchanged). This needs `phoneSplit` to skip `/log` when filling the bar (13.13, item 1).
- **More sheet:** Log is the **second row, right after Insights**, above the sections not in the bar (owner: Insights, Log, Certifications, Courses, Projects, Career, Jobs, then the divider, Notifications, Settings, Admin, the account row). Opening the sheet still focuses Insights. More takes the current style on `/log` and `/log/{id}`. The row shows the same count as the sidebar ("3", name "Log, 3 due"); the More button itself gets no badge (the unread badge is for notifications only).
- **Height:** the owner's sidebar has 14 links; estimated about 880 px with the lockup and the foot, just under 900, so it should fit at 1280×900 (to check on the build); below that the nav part scrolls (3.5). The More sheet grows by one 52 px row (about 632 px); the sheet-height rule (3.1) scrolls it in landscape and on short phones.
- **Hidden-section banner:** `hiddenSectionBanner("log")` gives "You've hidden the learning log from your menu." with "Turn it back on in Settings", on `/log` and `/log/{id}`. The page still works and nothing is deleted. No nav item is current then.
- **First-visit banner on Home** (section 8): the learning log joins the list of sections that are off, short label **"the learning log"**: "Want Scaler, Projects, Career, Jobs or the learning log too? Turn them on in Settings." (`SHORT_LABELS.log = "the learning log"`; it reads right when it's the only one: "Want the learning log too? Turn it on in Settings.")

**Settings, Sections card** (section 5): a new switch row, **the last one, after Jobs** (13.1).
- Label **"Learning log"**; description **"Topics you've learned, when each one is due for revision, and your weak areas."** Off for new users; on for the owner (migration 0011).
- It behaves as every switch row (section 4, Switch): changes at once, "Couldn't save this change." with Try again, disabled offline. Turning it off hides Log from the menu, hides the Home card, and stops Claude adding to the log; nothing is deleted (the card's sub line already says so).

**Settings, Claude export keys card** (section 5, 4a): three changes.
1. **The card text**, rewritten: "An export key lets Claude (the AI assistant) read your progress (ticks, stars, what's in progress, notes, links, section choices, weekly goal and time zone), your job applications without their contact line, and your learning log while it's on. A key can't change anything, unless you let it add to your learning log when you create it. Give Claude the key and the export address below. Each key is shown once, so copy it when you create it, and revoke any key you no longer use."
2. **Above "Create a key"**, while the Learning log section is on: a native checkbox (`CHECKBOX_STYLES`, the 44 px tick cell) labelled **"Can add to my learning log"** (`body-strong`), with the hint under the label (`small`, `muted`, in `aria-describedby`): **"Lets Claude record topics, revision results and weak areas. It can't delete anything or change anything else. You can't turn this on later: make a new key instead."** Off every time the card loads and after each key is made. While the section is off the checkbox isn't shown (keys made then are read-only; question 3).
3. **Key rows:** the second line names what the key can do, before the last-used words: **"Read only · Last used today"** or **"Can add to your learning log · Never used"** (`small`, `muted`). Words, no chip: the list has no chips today and the difference is a sentence, not a status. The Revoke button's name doesn't change ("Revoke the key created 9 Dec 2026, 14:05 IST").
- **The new key panel:** for a write-enabled key, one more line under "Copy it now and keep it somewhere safe. It won't be shown again.": **"This key can also add to your learning log."** (`small`, `ink`).
- **The Revoke Dialog** body for a write-enabled key: "The key created 9 Dec 2026, 14:05 IST stops working at once, so any Claude session using it can't read your data or add to your learning log any more. This can't be undone." (read-only keys keep today's text). Result banner unchanged.
- Offline: the checkbox is disabled with Create (shared rule).

### 13.3 The page `/log`

Route `app/(app)/log`, `<title>` "Learning log · FDE Journey". The usual app frame and the 960 px column. It reads the person's settings (hidden banner, focus line) and their log in one Suspense boundary; the PageHeader renders at once. The page includes `MidnightRefresh`, so "Due tomorrow" becomes "Due today" and topics move into "Due for revision" at the person's midnight (M5c).

Order (the same at every width):
1. **PageHeader:** `h1` "Learning log"; description **"Topics you've learned and when to revise each one. Spaced revision: you revise a topic after 3 days, then 7, then 21, and a good result moves it to the next gap. Admins never see this."**
2. **Banners** (hidden section, offline, save failed, signed out, the Delete result; section 6 order).
3. **Summary** (only when there's at least one topic or weak area): a `Facts` list, then the current focus line (13.4).
   - Facts: **"Due today"** "3" (with any overdue: "3 (1 overdue)"), **"Learned"** "12", **"Open weak areas"** "4". All three always show, zeros included. Counts are for the whole log, whatever the search or filter.
4. **"Add topic"** (primary Button, 20 px `PlusIcon`, `w-fit`), its status line, and the 500 limit line (13.5). When open, the add form card takes the button's place.
5. **Toolbar** (search and filter), hidden when there are no topics and no weak areas.
6. **Card "Due for revision"** (13.6), when there's at least one topic that isn't learned.
7. **Card "Topics"** (13.7), when at least one topic isn't due and isn't learned.
8. **CollapsibleCard "Learned (N)"**, only when N is above 0.
9. **Card "Weak areas"** (13.8), always once the log has a topic or a weak area, with its own "Add weak area" and the fold "Resolved (N)".
10. **EmptyState** when the log is empty, or when the search and filter hide everything.

```
390 px                                        1280 px (content column 960 px)
+------------------------------------+        +--------------------------------------------------------------------------+
| Learning log                 (h1)  |        | Learning log                                                       (h1)  |
| Topics you've learned and when to  |        | Topics you've learned and when to revise each one. Spaced revision: you  |
| revise each one. Spaced revision:  |        | revise a topic after 3 days, then 7, then 21, and a good result moves it |
| you revise a topic after 3 days,   |        | to the next gap. Admins never see this.                                  |
| then 7, then 21, and a good result |        | DUE TODAY 3 (1 overdue)   LEARNED 12   OPEN WEAK AREAS 4                 |
| moves it to the next gap. Admins   |        | CURRENT FOCUS  RAG evaluation this week                     [Edit]      |
| never see this.                    |        | [+ Add topic]                                                            |
| DUE TODAY 3 (1 overdue)            |        | [Search log…                                  ] [All topics     v]       |
| LEARNED 12  OPEN WEAK AREAS 4      |        | +----------------------------------------------------------------------+ |
| CURRENT FOCUS                      |        | | Due for revision                                                  3  | |
| RAG evaluation this week   [Edit]  |        | | Oldest first. Record how a quick self-quiz went.                     | |
| [+ Add topic]                      |        | | (status line)                                                        | |
| [Search log…      ] [All topics v] |        | |----------------------------------------------------------------------| |
| +--------------------------------+ |        | | Reranking                  [7-DAY]           [Record revision]       | |
| | Due for revision             3 | |        | | Overdue by 2 days                                                    | |
| | Oldest first. Record how a     | |        | |----------------------------------------------------------------------| |
| | quick self-quiz went.          | |        | | Chunking strategies        [3-DAY] [CLAUDE]  [Record revision]       | |
| |--------------------------------| |        | | Due today                                                            | |
| | Reranking            [7-DAY]   | |        | +----------------------------------------------------------------------+ |
| | Overdue by 2 days    (danger)  | |        | +----------------------------------------------------------------------+ |
| | [Record revision]              | |        | | Topics                                                            9  | |
| |--------------------------------| |        | | Not due yet, soonest first. The chip shows the gap before the next   | |
| | Chunking strategies            | |        | | revision.                                                            | |
| | [3-DAY] [CLAUDE]               | |        | |----------------------------------------------------------------------| |
| | Due today                      | |        | | Embedding models           [21-DAY]          Due Wed 30 Dec          | |
| | [Record revision]              | |        | |                                              Confidence 4 of 5       | |
| +--------------------------------+ |        | +----------------------------------------------------------------------+ |
| +--------------------------------+ |        | +----------------------------------------------------------------------+ |
| | Topics                       9 | |        | | › Learned (12)                                                       | |
| | Not due yet, soonest first. …  | |        | +----------------------------------------------------------------------+ |
| |--------------------------------| |        | +----------------------------------------------------------------------+ |
| | Embedding models     [21-DAY]  | |        | | Weak areas                                                        4  | |
| | Due Wed 30 Dec                 | |        | | Things you keep getting wrong. Resolve one when it stops tripping you| |
| | Confidence 4 of 5              | |        | | Mixing up recall and precision          Opened 3 Dec   [Resolve]    | |
| +--------------------------------+ |        | | [+ Add weak area]                                                    | |
| | › Learned (12)                 | |        | | › Resolved (2)                                                       | |
| +--------------------------------+ |        | +----------------------------------------------------------------------+ |
| | Weak areas                   4 | |        +--------------------------------------------------------------------------+
| | …                              | |
| +--------------------------------+ |
+------------------------------------+
```

**EmptyState, nothing in the log yet** (first visit, or after deleting everything): summary, toolbar and cards hidden; under "Add topic", the dashed EmptyState **"Nothing in your log yet. Add a topic you've just learned, and the app works out when to revise it: after 3 days, then 7, then 21."** No button inside: "Add topic" is right above it. The current focus line still shows (13.4), so it can be set before any topic.

**Skeleton** (the PageHeader is already there): a 16 by 320 px bar (facts), a 20 by 260 px bar (focus), a 44 by 140 px block (the button), the toolbar block, then two cards of three 88 px rows. `aria-busy="true"`, visually hidden "Loading", pulsing only with `motion-safe` (section 4, Skeleton).

### 13.4 Current focus

One line under the facts, part of the summary (and shown on its own when the log is empty).
- **Showing:** a `label`/`muted` "Current focus" (a `dt`-like label, as Facts), then the text (`body`, `ink`, `[overflow-wrap:anywhere]`, `max-w-[34em]`), then a secondary `sm` Button **"Edit"** (name "Edit current focus"). When empty: the text "Not set." (`muted`) and the button **"Set a focus"**. Below `md` the button wraps under the text; from `md` it sits at the end of the line.
- **Editing (in place, not a Dialog):** the line becomes a small form: label "Current focus (optional)", hint "What you're concentrating on, such as “RAG evaluation this week”. Up to 200 characters. Claude sessions can see and change it.", a text field (`autocomplete="off"`, the current text, focused with its text selected), then **"Save focus"** (primary `sm`, loading "Saving…") and **"Cancel"** (secondary `sm`). Enter saves; Escape cancels here (one line, cheap to retype), returning focus to "Edit".
- **Results:** OK: the line shows the saved text, focus to "Edit", a visually hidden polite announcement "Current focus saved." Saving an empty field clears it ("Current focus cleared."). Over 200: "The focus can be up to 200 characters. This has 214." under the field. `failed`: "Couldn't save the focus. Check your connection and try again." (`danger`, under the buttons, `role="alert"`), the text stays. `signed-out`: `save.markSignedOut()`.
- Not guarded by `updatedAt`: one line, last save wins (as a switch). If Claude changes it, the page shows the new text on the next load.

### 13.5 Add topic, and the 500 limit

**The button.** "Add topic" opens the form card in its place, as "Add application" (11.15.4): focus moves to "Topic", the button returns when the form closes, with focus on it.

**The form card** (`section aria-labelledby`, `CARD_STYLES`, `CardHead` "New topic", `h2` `tabindex="-1"`; `<form noValidate class="grid gap-5 px-4 pb-4">`; from `md` Topic and First learned share a row, `md:grid-cols-[minmax(0,1fr)_12rem]`, and the two linked-item selects share the next):
1. **"Topic"**. Hint "A short name, such as “Chunking strategies”. Up to 120 characters." Text field, `autocomplete="off"`.
2. **"First learned"**. Hint "Today, unless you learned it earlier." `type="date"`, today in the person's time zone, `max` today, `max-w-[12rem]`.
3. **"Linked item (optional)"**: the picker of 13.9.
4. The form error line (after a failed save), `<p role="alert" class="type-small text-danger">`.
5. Buttons **"Save topic"** (primary, loading "Saving…") and **"Cancel"** (secondary). Below `md` stacked, full width; from `md` one row, left-aligned.

Confidence and notes aren't here: they're on the topic's page (the scope's "the rest can be filled in later").

| Action | Line (under the button, `role="status"`, or the form's error line) | After | Focus |
|---|---|---|---|
| Save, OK | "Added Chunking strategies. First revision: Sat 12 Dec." then the link **"Add details"** to `/log/{id}` (name "Add details: Chunking strategies"). When first learned is 3 or more days ago the topic is already due: "Added Chunking strategies. It's due for revision today." | The form closes and empties; the topic appears in "Topics" or "Due for revision"; facts update | "Add topic" |
| Field problem | The field's message (13.10); form line "Fix the 1 problem above, then save again." | Typed values stay | The field |
| Duplicate name (`duplicate`) | Under Topic: "You already have a topic called “Chunking strategies”." with the link **"Open it"** (to that topic's page; name "Open Chunking strategies") | Typed values stay | "Topic" |
| `limit` | Form line "You have 500 topics, the most you can keep. Delete one you no longer need, then add this one." | Typed values stay | Stays on "Save topic" |
| `failed` | Form line "Couldn't save the topic. Check your connection and try again." | Typed values stay | Stays on "Save topic" |
| `signed-out` | `save.markSignedOut()` | Fields read-only, readable | Unchanged |
| Cancel | Nothing | The form closes and empties | "Add topic" |

The duplicate check ignores letter case: "chunking Strategies" matches "Chunking strategies". The message quotes the saved name, not the typed one. Learned topics count: a learned topic can't be added again; open it and use "Revise again".

**The 500 limit.** At 500 topics (learned included), a line shows under "Add topic" from the first render: "You have 500 topics, the most you can keep. Delete one you no longer need to add another." (`type-small text-warn max-w-[34em]`, in the button's `aria-describedby`, not live). The button stays enabled (a disabled button can't say why), and saving gets the `limit` answer.

### 13.6 Due for revision, and the Record revision Dialog

**Card "Due for revision"** (`Card`): `h2` "Due for revision", the number on the right (`num`, `muted`, visually hidden " topics due", "1 topic due"), sub line **"Oldest first. Record how a quick self-quiz went."** Then the card's status line (empty until something is recorded; `role="status"`, `empty:sr-only`, `type-small`, padding 0 16 px 8 px). Rows in a `<ul>`, 1 px `line` dividers.
- **Which:** topics that aren't learned and whose next revision is today or earlier, in the person's time zone.
- **Order:** oldest next-revision date first (most overdue at the top); the same date: oldest first learned first.
- **Empty** (topics exist, none due): one line in the card body, "Nothing due today. Next up: Reranking, Sat 12 Dec." (`small`, `muted`; the topic soonest due). The card stays, so the "toast" line above it can still be read after the last one is recorded.

**Due row** (`<li>`, padding 12 px 16 px, `grid gap-1`; from `md` `md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-4`, the button in column 2 spanning the rows):
1. **Name line:** a link to `/log/{id}` (`type-body-strong text-accent underline underline-offset-2`, `[overflow-wrap:anywhere]`), then the chips in a `flex flex-wrap gap-2` group: the stage chip ("3-day", visually hidden prefix "Stage: ") and, when Claude added the topic, the "Claude" chip (visually hidden prefix "Added by "). Below `md` the chips wrap under the name when they don't fit.
2. **Due line**, `type-small`: the wording below.
3. **"Record revision"**: secondary `sm` Button, name "Record revision: Reranking". Below `md` under the due line, `w-fit`; from `md` in column 2, top-aligned.

**Due wording** (rows on `/log`, the Home card, the topic page; dates in the person's time zone; calendar days), as Jobs (11.15.4):

| Next revision | Text | Look |
|---|---|---|
| Before today | "Overdue by 1 day" / "Overdue by 12 days" | `danger`, weight 500. The words carry the meaning; the colour only repeats it |
| Today | "Due today" | `ink`, weight 500 |
| Tomorrow | "Due tomorrow" | `ink`, weight 500 |
| Later | "Due Sat 12 Dec"; another year "Due Mon 4 Jan 2027" | `muted` |
| Learned | "Learned on 4 Dec" (the date of the Good that finished it) | `muted` |

**The Record revision Dialog.** The shared Dialog (section 4) in a new **form variant**: same box, width `min(440px, 100% - 32px)`, `max-height` with its own scroll; not destructive, so a click on the backdrop does nothing and Escape cancels (unless pending).

```
390 px (Dialog 358 px)
+--------------------------------------+
| Record revision                      |   title: "Record revision"
| Reranking · now on the 7-day stage   |   sub line (small, muted)
|                                      |
| How did it go?                (legend)|
| (•) Good                             |
|     Moves to the 21-day stage.       |
|     Next revision: Wed 30 Dec.       |
| ( ) Shaky                            |
|     Stays at the 7-day stage.        |
|     Next revision: Wed 16 Dec.       |
| ( ) Missed                           |
|     Back to the 3-day stage.         |
|     Next revision: Sat 12 Dec.       |
|                                      |
| Date                                 |
| [09/12/2026      ]                   |
| Score (optional)                     |
| If you answered questions: right     |
| answers out of how many.             |
| [ 2 ] of [ 3 ]                       |
| Note (optional)                      |
| [Mixed up recall and precision     ] |
|                                      |
| [         Save revision           ]  |
| [            Cancel               ]  |
+--------------------------------------+
```

- **Title** "Record revision"; **sub line** "{topic} · now on the 7-day stage" (`small`, `muted`; the name in `<bdi>`). The Dialog's accessible name is the title plus the topic: `aria-labelledby` both.
- **Fields**, in a `<form noValidate class="grid gap-5">`:
  1. **"How did it go?"**: a `<fieldset>` with that `<legend>` (`body-strong`), three native radios, each a 44 px row (`label` wrapping the radio and two lines): the word ("Good", "Shaky", "Missed", `body-strong`) and its effect (`small`, `muted`, in the radio's `aria-describedby`). None chosen at first. The effect lines are worked out in the browser from the topic's stage and the Date field, with the rules of `M10-DESIGN.md` section 4:
     - Good, stage 0 or 1: "Moves to the 7-day stage. Next revision: Wed 16 Dec." ("21-day", "Wed 30 Dec"). Stage 2: **"Marks it learned. No more revisions."**
     - Shaky: "Stays at the 3-day stage. Next revision: Sat 12 Dec."
     - Missed: "Back to the 3-day stage. Next revision: Sat 12 Dec." (stage 0: "Stays at the 3-day stage. …")
     - **Back-dated** (Date earlier than the topic's latest revision): the three effect lines are replaced by one line under the legend, `small`, `ink`: "This is earlier than your last revision (11 Dec), so it's added to the history without changing the schedule."
  2. **"Add as a weak area"** (only while Missed is chosen; appears right under the radios, no animation): a native checkbox, off, label "Add as a weak area", and when ticked a text field under it, label "Weak area", hint "Up to 200 characters.", filled with the topic's name. Choosing another result hides both and the weak area isn't saved.
  3. **"Date"**: `type="date"`, today, `max` today, `min` the first-learned date, `max-w-[12rem]`. Hint "Today, unless you revised on an earlier day."
  4. **"Score (optional)"**: hint "If you answered questions: how many you got right, out of how many." Two number fields in a row, `inputmode="numeric"`, `w-20` each, with "of" between them (`body`, `muted`); visually hidden labels "Right answers" and "Out of" (the group is a `fieldset` with the visible legend "Score (optional)"). Both empty, or both filled.
  5. **"Note (optional)"**: one-line text field (a single line keeps the Dialog short; long notes go on the topic), hint "One line, such as “Mixed up recall and precision”. Up to 1,000 characters."
  6. The form error line (`role="alert"`, `small`, `danger`), above the buttons.
  7. Buttons **"Save revision"** (primary, loading "Saving…") and **"Cancel"** (secondary). Below `md` stacked, full width; from `md` one row, right-aligned, as every Dialog.
- **Focus:** on open, the first radio ("Good"; the fieldset is the Dialog's "field", section 4's rule). Arrow keys move between the radios and choose them (native). Cancel and Escape return focus to the "Record revision" button that opened it.
- **Checks** (on save; formats on blur as 11.4): no result → "Choose how it went." (on the fieldset, focus to "Good"); the rest in 13.10. A failed save keeps the Dialog open with the values.

**Results**

| Outcome | Card status line (`role="status"`) | After | Focus |
|---|---|---|---|
| Saved, schedule moved | "Recorded Good for Reranking. Next revision: Wed 30 Dec." | Dialog closes; the row leaves "Due for revision" (its next date is later) and appears in Topics; facts and menu count update | The next row's "Record revision", else the previous row's, else the card's `h2` |
| Saved, now learned | "Recorded Good for Reranking. It's learned: no more revisions." | Row moves to "Learned (N)" | As above |
| Saved with a weak area | "Recorded Missed for Reranking. Next revision: Sat 12 Dec. Added “Reranking” to your weak areas." | The weak area appears in "Weak areas" | As above |
| Saved, back-dated | "Added to the history of Reranking. The schedule didn't change, because a later revision is already recorded." | The row stays where it is | The row's "Record revision" |
| Field problem | The field's message; error line "Fix the 1 problem above, then save again." | Dialog stays | The first field with a problem |
| `limit` (50 revisions) | Error line "This topic has 50 revisions, the most one topic can keep, so this one wasn't saved." | Dialog stays | "Save revision" |
| `limit` (50 weak areas) | Under the checkbox: "You have 50 open weak areas, the most you can keep. Resolve one, or untick “Add as a weak area”." Nothing is saved | Dialog stays | The checkbox |
| `not-found` | The Dialog closes; card line "Reranking was deleted in another tab or on another device." | Row leaves on refresh | The next row's button, else the card's `h2` |
| `learned` (finished in another tab) | Error line "Reranking was marked learned in another tab, so this wasn't saved. Open it to revise it again." with the link "Open Reranking" | Dialog stays | "Save revision" |
| `failed` | Error line "Couldn't save the revision. Check your connection and try again." | Dialog stays | "Save revision" |
| `signed-out` | Dialog closes; `save.markSignedOut()` | | The opener |

The status line replaces its text on each save (a new id each time, so the same words are announced again) and is cleared when the search or filter changes. On the topic page the same lines go in the "Revision" card (13.9).

### 13.7 Topics and Learned (N)

**Card "Topics"**: `h2` "Topics", count on the right (visually hidden " topics"), sub line **"Not due yet, soonest first. The chip shows the gap before the next revision."** Rows in a `<ul>`.
- **Which and order:** topics that aren't learned and aren't due; soonest next revision first; the same date, name A to Z.
- **Row** (padding 12 px 16 px, `grid gap-1`; from `md` `md:grid-cols-[minmax(0,1fr)_12rem] md:gap-x-4`): the name link and chips (as a Due row); in column 2 from `md` (under them below `md`) the due line ("Due Sat 12 Dec") and, when set, "Confidence 4 of 5" (`small`, `muted`). No buttons: everything else is on the topic's page, so the list stays one Tab stop per topic.
- **Empty** (none upcoming, some due or learned, no search or filter): the card is hidden.

**CollapsibleCard "Learned (N)"** (section 4, CollapsibleCard): title "Learned (12)", sub line **"Off your revision lists. Open one and use Revise again to bring it back."**, closed on every visit (not stored), forced open while a search or the Learned filter has matches in it. Rows: as Topics, with the `ok` chip "Learned" in place of the stage chip and "Learned on 4 Dec" as the due line; most recently learned first.

### 13.8 Weak areas

**Card "Weak areas"**: `h2` "Weak areas", count of open ones on the right (visually hidden " open"), sub line **"Things you keep getting wrong. Resolve one when it stops tripping you up."**
- **Open rows** (`<ul>`, padding 12 px 16 px; from `md` `md:grid-cols-[minmax(0,1fr)_auto]`): the text (`body`, `ink`, `[overflow-wrap:anywhere]`); under it (`small`, `muted`) "Opened 3 Dec", then " · Topic: " and a link to the tied topic ("Reranking", `accent` underline) when there is one, and the "Claude" chip when Claude added it; then **"Resolve"** (secondary `sm`, name "Resolve: Mixing up recall and precision"). Order: oldest opened first.
- **Empty** (no open ones): one line, "No open weak areas." (`small`, `muted`).
- **"Add weak area"**: a ghost `sm` Button with `PlusIcon` at the card's foot (padding 8 px 16px 12 px). It opens an in-card form in its place: **"Weak area"** (hint "One line, such as “Mixing up recall and precision”. Up to 200 characters."), **"Topic (optional)"** (a select: "No topic", then every topic A to Z, learned ones included), **"Save weak area"** (primary `sm`) and **"Cancel"** (secondary `sm`). Focus as "Add topic". At 50 open: the line "You have 50 open weak areas, the most you can keep. Resolve one to add another." under the button (`warn`, as the 500 line), and the save answers "You have 50 open weak areas, the most you can keep. Resolve one, then add this one."
- **Resolve:** one tap, no Dialog (nothing is lost; Reopen undoes it). The row leaves the open list at once and goes to the top of "Resolved (N)"; a visually hidden polite announcement "Resolved: Mixing up recall and precision." Focus moves to the next open row's "Resolve", else the previous one's, else "Add weak area". Failed: the row comes back with "Couldn't resolve this. Try again." (`danger`) and Try again; the page's save-failed banner shows.
- **CollapsibleCard-style fold "Resolved (N)"** inside the card's foot (a disclosure button, `aria-expanded`, 44 px; not a separate card, so the two lists stay together): closed on every visit, opened while a search matches a resolved area. Rows: text in `muted`, "Opened 3 Dec · Resolved 8 Dec", topic link and chip as above, and **"Reopen"** (secondary `sm`, name "Reopen: …"). Most recently resolved first. Reopen moves it back to the open list (oldest-opened order), announced "Reopened: …", focus to the next resolved row's "Reopen", else the fold button. At 50 open, Reopen answers under the row: "You have 50 open weak areas, the most you can keep. Resolve one before reopening this."
- A weak area whose topic was deleted keeps its text and dates; its "Topic:" part simply isn't there.
- No editing or deleting of weak areas in M10a (not in the scope; Later).

### 13.9 The topic's page (`/log/{id}`)

Route `app/(app)/log/[id]`, `<title>` **"Learning topic · FDE Journey"**. Scoped to the session user: an unknown, malformed or another person's id shows the in-app not-found (it never says whether the id exists). **Column at most 640 px**, left-aligned in the 960 px column, as `/jobs/{id}`. Key the form by `[id]` (the Cache Components rule).

Order:
1. **Back link** "← Learning log" (`BackLink`), to `/log`.
2. **PageHeader:** `h1` the topic name (`[overflow-wrap:anywhere]`; updates after a save). Facts: "First learned" "1 Dec 2026", "Stage" "7-day" (or "Learned"), "Next revision" "Wed 16 Dec" (or "None"), and "Added by" "Claude" only when Claude added it.
3. **Banners** (hidden section, offline, signed out, "Loaded the saved version…", failures that aren't the form's).
4. **Card "Revision"** (`h2`): the due line (13.6 wording, `body`), its status line (`role="status"`), and **"Record revision"** (primary, opens the 13.6 Dialog). For a **Learned** topic: the text "Learned on 4 Dec 2026. It's off your revision lists." and **"Revise again"** (secondary) instead.
   - **Revise again:** one tap, no Dialog (nothing is lost; the history stays). It puts the topic back at the 3-day stage, due today + 3. Status line "Back on your revision list. Next revision: Sat 12 Dec." The card switches to the Record revision look, and focus moves to "Record revision". Failed: "Couldn't bring it back. Try again." with Try again.
5. **The form** (`<form noValidate>`), one Card **"Details"** (`h2`), then its error line, the stale-tab message, **"Save changes"** and the form's status line.
6. **Card "Revision history"** (`h2`).
7. **Card "Delete topic"** (`h2`).

```
390 px                                        1280 px: the same column, 640 px wide, left-aligned in 960
+------------------------------------+
| ← Learning log                     |
| Chunking strategies          (h1)  |
| FIRST LEARNED 1 Dec 2026           |
| STAGE 3-day  NEXT REVISION Today   |
| ADDED BY Claude                    |
| +--------------------------------+ |
| | Revision                       | |
| | Due today                      | |
| | (status line)                  | |
| | [     Record revision        ] | |
| +--------------------------------+ |
| +--------------------------------+ |
| | Details                        | |
| | Topic                          | |
| | Linked item (optional)         | |   from md: [Section v] [Item v]
| |  Section [Roadmap tasks     v] | |
| |  Item    [Chunking and ret… v] | |
| |  → Open: Chunking and retr…    | |
| | First learned                  | |   from md: [First learned] [Next revision]
| | Next revision                  | |
| | Confidence (optional)          | |
| | Notes (optional)               | |
| | 312 of 2,000 characters        | |
| +--------------------------------+ |
| [        Save changes          ]   |
| +--------------------------------+ |
| | Revision history               | |
| | Shaky · 1 of 3   4 Dec 2026    | |
| |   Mixed up overlap and size    | |
| | Good · Claude    9 Dec 2026    | |
| +--------------------------------+ |
| +--------------------------------+ |
| | Delete topic                   | |
| | [Delete topic] (danger-second.)| |
| +--------------------------------+ |
+------------------------------------+
```

**Fields** (the shared look of 11.4; `aria-describedby` = hint then error; 16 px text):

| Field | Control | Hint |
|---|---|---|
| Topic | Text, `autocomplete="off"` | "Up to 120 characters." |
| Linked item (optional) | The picker below | "An item this topic comes from, such as a roadmap task or a paper. It links from here to the item." |
| First learned | `type="date"`, `max` today, `max-w-[12rem]` | "Changing it doesn't move the next revision." |
| Next revision | `type="date"`, `min` today, `max-w-[12rem]`. **Not shown for a Learned topic** | "Set by your results. Change it to move this revision to another day." |
| Confidence (optional) | Select: "Not set", "1 (not sure)", "2", "3", "4", "5 (very sure)" | "How sure you feel, from 1 to 5." |
| Notes (optional) | Textarea (`TEXTAREA_STYLES`, `min-h-[160px]`), counter "312 of 2,000 characters" (`num`, `muted`, `danger` when over; described, not live) | "Anything worth keeping about this topic. Up to 2,000 characters." |

The stage isn't a field (the scope: never typed in). It's in the facts and changes only through results and Revise again.

**The linked item picker** (Add topic and the Details card):
- A `fieldset` with the legend "Linked item (optional)" and the hint. Inside, two native selects (`SELECT_STYLES`, 44 px, `w-full max-w-full`; from `md` side by side, `md:grid-cols-2`):
  1. **"Section"**: "No linked item" (empty), then only the sections the person shows, in menu order: "Roadmap tasks", "Learning resources", "Reading", "Scaler classes", "Certifications", "Courses & badges", "Projects", "Career". Scaler only while unlocked.
  2. **"Item"**: shown once a section is chosen; options grouped with `<optgroup>`: Roadmap tasks and Learning resources by "Phase 2" (resources as "{task title}: {resource title}"), Reading by "Papers" and "Books", Scaler by "Module 3", Certifications and Projects by their name; Courses & badges and Career in one group. Published admin-added items are included; hidden ones aren't. First option "Choose an item" (empty).
- Under them, when an item is chosen: a link **"Open: {item title}"** (`small`, `accent`, underlined, to `/{page}#item-{id}`, same tab; name "Open the linked item: {title}"). On the topic page this is how the person gets to the item.
- Changing Section clears Item. Section chosen but no item: the field is treated as empty on save (no error), so a half-made choice never blocks the form.
- **An id the picker doesn't know** (the item was unpublished, its section was hidden, or a Claude session linked something that's gone): the two selects can't show it, so they're replaced by a line (`small`, `ink`): **"Linked to an item that isn't available now (xr12)."** with the inline text button **"Choose another"** (shows the selects, empty) and **"Remove the link"** (clears it). Saving without touching it keeps the stored id (the server checks the id only when it changes).
- **Server refusal** (the id changed and isn't one the person can see, for example an item hidden in another tab while this page was open): the field message **"That item isn't available. Choose another, or choose “No linked item”."** on the Item select; nothing is saved. From the Claude endpoint the same check answers "Operation 2: no item with the id l9-9 that you can see." (the endpoint's words; shown to the person only through the Claude session).

**Save changes** (primary, `w-fit` from `md`; loading "Saving…"); the form sends the topic's `updatedAt` as the page last had it.

| Action | Form status line or error line | After | Focus |
|---|---|---|---|
| Save, OK | "Saved." (clears after 2.5 s) | Fields show the cleaned values; `h1` and facts update | "Save changes" |
| Field problem | The field's message; "Fix the 2 problems above, then save again." | Typed values stay | The first field with a problem |
| Duplicate name | Under Topic: "You already have a topic called “Reranking”." + "Open it" | Typed values stay | "Topic" |
| `conflict` | The stale-tab message below | | |
| `not-found` | "This topic was deleted, so your changes weren't saved." + "Go to Learning log" | Typed values stay | "Save changes" |
| `failed` | "Couldn't save your changes. Check your connection and try again." | Typed values stay | "Save changes" |
| `signed-out` | `save.markSignedOut()` | Fields read-only | Unchanged |

**Changed in another tab** (11.15.6's guard, same words adapted): "This topic was changed in another tab, on another device or by a Claude session after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version." with **"Load the saved version"**; banner after loading "Loaded the saved version. Your edits were discarded." Recording a revision or Revise again on this page sends the page's `updatedAt` and takes the returned one only when the server says the copy was current (the `stale` flag of 11.15.13 item 7), so the person's own revision never makes their next Save refuse.

**Card "Revision history"** (`h2`; sub line **"Oldest first. Only the latest revision sets the schedule."**): an `<ol>`, rows `grid grid-cols-[minmax(0,1fr)_auto] gap-x-3`, 1 px `line` dividers, padding 8 px 16 px, at least 40 px tall, not interactive:
- Line 1: the result word (`body-strong`), then " · 2 of 3" when scored (`num`), and the "Claude" chip when Claude recorded it; the date on the right (`num`, `muted`, "4 Dec 2026").
- Line 2, when there's a note: the note (`small`, `muted`, `[overflow-wrap:anywhere]`, line breaks kept).
- Order: by revision date, oldest first; the same date, in the order recorded. Back-dated ones land in their date's place.
- Screen readers hear "Shaky, 1 of 3, 4 Dec 2026, Mixed up overlap and size" (visually hidden commas).
- Empty: "No revisions yet. The first one is due Sat 12 Dec." (`small`, `muted`).
- At 50: a line under the list, "This topic has 50 revisions, the most one topic can keep." (`small`, `warn`); "Record revision" stays enabled and answers with the limit message.

**Card "Delete topic"** (`h2`): text "Deletes this topic and its revision history for good. Weak areas tied to it stay. It can't be undone." (`small`, `muted`), then a `danger-secondary` Button **"Delete topic"** (disabled offline).
- **Destructive Dialog** (focus on Cancel; backdrop does nothing): title **"Delete Chunking strategies?"**; body **"This deletes the topic and its 4 revisions for good. A weak area tied to it stays, without the link. It can't be undone."** ("its 1 revision"; with none: "This deletes the topic for good. …"; with no tied weak area the middle sentence is left out); buttons "Cancel" / **"Delete"** (`danger`, loading "Deleting…").
- **Success:** `router.replace("/log")`; info banner "Deleted Chunking strategies." through `useNotices`, never in the address; focus to the `h1` "Learning log".
- `not-found`: the same move, banner "That topic was already deleted." `failed`: Dialog stays, "Couldn't delete the topic. Nothing was deleted. Try again." (`role="alert"`). `signed-out`: Dialog closes, `save.markSignedOut()`.

**Page states:** as `/jobs/{id}` (11.15.6): loading skeleton (back link at once; 32 by 280 px `h1` bar, two facts bars, a card with a 44 px block, a card with five 44 px blocks and a 160 px block, a 44 by 160 px button, a card with three 40 px rows); offline (banner; Record revision, Revise again, Save changes, Delete disabled; fields editable); signed out (fields read-only, buttons disabled); hidden section (works, with the banner); not found; page error.

### 13.10 Search, filter, limits and messages

**Toolbar** (section 4): SearchField, placeholder **"Search log…"**, visually hidden label "Search this page"; and a filter select, visually hidden label **"Show"**: **"All topics"**, **"Due"**, **"Weak area"**, **"Learned"**, **"Added by Claude"**. Both in the address (`?q=`, `?status=due|weak|learned|claude`, tied to the page's own path, `syncFromUrl`). Live region "4 topics shown" ("1 topic shown"; with weak areas matching too: "4 topics and 2 weak areas shown"), 400 ms after the last change.

| Choice | Due for revision | Topics | Learned (N) | Weak areas |
|---|---|---|---|---|
| Search text | Name or notes contain it (case-insensitive) | Same | Same; opens the fold if any match | Text contains it; opens "Resolved" if a resolved one matches |
| All topics | All | All | All | All |
| Due | All due | Hidden | Hidden | Hidden |
| Weak area | Topics tied to an open weak area | Same | Same | Open ones only |
| Learned | Hidden | Hidden | All, fold forced open | Hidden |
| Added by Claude | Topics Claude added | Same | Same | Weak areas Claude added |

A card with no matching rows is hidden (the Card rule). **Empty states** (EmptyState, section 4), when nothing on the page matches:
- Due, no search: **"Nothing is due today."** (no button).
- Weak area, no search: **"No topics have an open weak area."**
- Learned, no search: **"No learned topics yet. A topic is learned after a Good revision at the 21-day stage."**
- Added by Claude, no search: **"Nothing added by Claude yet."**
- Anything else: the existing "Nothing matches this search or filter." with "Clear search and filter".

**Field messages** (shared by the add form, the topic page and the Dialog; the server answers `invalid` with `field` and the same words; the client adds "This has 131."):

| Field | Problem | Message |
|---|---|---|
| Topic | Empty | "Add the topic's name." |
| Topic | Over 120 | "Topic names can be up to 120 characters. This has 131." |
| Topic | Same name, ignoring case | "You already have a topic called “Chunking strategies”." + "Open it" |
| First learned | Empty or not a real date | "Use a real date." |
| First learned | In the future | "First learned can't be in the future." |
| First learned | After the earliest revision (topic page) | "First learned can't be after your first revision (4 Dec 2026)." |
| Next revision | Before today | "Choose today or a later date." |
| Linked item | Not one the person can see | "That item isn't available. Choose another, or choose “No linked item”." |
| Confidence | Not 1 to 5 (server only) | "Choose a confidence from 1 to 5, or Not set." |
| Notes | Over 2,000 | "Notes can be up to 2,000 characters. This has 2,120." |
| Result | None chosen | "Choose how it went." |
| Revision date | In the future | "The date can't be in the future." |
| Revision date | Before first learned | "The date can't be before you first learned this topic (1 Dec 2026)." |
| Score | Only one number | "Fill in both numbers, such as 2 of 3, or leave both empty." |
| Score | Out of not 1 to 20 | "The “out of” number can be from 1 to 20." |
| Score | Right answers more than out of, or below 0 | "The score can be from 0 to 3." (the out-of number) |
| Revision note | Over 1,000 | "The note can be up to 1,000 characters. This has 1,040." |
| Weak area | Empty | "Add the weak area." |
| Weak area | Over 200 | "Weak areas can be up to 200 characters. This has 214." |
| Current focus | Over 200 | "The focus can be up to 200 characters. This has 214." |

**Limits** (all on save, never by disabling a button):

| Limit | Where it shows | Words |
|---|---|---|
| 500 topics | Line under "Add topic"; form error | "You have 500 topics, the most you can keep. Delete one you no longer need to add another." / "… Delete one you no longer need, then add this one." |
| 50 revisions per topic | Topic page history; Dialog error | "This topic has 50 revisions, the most one topic can keep." / "… so this one wasn't saved." |
| 50 open weak areas | Line under "Add weak area"; add error; Missed checkbox; Reopen | "You have 50 open weak areas, the most you can keep. Resolve one to add another." / "… Resolve one, then add this one." / "… Resolve one, or untick “Add as a weak area”." / "… Resolve one before reopening this." |
| Section off (endpoint only) | Not on screen; the Claude session gets it | "The learning log is turned off in Settings." |

One-line fields are cleaned as content titles are (control and direction-override characters dropped); notes keep their line breaks. Fields show the cleaned text after a save, with no message.

### 13.11 Home: the "Revision due" card

**Place:** after the NowPanel, **before** the Starred card (section 5, Home, new item 4a; Starred becomes 4b). It's about today, Starred is about "keep in mind", so the time-bound card goes first. It renders with the rest of `HomeContent`, has no skeleton of its own, and never pushes the tiles or NowPanel down.

**When:** only when the Learning log section is on **and** at least one topic is due today or overdue. Otherwise nothing: no card, no heading, no hint (the scope: Home doesn't get louder for someone not using the log).

```
390 px                                         1280 px
+----------------------------------------+     +-----------------------------------------------------------+
| Revision due                         5 |     | Revision due                                           5  |
| Topics to quiz yourself on today.      |     | Topics to quiz yourself on today.                         |
| → Reranking                            |     | → Reranking               → Chunking strategies           |
|   Overdue by 2 days   (danger)         |     |   Overdue by 2 days         Due today                     |
| → Chunking strategies                  |     | → Prompt caching                                          |
|   Due today                            |     |   Due today                                               |
| → Prompt caching                       |     | and 2 more · Go to Learning log                           |
|   Due today                            |     +-----------------------------------------------------------+
| and 2 more · Go to Learning log        |
+----------------------------------------+
```

- **Card:** `<section aria-labelledby>`, `CARD_STYLES`; `CardHead` `h2` **"Revision due"**, sub **"Topics to quiz yourself on today."**, the number due on the right (`num`, `muted`; visually hidden " due").
- **Entries:** up to **3**, the same order as `/log`'s Due card (most overdue first). Each a link built like the Starred entries (12.11; `flex min-h-11 items-start gap-2 rounded-sm py-2.5`, "→" `accent` `aria-hidden`): line 1 the name (`body` 500, `ink`), line 2 the due wording (13.6). Target `/log/{id}`. One column below `md`, two from `md` (`md:grid-cols-2`, row by row).
- **Foot line** (`small`, `muted`): with more than 3, "and 2 more · " then the link **"Go to Learning log"** (to `/log?status=due`); with 3 or fewer, only the link. The link is always there, so recording is one tap away. Name "Go to Learning log, 5 due".
- No Record revision on Home: the Dialog lives on `/log` (Later).
- Updates at the person's midnight with Home's existing `MidnightRefresh`.

### 13.12 Privacy page, Download my data, Claude export and Settings texts

**Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit):
- "In short", third bullet: "Admins see counts and dates, and what you suggest to them; never your notes, links, Weekly notes, job applications, learning log or email address."
- "What's stored", a **new bullet after the job applications bullet**: "Learning log, if you use it: the topics you add (name, linked item, when you first learned it, how sure you feel, notes, and when each is next due for revision), each revision's date, result (Good, Shaky or Missed), optional score and one-line note, your weak areas, your current focus, and whether you or a Claude session added each one. The questions and your answers to them are never stored."
- "What's stored", the export keys bullet adds: "… when it was created, when it was last used, and whether it can add to your learning log."
- "Where it's stored", the Vercel bullet: "… The app never writes your notes, links, job applications, learning log, email address or keys to them."
- "Who can see it", the admin bullet's last sentence: "Never your notes, links, Weekly notes, job applications, learning log, time zone or email address."
- "Who can see it", the export key bullet: "Anyone you give one of your Claude export keys to (for example a Claude session): your ticks, stars, what's in progress, notes, links, section choices, weekly goal, time zone, job applications (without their contact line) and, while it's on, your learning log, until you revoke the key in Settings. A key you allowed to add to your learning log can also add topics, revision results and weak areas, and set your current focus; it can't delete or change anything else."
- "Who can see it", the owner bullet (the scope's words, approved with M10-DESIGN on 2026-12-09): "… and they don't read your notes, links, Weekly notes, job applications or learning log."
- "Download or delete your data", Download: "… your suggestions, your job applications with their stage history, and your learning log (topics with their revisions, weak areas and current focus), as a JSON file …"
- Delete: "… removes your account, progress, notes, activity, settings, suggestions, job applications, learning log, export keys, notification devices and sign-ins at once. …"

**Settings card texts:**
- Your data: "Download everything you've saved: your GitHub profile details, ticks, stars, what's in progress, notes, links, Weekly notes, section choices, weekly goal, time zone, activity history, the devices you get notifications on, your suggestions, your job applications and your learning log. It comes as a JSON file (a plain text format other apps can read)."
- Claude export keys: 13.2.
- Delete account: "Deletes your account and everything in it: progress, notes, links, Weekly notes, settings, suggestions, job applications, learning log, notification devices and sign-ins. …"; Dialog body the same list.

**Admin pages:** nothing changes. "Last active" moves with log saves (a time, not content). Insights counts a recorded revision as an active day (the scope) with no new copy: the streak and calendar already say "active days".

### 13.13 Contrast (pairs from section 2.2 and 11.15.10; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `page` | Fact values, current focus text | 15.41 | 15.50 |
| Text | `muted` | `page` | Description, fact labels, "Not set." | 5.25 | 7.07 |
| Text | `accent` | `page` | "← Learning log", "Add details" | 4.83 | 9.57 |
| Text | `warn` | `page` | 500 limit line | 5.21 | 10.02 |
| Text | `accent` | `surface` | Topic links, "Open: …", "Go to Learning log", "→" | 5.25 | 8.82 |
| Text | `ink` | `surface` | "Due today", result words, weak area text, field text | 16.76 | 14.29 |
| Text | `muted` | `surface` | Later due dates, confidence, hints, history dates, effect lines | 5.71 | 6.52 |
| Text | `danger` | `surface` | "Overdue by 2 days", errors, the Delete button | 6.57 | 8.11 |
| Text | `warn` | `surface` | 50-revision and 50-weak-area lines (in cards) | 5.67 | 9.24 |
| Text | `muted` | `sunk` | Stage and "Claude" chips (`neutral`) | 4.91 | 5.98 |
| Text | `accent` | `accent-soft` | "Learned" chip (`ok`) | 4.61 | 6.42 |
| Text | `accent-ink` | `accent` | "Add topic", "Record revision" (topic page), "Save revision", "Save changes" | 5.25 | 8.69 |
| Text | `danger-ink` | `danger` | "Delete" in the Dialog | 6.57 | 8.66 |
| UI | `line-strong` | `surface` / `page` | Field, select, radio, checkbox borders; secondary buttons | 3.93 / 3.61 | 3.68 / 3.99 |
| UI | `accent` | `surface` / `page` | Checked radio and checkbox, focus rings | 5.25 / 4.83 | 8.82 / 9.57 |
| UI | `danger` | `surface` | Invalid field border, `danger-secondary` | 6.57 | 8.11 |

Lowest text pair: 4.61 (`ok` chip, already in use). All UI pairs 3.61:1 or more.

### 13.14 Responsive (320, 390, 768, 1280+; light and dark)

| Width | `/log` | `/log/{id}` | Dialog | Home card |
|---|---|---|---|---|
| 320 | Card rows 254 px inside: name, chips (wrap under a long name), due line, "Record revision" under it; facts wrap to three lines; focus "Edit" under the text; toolbar on two rows (search, then the filter at natural width, about 136 px for "Added by Claude"); add form one column | 288 px cards; date fields 12 rem; pickers stacked | Box 288 px; radios' effect lines wrap to two or three lines; score fields 80 px each with "of" (about 190 px) fit; buttons stacked | One column; due lines wrap |
| 390 | As the layout in 13.3 | As 13.9 | 358 px box, as drawn in 13.6 | As 13.11 |
| 768 | Rows in two columns (`md`): the button or due column on the right; facts on one line; add form's Topic and First learned side by side | 640 px column; pickers and the two dates side by side | 440 px box; buttons in one row, right-aligned | Two columns of entries |
| 1280 to 1920 | The 960 px column | 640 px, left-aligned in 960 | 440 px | Two columns, about 450 px each |

- **No sideways scrolling, 320 to 1920:** names, notes, weak areas, focus, the `h1` and linked-item titles use `[overflow-wrap:anywhere]`; every field and select `w-full max-w-full` except dates (`max-w-[12rem]`) and score fields (`w-20`); grid columns `minmax(0, …)`; long Item options are clipped by the native select itself, never the page.
- **Light and dark:** existing tokens only; chips on `sunk` and `accent-soft`; the Dialog on `surface` over the scrim (0.3 light, 0.6 dark).
- **Phone landscape (844×390):** the Dialog's own scroll (`max-height: calc(100dvh - 32px)`) keeps "Save revision" reachable; the sheet-height rule covers the longer More sheet.

### 13.15 Accessibility (the checklist, applied)

- **Text contrast:** every pair in 13.13 is 4.61:1 or more; UI pairs 3.61:1 or more.
- **Focus:** visible ring on every control, including radios, the score fields and the fold buttons. Never falls to the page body: after a revision the next row's "Record revision" (else the previous, else the card's `h2`); after Resolve or Reopen the next row's button (else the previous, else "Add weak area" or the fold button); after Revise again, "Record revision"; after Delete, the `/log` `h1`; opening an add form focuses its first field, closing it returns to its button. Below `lg`, `scroll-padding-bottom` keeps focused fields above the bottom bar.
- **Keyboard:** native controls only. Radios: Tab into the group, arrows to choose. Enter in a one-line field submits its form; Enter in Notes is a new line. Escape closes the Dialogs (as Cancel, not while pending) and cancels the focus edit; it does nothing in the add forms (closing would throw away typing).
- **Names (WCAG 2.5.3, visible text first):** menu "Log, 3 due"; "Add topic"; "Record revision: Reranking"; "Resolve: Mixing up recall and precision"; "Reopen: …"; "Edit current focus"; "Set a focus"; "Add weak area"; radios "Good", "Shaky", "Missed" described by their effect line; "Open the linked item: {title}"; "Revise again"; "Delete topic"; the Dialog's "Delete" (its title names the topic); fold buttons "Learned (12)", "Resolved (2)"; Home "Go to Learning log, 5 due"; the checkbox "Can add to my learning log".
- **Labelled controls:** every field has a visible label except the toolbar (hidden "Search this page", "Show") and the two score numbers (hidden "Right answers", "Out of", inside the visible legend "Score (optional)"). Hints and errors through `aria-describedby`; errors set `aria-invalid`; the result fieldset's error is tied to the fieldset and focus goes to its first radio.
- **Status messages:** one polite region per card for revision results (`role="status"`, a new id each time); polite hidden announcements for Resolve, Reopen and focus saves; the filter count after 400 ms; `role="alert"` for form and Dialog errors. "Saving…" is shown, never announced. Limit lines and counters are not live.
- **Chips:** read with their hidden prefixes ("Stage: 7-day", "Added by Claude", "Learned"), so a chip never stands alone as an unexplained word.
- **Targets:** buttons, fields, selects, radios and checkbox rows (whole label row), fold heads, Try again, "Open it", "Choose another" and "Remove the link" are at least 44 px tall; Home entries and Topic links in rows follow WCAG 2.5.8 (title links pass by spacing, as section 7).
- **Not colour alone:** "Overdue by 2 days", "Due today", "Learned on 4 Dec" are words; the danger colour repeats them. Stages and sources are words in chips. Results are words.
- **Structure:** `/log` has one `h1` and `h2`s "Due for revision", "Topics", "Learned (12)", "Weak areas" (and "New topic" while open); the weak-area fold is a button under the `h2`, not a heading. `/log/{id}` has `h2`s "Revision", "Details", "Revision history", "Delete topic". The history is an `<ol>`, the lists `<ul>`. Home's card is a `section` with an `h2`.
- **User text:** text only, never HTML; topic names and weak areas inside sentences (status lines, banners, Dialog title, names) wrapped in `<bdi>`; item ids shown with `dir="ltr"`.
- **Reduced motion:** nothing moves. Rows leave and appear without animation; folds open instantly; only the shared button spinner and skeleton pulse, both `motion-safe`.
- **Zoom and reflow:** at 200% text zoom on a 1280 px laptop the page behaves as at 640 px (stacked rows, stacked Dialog buttons), no sideways scroll.

### 13.16 Copy

| Where | Copy |
|---|---|
| Menu | "Log"; count "3" (name "Log, 3 due"), none at 0 |
| Settings, Sections | "Learning log" / "Topics you've learned, when each one is due for revision, and your weak areas." |
| Home first-visit sentence | "Want Scaler, Projects, Career, Jobs or the learning log too? Turn them on in Settings." |
| Hidden banner | "You've hidden the learning log from your menu." + "Turn it back on in Settings" |
| Export keys | Checkbox "Can add to my learning log" + "Lets Claude record topics, revision results and weak areas. It can't delete anything or change anything else. You can't turn this on later: make a new key instead."; rows "Read only · …" / "Can add to your learning log · …"; new key "This key can also add to your learning log."; card text and Revoke body in 13.2 |
| `/log` header | `<title>` "Learning log · FDE Journey"; `h1` "Learning log"; "Topics you've learned and when to revise each one. Spaced revision: you revise a topic after 3 days, then 7, then 21, and a good result moves it to the next gap. Admins never see this." |
| Summary | Facts "Due today" "3 (1 overdue)", "Learned", "Open weak areas"; "Current focus" + text or "Not set."; buttons "Edit" / "Set a focus" |
| Focus edit | "Current focus (optional)" + "What you're concentrating on, such as “RAG evaluation this week”. Up to 200 characters. Claude sessions can see and change it."; "Save focus", "Cancel"; "Current focus saved." / "Current focus cleared."; "Couldn't save the focus. Check your connection and try again." |
| Add topic | Button "Add topic"; card "New topic"; "Topic" + "A short name, such as “Chunking strategies”. Up to 120 characters."; "First learned" + "Today, unless you learned it earlier."; "Linked item (optional)"; "Save topic", "Cancel"; results "Added Chunking strategies. First revision: Sat 12 Dec." / "Added Chunking strategies. It's due for revision today." + "Add details"; "Couldn't save the topic. Check your connection and try again." |
| Due card | "Due for revision" + "Oldest first. Record how a quick self-quiz went."; empty "Nothing due today. Next up: Reranking, Sat 12 Dec."; button "Record revision" |
| Due wording | "Overdue by 1 day" / "Overdue by 12 days" / "Due today" / "Due tomorrow" / "Due Sat 12 Dec" / "Due Mon 4 Jan 2027" / "Learned on 4 Dec" |
| Chips | "3-day", "7-day", "21-day", "Learned", "Claude" (hidden "Stage: ", "Added by ") |
| Record revision Dialog | Title "Record revision"; sub "{topic} · now on the 7-day stage"; legend "How did it go?"; "Good", "Shaky", "Missed"; effects "Moves to the 7-day stage. Next revision: Wed 16 Dec." / "Stays at the 3-day stage. Next revision: Sat 12 Dec." / "Back to the 3-day stage. Next revision: Sat 12 Dec." / "Marks it learned. No more revisions."; back-dated "This is earlier than your last revision (11 Dec), so it's added to the history without changing the schedule."; "Add as a weak area", "Weak area"; "Date" + "Today, unless you revised on an earlier day."; "Score (optional)" + "If you answered questions: how many you got right, out of how many." with "of"; "Note (optional)" + "One line, such as “Mixed up recall and precision”. Up to 1,000 characters."; "Save revision" ("Saving…"), "Cancel" |
| Revision results | "Recorded Good for Reranking. Next revision: Wed 30 Dec." / "Recorded Good for Reranking. It's learned: no more revisions." / "… Added “Reranking” to your weak areas." / "Added to the history of Reranking. The schedule didn't change, because a later revision is already recorded." / "Reranking was deleted in another tab or on another device." / "Reranking was marked learned in another tab, so this wasn't saved. Open it to revise it again." / "Couldn't save the revision. Check your connection and try again." |
| Topics and Learned | "Topics" + "Not due yet, soonest first. The chip shows the gap before the next revision."; "Confidence 4 of 5"; "Learned (12)" + "Off your revision lists. Open one and use Revise again to bring it back." |
| Weak areas | "Weak areas" + "Things you keep getting wrong. Resolve one when it stops tripping you up."; "Opened 3 Dec · Topic: Reranking"; "Resolve", "Reopen"; "Resolved (2)"; "Opened 3 Dec · Resolved 8 Dec"; "No open weak areas."; "Add weak area"; "Weak area" + "One line, such as “Mixing up recall and precision”. Up to 200 characters."; "Topic (optional)", "No topic"; "Save weak area"; announcements "Resolved: …" / "Reopened: …"; "Couldn't resolve this. Try again." / "Couldn't reopen this. Try again." |
| Toolbar | Placeholder "Search log…"; filter "All topics", "Due", "Weak area", "Learned", "Added by Claude"; live "4 topics shown" / "4 topics and 2 weak areas shown"; empties in 13.10 |
| Empty log | "Nothing in your log yet. Add a topic you've just learned, and the app works out when to revise it: after 3 days, then 7, then 21." |
| Topic page | `<title>` "Learning topic · FDE Journey"; back "Learning log"; facts "First learned", "Stage", "Next revision", "Added by"; cards "Revision", "Details", "Revision history", "Delete topic"; "Learned on 4 Dec 2026. It's off your revision lists."; "Revise again"; "Back on your revision list. Next revision: Sat 12 Dec."; "Couldn't bring it back. Try again." |
| Topic fields | Hints in 13.9; Confidence options "Not set", "1 (not sure)", "2", "3", "4", "5 (very sure)"; counter "312 of 2,000 characters"; picker "Section", "Item", "No linked item", "Choose an item", "Open: {title}", "Linked to an item that isn't available now (xr12)." + "Choose another", "Remove the link" |
| Topic results | "Saved." / "This topic was deleted, so your changes weren't saved." + "Go to Learning log" / "Couldn't save your changes. Check your connection and try again."; stale tab "This topic was changed in another tab, on another device or by a Claude session after you opened it, so your edits weren't saved. Copy anything you need, then load the saved version." + "Load the saved version"; "Loaded the saved version. Your edits were discarded." |
| History | "Revision history" + "Oldest first. Only the latest revision sets the schedule."; "Shaky · 1 of 3"; "No revisions yet. The first one is due Sat 12 Dec." |
| Delete | Card "Deletes this topic and its revision history for good. Weak areas tied to it stay. It can't be undone."; "Delete topic"; Dialog "Delete Chunking strategies?" / "This deletes the topic and its 4 revisions for good. A weak area tied to it stays, without the link. It can't be undone." / "Cancel", "Delete" ("Deleting…"); "Deleted Chunking strategies." / "That topic was already deleted." / "Couldn't delete the topic. Nothing was deleted. Try again." |
| Home | "Revision due" + "Topics to quiz yourself on today."; "and 2 more · Go to Learning log" |
| Messages and limits | 13.10 |
| Privacy, Settings, exports | 13.12 |

### 13.17 What the back end provides (proposed names; nothing built yet)

1. **Sections:** `log` in `SECTIONS`, `SWITCHABLE_SECTIONS`, `DEFAULT_SECTIONS` (off), `OWNER_SECTIONS` (on), `SECTION_LABELS` ("Learning log"), `SHORT_LABELS` ("the learning log"). `"/log"` in `NAV_HREFS` **after Home and before Roadmap**, with Insights still placed after Home by the nav components. `phoneSplit` must skip `/log` for the bar and put it first in `more` (after Insights, which the components add). The nav entry uses `NotebookPenIcon` and `countKey: "log"` (the Jobs-style single number).
2. **Constants** (client-safe): stage intervals `[3, 7, 21]`, `nextRevision(stage, result, date)` and `isBackdated` so the Dialog's effect lines and the server agree, the limits (500, 50, 50, lengths), `LOG_MESSAGES` with the words of 13.10, and the due wording helper (reuse Jobs' `dueState`).
3. **Reads:** `getMyLog()` → `today`, `due[]`, `upcoming[]`, `learned[]` already in the 13.6 and 13.7 orders (each with id, name, stage, nextRevision, confidence, source, learnedOn, and whether an open weak area is tied to it), `weakAreas { open[], resolved[] }`, `currentFocus`, `counts { due, overdue, learned, openWeak, topics }`, notes text for search. `getMyTopic(id)` → every field, the linked item's title, page and availability, `revisions[]` in date order, `updatedAt`. Home: `dueTopics` (first 3 and the total). Menu: the due count.
4. **Writes:** `createTopic`, `updateTopic(id, input, loadedUpdatedAt)`, `recordRevision(id, input, loadedUpdatedAt?)` → `{ topic, stale, weakArea? }` (with the optional weak area in the same transaction), `reviseAgain(id, loadedUpdatedAt?)`, `deleteTopic`, `addWeakArea`, `resolveWeakArea`, `reopenWeakArea`, `setCurrentFocus`. Error codes: `invalid` with `field`, `duplicate` (with the saved name and id, for "Open it"), `limit` (with which limit), `learned`, `conflict`, `not-found`, `signed-out`, `failed`. `updateTopic` checks `item_id` only when it changed.
5. **Export keys:** `createExportKey({ canWriteLog })`; the key list returns `canWriteLog`.
6. **Every action:** session and active-user checks, own rows only, read-only refusals, `touchActivity`, revalidation of `/log`, `/log/[id]`, `/` and the layout (menu count). Log lines carry names and codes only.

### 13.18 Questions for the lead

1. **Due topics only in "Due for revision"** (13.1). The scope's Topics list is "every topic that isn't learned", which repeats every due topic. Recommended: Topics = not due yet. Alternative: keep the scope's list and drop the due line from Topics rows that are due.
2. **No toast** (13.1): the app has none, so the "toast" is the card's status line. If the lead wants a real toast, it's a new shared component (stacking, timing, focus, reduced motion) and should be specified on its own.
3. **The "Can add to my learning log" checkbox only while the section is on** (13.2). It keeps Settings quiet for people who don't use the log. The cost: a key made while the log is off can never write, and the person has to make a new key after turning the log on. The hint says keys can't be changed later, but not this. Alternative: always show it.
4. **Log in the menu but never in the bottom bar** (13.2). The scope says "after Insights"; as the first switchable section in order it would take the owner's Scaler cell. Recommended: like Insights, never a bar cell, the second row of the More sheet.
5. **Settings row after Jobs**, not in menu order (13.1).
6. **Next revision can be moved only to today or later** (13.9). The scope says "editable ('Move to …')" without a range. A past date would make the topic overdue at once, which nobody means.
7. **First learned after the earliest revision** is refused on the topic page (13.10). The scope only checks revisions against first learned at record time; without this, editing first learned later could leave revisions before it.
8. **No way to delete or edit one revision, or edit and delete a weak area.** At 50 revisions the only way on is to delete the topic. Not in the scope (and the endpoint mustn't do it); listed under Later. Confirm that's fine for M10a.
9. **Revise again and Resolve are one tap, no Dialog** (13.8, 13.9): both lose nothing and are undone easily (Record revision; Reopen).
10. **The weak area from Missed saves with the revision, all or nothing** (13.6). If the 50 limit is hit, the revision isn't saved either and the checkbox explains. Alternative: save the revision and report the weak area separately.
11. **Linked item check only when it changes** (13.9, 13.17 item 4), so a topic whose item was later hidden or unpublished can still be edited without being forced to drop the link.
12. **Filter values in the address** (`?status=due|weak|learned|claude`) reuse the section pages' `status` name so Home's link (`/log?status=due`) works like the Starred links.
13. **Menu count of due topics** (13.2): a small daily reminder in the sidebar and the More sheet row. The alternative is no count, like Insights.

**Answered by the lead (2026-12-09):** every recommendation above is accepted, except question 3. There, the "Can add to my learning log" checkbox is **always shown**, so a key made while the log is off can still write once the log is turned on. The endpoint still refuses writes while the section is off ("The learning log is turned off in Settings."). Where 13.2 says the checkbox shows only while the section is on, this answer wins. Question 8 is accepted for M10a: editing or deleting one revision or weak area is listed under Later.

## 14. Welcome tour (M11, v0.17)

Scope and rules: `M11-DESIGN.md` v0.2, approved by the owner on 2026-12-09 with every proposed default ("Decided by the owner": build it; a stepped dialog with "Show me" links, not spotlights; existing users get a one-time banner on Home, not an interruption; six steps at most; no Getting started checklist). This section decides how it looks, reads and behaves. Written on 2026-12-09 from the scope and the code; no screens yet. **No new colour tokens and no new icons**: every pair is already in section 2.2 (14.10), and every step icon is already in `components/icons.tsx` or `Brand.tsx` (14.3).

**Words.** The feature is the **"welcome tour"** in Settings and the **"tour"** everywhere else ("Take the tour", "Skip tour"). One screen of it is a **"step"**. Nowhere says "onboarding", "walkthrough", "coach marks" or "wizard".

**What it never does** (the scope, restated as rules for the build): it never changes anything the person saved; it never opens anywhere but Home by itself; it never opens again by itself once it has been closed in any way; it never records which steps were read or for how long, only that the tour was seen.

### 14.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Which steps show | **All six, for everyone.** What changes per person is inside step 4 (sections on and off) and step 6 (learning log on; owner or has an export key) | None of the six steps is about one switchable section: step 4 covers every section, and Insights (step 5) can't be switched off. A six-step tour that loses a step for some people would also make "Step 4 of 5" and "Step 4 of 6" mean different things in a bug report. The step list stays a computed list, so a later step about one section can be left out with no layout change (question 1) |
| Close button and "Skip tour" | **One control: "Skip tour"**, a ghost `sm` button at the top right of steps 1 to 5. No "×". Escape does the same. Step 6 has no Skip (Done is there) | The scope has both a close button and a quiet "Skip tour" that do exactly the same thing. Two controls for one action is one Tab stop too many, and an icon-only "×" would be the app's second icon-only control (section 7 allows only the star). Words at the top right look and work like a close button (question 2) |
| Phone or desktop shape | **Bottom sheet below `md` (768 px); centred card from `md`** | The same breakpoint as the Dialog's stacked buttons and the typed-confirm position (section 4). Phone landscape (844×390) is 844 px wide, so it gets the card, which suits a short, wide screen better than a full-width sheet |
| Vertical position of the card | **Fixed top edge, not vertical centring**: `margin-top: clamp(16px, 15dvh, 120px)` | Steps have different lengths. A vertically centred card moves its title and buttons on every Next, so a mouse user's pointer falls off "Next". With a fixed top edge and a minimum height, the title never moves and "Next" stays put on all but the longest steps (14.4) |
| Back and Next on a phone | **One row, two equal columns**, "Next" always in the right one | Stacked full-width buttons (the Dialog rule below `md`) would add 52 px to every step, and "Next" would move when "Back" appears on step 2. Two short words fit in 136 px at 320 px |
| Focus on step change | **The new step's heading**, as the scope says | A screen reader then reads the new step at once. A keyboard user reaches Next again with two or three Tabs; the tour is six steps, so that's acceptable |
| "Show me" in step 4 | **Only when at least one section is off.** The owner, with everything on, sees none | Its job is turning sections on; with nothing off it would open a card with nothing to do |
| The one-time "New" banner and the first-visit banner | **Never both.** While the first-visit banner shows, the "New" banner waits; the first-visit banner carries "Take the tour" itself | Same offer twice in one banner area. An existing account with nothing ticked is rare (the owner has progress), so the wait is short (question 3) |
| Banner dismiss control | **An inline text button "No thanks"**, not a "×" | Visible words, as every other banner action; pairs with "Take the tour". The app's banners have no close buttons; this is the one exception, because its cause (a new feature) never goes away by itself (14.6) |
| Focus after closing on Home | **The Home `h1`**, except after a replay from the first-visit banner: **its "Take the tour" button** | The scope: Home's heading. But when the person opened it from a control that's still on the page, the Dialog rule (back to the opener) is what keyboard users expect (question 4) |
| Settings "Help" card place | **After Claude export keys, before Delete account** | Help is used rarely, like the cards around it, and Delete account stays last (it's the only destructive card) |

### 14.2 When it opens, and who gets what

**Opens by itself** (once, on Home only), when all of these are true:
- the page is Home (`/`) and it is the page on screen (Cache Components keep Home mounted while hidden: check `usePathname() === "/"`, and never call `showModal()` from a hidden page);
- the person is active (not waitlisted or suspended; those never reach Home) and the page isn't read-only;
- `tourSeenAt` is null;
- it hasn't already been closed during this visit (a flag in `sessionStorage`, set on close, so a failed "seen" save can't reopen it on the next client navigation back to Home).

It opens **after Home's data is in** (the tour needs the person's sections and key state; render it inside Home's Suspense boundary with the rest of `HomeContent`), and **after** `RouteFocus` has moved focus to the `h1` on a client navigation, so the tour's own focus move wins. The skeleton may show for a moment behind the scrim; that's fine.

It doesn't open on `/login`, `/waitlist`, `/privacy`, admin pages, or any section page reached by a deep link. Someone whose first page is `/roadmap` gets the tour when they first open Home.

**Steps per person** (six for everyone; 14.1):

| Person | Step 4 | Step 6 |
|---|---|---|
| New user, default sections (Roadmap, Reading, Certifications, Courses; the rest off) | Lists the four; off sentence "Scaler, Projects, Career, Jobs and the learning log are off. You can turn them on in Settings."; "Show me in Settings" | Base text |
| Some sections off | Lists the visible ones; off sentence names only the off ones; "Show me in Settings" | Base text |
| Every section on (the owner) | Lists all of them; no off sentence; no "Show me" | — |
| Learning log on | (Log isn't in step 4's list; it has its own sentence in step 6) | Adds the log sentence |
| The owner, or anyone with at least one unrevoked export key | — | The Settings sentence names Claude export keys |

**Existing users** (signed up before the release; marked seen by migration 0012) never get the tour by itself. They get the one-time banner (14.6) instead.

**Replay** (Settings "Help", the first-visit banner, the "New" banner) opens the same six steps with the same per-person text, from step 1, at any time, also while offline (nothing on the steps needs the network).

### 14.3 The steps (final copy)

Each step: an icon, a heading (`h2`), one paragraph of two or three sentences, and sometimes a "Show me" link. Step text is plain text, no bold, no lists. Sentences joined into one `<p>`.

| # | Icon (decorative) | Heading | Body | Show me |
|---|---|---|---|---|
| 1 | `LogoMark` (the brand mark, `Brand.tsx`) | **Welcome to FDE Journey** | "This is your study plan for becoming an AI engineer and forward deployed engineer, and the place to track it. What you write here is private: admins see only counts and dates. The tour takes about a minute." | — |
| 2 | `HouseIcon` | **Home shows where you are** | "The current phase and its next tasks, your progress and anything you've starred, all on one page. Start here each time you sit down to study." | — |
| 3 | `CheckIcon` | **Tick, note, star** | "Tick an item when you finish it. Any item can hold a note and a link, such as your write-up or your code. Star what matters most, and mark what you're working on as In progress." | — |
| 4 | `MapIcon` | **Your sections** | "Each section in your menu is a list to work through: {visible sections}. On a phone, the first few are in the bar at the bottom and the rest are under More." + when any are off: "{Off sections} {is/are} off. You can turn {it/them} on in Settings." | "Show me in Settings" → `/settings#sections`, only when any are off |
| 5 | `ChartColumnIcon` | **See your progress** | "Insights shows your week, your streak and how far each phase has got, and you can set a weekly goal from there. On a phone, it's the first row under More." | "Show me Insights" → `/insights` |
| 6 | `SettingsIcon` | **Notifications and Settings** | "Notifications tell you when new reading or learning resources are added. In Settings you choose your sections, weekly goal and time zone, and can download or delete your data." With an export key or as the owner, the second sentence reads: "In Settings you choose your sections, weekly goal and time zone, manage your Claude export keys, and can download or delete your data." With the learning log on, a third sentence: "Log, in your menu, shows which topics to revise each day." | — |

Why these icons: steps 2, 4, 5 and 6 use the icon of the menu item they talk about, so the person sees the same picture in the menu (`HouseIcon` Home, `MapIcon` Roadmap, the first section, `ChartColumnIcon` Insights, `SettingsIcon` Settings). Step 1 uses the app's mark, as the sidebar lockup does. Step 3 has no menu item; `CheckIcon` is the tick the person will press.

**Step 4 lists, built from the person's choices:**
- **Visible sections:** the nav labels of the visible sections in menu order, **except Log** (it has its own sentence in step 6, and in the menu it sits above Roadmap, which reads oddly in a list that starts the plan): "Roadmap", "Reading", "Scaler course", "Certifications", "Courses", "Projects", "Career", "Jobs". Joined with commas and "and": "Roadmap, Reading, Certifications and Courses."
- **Off sections:** the first-visit sentence's short labels (`SHORT_LABELS` in `lib/nav.ts`: "Reading", "Scaler", "Certifications", "Projects", "Career", "Jobs", "the learning log"), joined with commas and **"and"** (the first-visit sentence uses "or"; this one states a fact, so "and"). Capitalise the first letter when the list starts the sentence: "The learning log is off. You can turn it on in Settings." Plural: "Projects, Career, Jobs and the learning log are off. You can turn them on in Settings."
- A locked Scaler course (no access code yet) counts as off, as in the first-visit sentence; Settings explains the code.

**Examples** (made-up choices):
- Defaults: "Each section in your menu is a list to work through: Roadmap, Reading, Certifications and Courses. On a phone, the first few are in the bar at the bottom and the rest are under More. Scaler, Projects, Career, Jobs and the learning log are off. You can turn them on in Settings."
- Everything on: "Each section in your menu is a list to work through: Roadmap, Reading, Scaler course, Certifications, Courses, Projects, Career and Jobs. On a phone, the first few are in the bar at the bottom and the rest are under More."

Step 4 is the one step that can reach four sentences (with sections off). That's accepted: the fourth is the short, practical one, and it's what the "Show me" link acts on.

### 14.4 The dialog

A new **stepped variant** of the shared Dialog (section 4): the same native `<dialog>` opened with `showModal()` (page behind inert, Tab kept inside, Escape handled through `onCancel`), the same `surface` box, 1 px `line` border, `shadow-overlay` and `--scrim` backdrop (0.3 light, 0.6 dark). Mount it only while it's open, as `ConfirmDialog`. It is not a `ConfirmDialog` (no confirm, no pending state): a separate `TourDialog` component that shares the box and backdrop classes.

**Structure, top to bottom** (a flex column; header and footer fixed, the middle scrolls when it must):
1. **Header** (`flex items-center justify-between gap-3 min-h-11`):
   - the counter **"Step 2 of 6"** (`label`: mono, 12 px, uppercase by CSS, `muted`), `aria-hidden="true"` (the heading carries it for screen readers, below);
   - six **dots** after the counter, 6 px circles 6 px apart (`accent` up to and including the current step, `line-strong` after), `aria-hidden="true"`, decoration only;
   - at the right, **"Skip tour"** (`buttonStyles.ghostSm`: 36 px visible in a 44 px hit area, `muted`, hover `ink` on `hover`). Not on step 6.
2. **Body** (`grid content-start gap-3`, `overflow-y-auto`, `min-height: 0`, 16 px under the header):
   - the **icon**: a 40 px `accent-soft` square, `md` radius, holding the 24 px icon in `accent`, `aria-hidden="true"`;
   - the **heading**: `h2`, `type-title` (Display 600, 18 px), `tabindex="-1"`, `w-fit`, `[overflow-wrap:anywhere]`. It starts with a visually hidden "Step 2 of 6: " so its text reads "Step 2 of 6: Home shows where you are";
   - the **paragraph**: `type-body`, `ink`, `max-w-[34em]`;
   - the **"Show me" link** when the step has one: `type-body-strong text-accent underline underline-offset-2`, `inline-flex min-h-11 items-center w-fit`, then " →" (`aria-hidden`). Accessible name: the visible words plus a visually hidden ", ends the tour" ("Show me Insights, ends the tour").
3. **Footer** (20 px above it, `mt-auto` so it sits at the bottom of the box):
   - **"Back"** (`buttonStyles.secondary`), not rendered on step 1;
   - **"Next"** (`buttonStyles.primary`); on step 6 it reads **"Done"**.
   - From `md`: one row, right-aligned, gap 8 px, "Next" always the right-most (so it doesn't move when "Back" appears). Below `md`: `grid grid-cols-2 gap-2`, each button full width of its column; "Next" or "Done" always in column 2, "Back" in column 1 (an empty cell on step 1).

**Desktop and tablet (`md` and up): the card.**
- Width `min(32rem, 100% - 32px)` (512 px), centred horizontally in the viewport (over the sidebar too, as every Dialog).
- Top edge fixed: `margin-top: clamp(16px, 15dvh, 120px)`, `margin-bottom: auto` (14.1).
- `min-height: min(22rem, calc(100dvh - clamp(16px, 15dvh, 120px) - 16px))`, `max-height: calc(100dvh - clamp(16px, 15dvh, 120px) - 16px)`. Padding 24 px, `lg` radius.
- 22rem (352 px) holds every step at 512 px except, possibly, step 4 with everything off and the owner's step 6; those grow the card downwards, so the title still doesn't move.

```
1280 px (card 512 px; top edge at 120 px)
+------------------------------------------------------+
| STEP 2 OF 6  ● ● ○ ○ ○ ○                  [Skip tour] |
|                                                      |
| +----+                                               |
| | ⌂  |                     40 px accent-soft square  |
| +----+                                               |
| Home shows where you are                       (h2)  |
| The current phase and its next tasks, your progress  |
| and anything you've starred, all on one page. Start  |
| here each time you sit down to study.                |
|                                                      |
|                                                      |
|                                      [Back] [ Next ] |
+------------------------------------------------------+

Step 5, with "Show me"
| See your progress                              (h2)  |
| Insights shows your week, your streak and how far    |
| each phase has got, and you can set a weekly goal    |
| from there. On a phone, it's the first row under     |
| More.                                                |
| Show me Insights →                                   |
|                                      [Back] [ Next ] |
```

**Phone (below `md`): the bottom sheet.**
- Full width (`width: 100%`, `max-width: none`), anchored to the bottom (`margin: auto 0 0`), `lg` radius on the top corners only, a 1 px `line` top border and no side or bottom border. It sits in the top layer, over the bottom bar (which is inert while it's open).
- Padding: 20 px top, `max(20px, env(safe-area-inset-left))` and `-right` at the sides, `max(20px, env(safe-area-inset-bottom))` at the bottom, so the buttons clear the home indicator.
- Height follows the step. Because the sheet is anchored at the bottom and the footer is its last part, **"Next" stays in the same place on every step**; only the top edge moves.
- `max-height: calc(100dvh - max(16px, env(safe-area-inset-top)))`; past it, the body scrolls (`overscroll-behavior: contain`) and the header and footer stay. Override the browser's default `<dialog>` `max-height`/`max-width`.

```
390 px (sheet 390 px wide, inner 350 px)
+--------------------------------------+
|        (Home, dimmed by the scrim)   |
|                                      |
+--------------------------------------+   lg top corners, line top border
| STEP 4 OF 6 ● ● ● ● ○ ○  [Skip tour] |
|                                      |
| +----+                               |
| | ▢  |   MapIcon                     |
| +----+                               |
| Your sections                  (h2)  |
| Each section in your menu is a list  |
| to work through: Roadmap, Reading,   |
| Certifications and Courses. On a     |
| phone, the first few are in the bar  |
| at the bottom and the rest are under |
| More. Scaler, Projects, Career, Jobs |
| and the learning log are off. You    |
| can turn them on in Settings.        |
| Show me in Settings →                |
|                                      |
| [     Back      ] [      Next      ] |
+--------------------------------------+   + safe-area inset below
```

**Motion.** Opening: the box and the backdrop fade in over 150 ms ease-out (`opacity`), **`motion-safe` only**; under reduced motion it appears at once. No slide-up on the phone sheet (the scope allows a fade only). Changing steps: no animation, the content is replaced at once. Closing: no animation.

**Behaviour of each control**

| Control or key | What happens | Focus afterwards |
|---|---|---|
| Open (by itself, or a replay) | The dialog opens on step 1 | Step 1's heading |
| **Next** | The next step's content replaces this one | The new heading |
| **Back** | The previous step | The new heading |
| **Done** (step 6) | Closes; marks the tour seen (14.7) | Home: the `h1`. Settings: "Take the welcome tour again". From the first-visit banner: its "Take the tour" button |
| **Skip tour** | Same as Done | As Done |
| **Escape** | Same as Done (handled in `onCancel` with `preventDefault`, then the same close path, so the "seen" save runs) | As Done |
| **Show me …** (a link) | Closes the dialog, marks the tour seen, then the client navigation runs. The tour doesn't resume | The destination's own rule: Insights' `h1` (`RouteFocus`); the Settings Sections card's `h2` (arrival, below) |
| Click on the backdrop | Nothing, as every Dialog | Unchanged |
| Enter on the heading | Nothing | Unchanged |

No arrow-key or swipe navigation between steps: Back and Next are the only way, so nothing moves by accident.

**Arriving at `/settings#sections`.** The Sections card gets `id="sections"` and the arrival behaviour of the Weekly goal card (10.10.2, "Arriving from Insights", as built in v0.11.1): on mount and on `hashchange`, when the address is `/settings#sections`, scroll the card into view and focus its `h2` (`tabindex="-1"`) with `preventScroll`. No `visibilitychange` listener. The same known limit applies (a full load keeps the hash).

**Tab order inside the dialog:** Skip tour, the heading (only programmatically; `tabindex="-1"` keeps it out of the Tab sequence), Show me (when there), Back (from step 2), Next or Done. Tab wraps inside the dialog (native modal; check Safari and Firefox as for every Dialog).

### 14.5 Home: the first-visit banner gains "Take the tour"

The first-visit banner (section 6, section 8) ends with one more sentence: **"Not sure where to start? Take the tour."** "Take the tour" is an **inline text button** (it acts on the page: section 4, Banner): underlined, weight 600, `ink` (the banner's colour), `inline-flex min-h-11 items-center`, followed by the full stop outside the button.

Full text, with sections off: "Nothing ticked yet. Tick items as you finish them and your progress will show here. Want Scaler, Projects or Career too? Turn them on in Settings. Not sure where to start? Take the tour." With every section on: "Nothing ticked yet. Tick items as you finish them and your progress will show here. Not sure where to start? Take the tour."

- Pressing it opens the tour on step 1 (a replay: it doesn't change `tourSeenAt` if it's set; it sets it if it's null). Closing returns focus to the button (14.1), which is still there: the banner goes only once something is saved.
- The banner keeps its rules: Home only, never with the read-only banner, gone once anything is saved. Its "Settings" link is unchanged.
- At 390 px the banner grows by about one line (to six or seven lines with the off sentence). Accepted: it's shown only until the first tick.

### 14.6 Home: the one-time "New" banner for existing users

```
390 px                                        1280 px
+------------------------------------+        +-----------------------------------------------------------+
| New: a short tour of the app.      |        | New: a short tour of the app.  Take the tour   No thanks  |
| Take the tour   No thanks          |        +-----------------------------------------------------------+
+------------------------------------+
```

- **Variant:** info (`ink` on `sunk`, `role="status"`), in Home's banner area, under the PageHeader, as every banner. A new **dismissible** form of the info banner: message, then an actions group (`inline-flex flex-wrap gap-x-4`, 8 px after the message); at 390 px the actions wrap under the message.
- **Text:** "New: a short tour of the app." Actions: **"Take the tour"** (inline text button, underlined, weight 600) and **"No thanks"** (inline text button, underlined, weight 400). Both `inline-flex min-h-11 items-center` (44 px rule). Accessible names are the visible words; the banner text before them gives the context.
- **When:** Home only; `tourSeenAt` is set; `tourBannerDismissedAt` is null; not read-only; and the first-visit banner isn't showing (14.1). New users never see it: closing their first tour sets both dates (14.7).
- **Order:** it's an info banner, so it follows the rule "at most two, highest first: error, warning, info". It comes after the first-visit banner in the list (they never show together anyway). On a visit with an error and a warning (save failed and offline), it isn't shown and waits for a later visit; nothing is lost.
- **"Take the tour":** the banner is removed (sets `tourBannerDismissedAt`, optimistic), the tour opens on step 1. Closing the tour focuses Home's `h1` (the button is gone).
- **"No thanks":** the banner is removed at once (optimistic) and the dismiss saves. Focus moves to Home's `h1` first (a control that removes itself moves focus, section 4). A visually hidden polite announcement: **"Dismissed. You can take the tour any time from Settings, under Help."**
- **Save failed or offline:** both buttons stay enabled (nothing the person saved is at stake). The banner stays hidden for this visit; if the save didn't reach the server it shows again on a later visit. No error banner or line: a failure here costs nothing.
- It shows only once per person in effect: after either action it never comes back.

### 14.7 Settings: the "Help" card

**Place:** after **Claude export keys**, before **Delete account**. New card order: Sections, Unlock Scaler course (until unlocked), Weekly goal, Time zone, Notifications on this device, Your data, Claude export keys, **Help**, Delete account.

```
390 px                                  1280 px (640 px column)
+----------------------------------+    +------------------------------------------------------+
| Help                        (h2) |    | Help                                           (h2)  |
|                                  |    |                                                      |
| A one-minute tour of what's      |    | A one-minute tour of what's where in the app.        |
| where in the app.                |    | [Take the welcome tour again]                        |
| [Take the welcome tour again]    |    +------------------------------------------------------+
+----------------------------------+
```

- `Card`, `h2` **"Help"** (`type-title`), 12 px gap, then the text (`small`, `muted`, `max-w-[34em]`): **"A one-minute tour of what's where in the app."**, then a **secondary** Button **"Take the welcome tour again"** (`w-fit`, 44 px, no icon), 12 px under the text. At 320 px the button fits on one line (about 235 px with its padding, in a 256 px card).
- Pressing it opens the tour on step 1. Closing it (Done, Skip tour, Escape) returns focus to this button. "Show me in Settings" lands on the Sections card on the same page (the hash changes; the arrival rule focuses its `h2`).
- It never changes `tourSeenAt` once it's set (the scope: replaying doesn't change the "seen" mark).
- Offline and read-only: enabled (the tour is static).
- The Settings PageHeader description doesn't change (it lists what can be chosen, not help).
- **Download my data:** the file gains `tourSeenAt` and `tourBannerDismissedAt` (ISO times or `null`) next to the other settings (question 5). They aren't shown on any screen. The **Claude export** leaves both out (not learning data). The Your data card text doesn't change ("everything you've saved" already covers settings).
- **Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit): "What's stored", the "What you add" bullet ends: "… and the papers, books and learning resources you suggest. The app also notes when you first saw the welcome tour, and nothing else about it." (question 6).

### 14.8 States

| State | What shows |
|---|---|
| New user, first visit to Home | Home with zeros, the first-visit banner (with "Take the tour") under the header, and the tour open over it on step 1 |
| New user, after closing the tour | Home as above; the tour never opens again by itself |
| New user, first page a deep link | That page with no tour; the tour opens on their first Home visit |
| Existing user, after release | Home with the "New" banner (or, with nothing ticked, the first-visit banner with "Take the tour") |
| Read-only page | No tour, no "New" banner, no "Take the tour" (the first-visit banner isn't shown then either) |
| Loading | Home's skeleton; the tour opens once Home's data is in |
| Offline | The tour opens and works (static text); "Show me" navigates as any link does offline. The "seen" save fails quietly; `sessionStorage` stops it reopening this visit |
| "Seen" save failed (online) | No message. The tour may open again on a later visit; better than an error about a tour |
| Signed out while using | The tour still closes normally; the "seen" save is refused quietly. The signed-out banner comes from the next real save, not from this one |
| Another Dialog | Can't happen on Home (no Dialog opens there). On Settings, the Help button is a normal button; it can't be pressed while another Dialog is open (the page is inert) |

### 14.9 Responsive (320, 390, 768, 1280+; light and dark)

| Width | Tour | "New" banner | Help card |
|---|---|---|---|
| 320 | Sheet, inner 280 px; the heading wraps to two lines on step 1 ("Welcome to FDE Journey"); buttons 136 px each; step 4 for a new user is about 12 lines, so the sheet is about 520 px tall on a 568 px screen and fits; on shorter screens the body scrolls | Actions wrap under the message | Button on one line, about 235 px |
| 390 | Sheet as drawn in 14.4, inner 350 px | As drawn in 14.6 | As drawn in 14.7 |
| 768 | Card 512 px, top edge at 120 px (15dvh of 1024 is 154, capped at 120); buttons in one row, right-aligned | One line | 640 px column |
| 1280 to 1920 | Card 512 px, centred in the viewport (also over the sidebar), top edge at 120 px | One line | 640 px column beside the sidebar |
| Phone landscape (844×390) | The card (844 ≥ 768): top edge at 58 px (15dvh), `max-height` 316 px; header (44) and footer (44) stay, the body scrolls in about 150 px. The bottom bar is compact and inert behind the scrim | One line | As 768 |

- **No sideways scrolling, 320 to 1920:** the box is `min(32rem, 100% - 32px)` or 100% wide; the heading and paragraph use `[overflow-wrap:anywhere]`; the footer grid uses `minmax(0, 1fr)` columns.
- **Light and dark:** existing tokens only. The sheet and card are `surface` over the scrim (0.3 light, 0.6 dark); the icon square is `accent-soft`; the dots are `accent` and `line-strong`.
- **200% text zoom** on a 1280 px laptop: the card's width is in rem, so it grows with the text (to 1024 px, capped at the viewport minus 32 px); the body scrolls inside it and the buttons stay visible; no sideways scroll.

### 14.10 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `surface` | Step heading and paragraph, "Help" card heading | 16.76 | 14.29 |
| Text | `muted` | `surface` | "Step 2 of 6", "Skip tour", Help card text | 5.71 | 6.52 |
| Text | `ink` | `hover` | "Skip tour" on hover | 14.94 | 12.33 |
| Text | `accent` | `surface` | "Show me …" links | 5.25 | 8.82 |
| Text | `accent-ink` | `accent` | "Next", "Done" | 5.25 | 8.69 |
| Text | `accent-ink` | `accent-hover` | "Next", "Done" on hover | 6.52 | 10.08 |
| Text | `ink` | `surface` | "Back", "Take the welcome tour again" (secondary) | 16.76 | 14.29 |
| Text | `ink` | `sunk` | Both banners, "Take the tour", "No thanks" | 14.42 | 13.11 |
| UI | `accent` | `accent-soft` | Step icon | 4.61 | 6.42 |
| UI | `accent` / `line-strong` | `surface` | Dots (decorative; above 3:1 anyway) | 5.25 / 3.93 | 8.82 / 3.68 |
| UI | `line-strong` | `surface` | Secondary button border | 3.93 | 3.68 |
| UI | `accent` | `surface` | Focus ring in the dialog | 5.25 | 8.82 |
| UI | `accent` | `sunk` | Focus ring on the banner buttons | 4.52 | 8.09 |

Lowest text pair: 5.25 (`accent` on `surface`). All UI pairs 3.68:1 or more.

### 14.11 Accessibility (the checklist, applied)

- **Text contrast:** every pair in 14.10 is 5.25:1 or more.
- **Focus:** visible ring on Skip tour, Show me, Back, Next, Done, the banner buttons and the Help button. The heading takes focus without a ring after a mouse click and with the ring after keyboard use (`:focus-visible`, as the page `h1`; `w-fit` so it hugs the text). On open and on every step change, focus goes to the step's heading. On close: Home `h1`, the first-visit banner's "Take the tour", or Settings' Help button (14.4). After "Show me", the destination's rule. Focus never falls to the page body, including after "No thanks".
- **Keyboard:** Tab, Shift+Tab, Enter and Space on the native buttons and link; Escape skips. Nothing needs a pointer; nothing responds to swipes.
- **Screen readers:** native modal `<dialog>`, so the page behind is out of the accessibility tree. `aria-labelledby` the step's `h2`, `aria-describedby` its paragraph; both ids stay the same across steps and their text changes. The heading's visually hidden "Step 2 of 6: " makes the position part of what's read on focus; the visible counter and the dots are `aria-hidden` so it's not read twice. The icon is `aria-hidden`. "Show me" links say they end the tour. No live region inside the tour: the focus move announces each step.
- **Names (WCAG 2.5.3, visible text first):** "Skip tour", "Back", "Next", "Done", "Show me in Settings, ends the tour", "Show me Insights, ends the tour", "Take the tour", "No thanks", "Take the welcome tour again".
- **Targets:** every control at least 44 px tall (Skip tour in a 44 px hit area; Show me and the banner buttons `min-h-11`); Back and Next at least 136 px wide on a phone.
- **Reduced motion:** the opening fade is `motion-safe` only; steps never animate.
- **Not colour alone:** the step position is in words ("Step 2 of 6"); the dots only repeat it.
- **Structure:** the dialog has one `h2` at a time. The Help card is a `section` with `h2` "Help". The banners are `role="status"`.
- **Zoom and reflow:** 320 px and 200% text zoom without sideways scrolling; the body scrolls inside the box while the buttons stay visible.

### 14.12 Copy

| Where | Copy |
|---|---|
| Counter | "Step 1 of 6" … "Step 6 of 6" (visually hidden prefix on the heading: "Step 2 of 6: ") |
| Buttons | "Skip tour", "Back", "Next", "Done" |
| Step 1 | "Welcome to FDE Journey" / "This is your study plan for becoming an AI engineer and forward deployed engineer, and the place to track it. What you write here is private: admins see only counts and dates. The tour takes about a minute." |
| Step 2 | "Home shows where you are" / "The current phase and its next tasks, your progress and anything you've starred, all on one page. Start here each time you sit down to study." |
| Step 3 | "Tick, note, star" / "Tick an item when you finish it. Any item can hold a note and a link, such as your write-up or your code. Star what matters most, and mark what you're working on as In progress." |
| Step 4 | "Your sections" / "Each section in your menu is a list to work through: Roadmap, Reading, Certifications and Courses. On a phone, the first few are in the bar at the bottom and the rest are under More." + "Projects, Career, Jobs and the learning log are off. You can turn them on in Settings." / "The learning log is off. You can turn it on in Settings."; link "Show me in Settings" |
| Step 5 | "See your progress" / "Insights shows your week, your streak and how far each phase has got, and you can set a weekly goal from there. On a phone, it's the first row under More."; link "Show me Insights" |
| Step 6 | "Notifications and Settings" / "Notifications tell you when new reading or learning resources are added. In Settings you choose your sections, weekly goal and time zone, and can download or delete your data." (with a key or as the owner: "… weekly goal and time zone, manage your Claude export keys, and can download or delete your data.") + with the log on: "Log, in your menu, shows which topics to revise each day." |
| Show me, hidden suffix | ", ends the tour" |
| First-visit banner | "… Not sure where to start? Take the tour." ("Take the tour" is the button) |
| "New" banner | "New: a short tour of the app." + "Take the tour", "No thanks"; after No thanks (hidden, polite): "Dismissed. You can take the tour any time from Settings, under Help." |
| Settings | Card "Help" / "A one-minute tour of what's where in the app." / button "Take the welcome tour again" |
| Privacy page | "The app also notes when you first saw the welcome tour, and nothing else about it." |

### 14.13 What the back end provides (as built)

1. **Table** (migration 0012): `user_tour` (`user_id`, `seen_at`, `banner_dismissed_at`; both dates `timestamptz`, null by default), not `user_settings` columns, so the tour never creates a settings row (which would freeze the person's sections). Every account from before the release gets a row marked seen; a new account has no row (not seen).
2. **Read:** `getMyTour()` (`lib/settings.ts`) returns `TourView` (`lib/tour.ts`): `showTour`, `showTourBanner`, `tourSeenAt`, `tourBannerDismissedAt`, `sections`, `logOn`, `canExport`; a failed read gives `showTour` and `showTourBanner` false. Home needs `showTour` (`tourSeenAt === null`, active, not read-only) and `showTourBanner` (`tourSeenAt !== null && tourBannerDismissedAt === null`, not read-only; the page hides it while the first-visit banner shows). The tour content needs the section choices, whether the log is on, and **`canExport`** (the owner, or at least one unrevoked export key); Home and Settings already load the choices.
3. **Writes:**
   - `markTourSeen()` (`app/actions/tour.ts`): sets `seen_at` to now **and** `banner_dismissed_at` to now, **each only if it is null** (idempotent; never changes a set date). Called on every close (Done, Skip tour, Escape, Show me), from any opener.
   - `dismissTourBanner()`: sets `banner_dismissed_at` if null. Called by "No thanks" and by "Take the tour" in the "New" banner.
   - Both: session and active-user checks; refused quietly when read-only; no `touchActivity` (opening a tour isn't study activity, so it doesn't move "Last active" or Insights); revalidate `/`. Return `ok` or `failed`; the client ignores `failed` (14.6, 14.8).
4. **Download my data:** `tourSeenAt`, `tourBannerDismissedAt` under the settings object. **Claude export:** neither.
5. **Upserts:** either write creates the person's `user_tour` row if needed. Neither touches `user_settings`.

### 14.14 Questions for the lead

1. **All six steps for everyone** (14.1). The scope expects steps to drop out with sections, but no step is about a single switchable section, so nothing ever drops. The counter is always "of 6". Confirm, or name a step that should depend on a section.
2. **"Skip tour" is also the close button**, with no "×" (14.1). The scope lists both. One labelled control is simpler and avoids a second icon-only control. Confirm.
3. **The "New" banner waits while the first-visit banner shows** (14.1, 14.6). An existing account with nothing ticked would see "New" only after its first tick. Alternative: show "New" instead of adding "Take the tour" to their first-visit banner.
4. **Focus after closing a replay from the first-visit banner goes back to its "Take the tour" button**, not the `h1` as the scope says for Home (14.1). The scope's `h1` rule still applies to the automatic open and the "New" banner (whose button is gone).
5. **Download my data includes `tourBannerDismissedAt` too**, not only `tourSeenAt` as the scope says, so the file holds everything stored about the person (the Your data card promises "everything you've saved").
6. **Privacy page sentence** (14.7): the scope doesn't mention the privacy page. Two new columns are stored about the person, so the "What's stored" list should say so. Approve the wording, or leave it out as too small to mention.
7. **The card's fixed top edge** rather than vertical centring (14.1, 14.4). The scope says "a centred card"; it is centred horizontally. Confirm the vertical choice.
8. **"Show me" in step 4 only when a section is off** (14.1). The owner never sees it there.
9. **The `#sections` anchor and its arrival behaviour on Settings** (14.4) are new: a small change to the Sections card, reusing the Weekly goal card's pattern.
10. **Step 1 says "admins see only counts and dates"** rather than the draft's "everything you save here is private to you", because admins do see counts and dates (privacy page, "Who can see it"). Confirm the wording.

**Answered by the lead (2026-12-09).** All ten accepted as written:
1. All six steps show for everyone, and the counter is always "of 6".
2. "Skip tour" is the only close control. There is no "×".
3. The "New" banner waits while the first-visit banner shows. That banner already carries "Take the tour", so nobody misses the tour.
4. When a replay opened from the first-visit banner closes, focus goes back to its "Take the tour" button.
5. Download my data includes both `tourSeenAt` and `tourBannerDismissedAt`. Neither appears in the Claude export.
6. The privacy page sentence is approved as worded.
7. The card has a fixed top edge and is centred horizontally only.
8. "Show me in Settings" shows in step 4 only when at least one section is off.
9. Settings gets a `#sections` anchor that reuses the Weekly goal card's arrival pattern.
10. Step 1's wording, "admins see only counts and dates", is approved.

M11-DESIGN.md is updated to match where these differ from it (points 4 and 5).

## 15. Weekly plan (M12, v0.18)

Scope and rules: `M12-DESIGN.md` v0.2, approved by the owner on 2026-12-10 with every proposed default ("Decided by the owner": build M12a; Plan in the menu after Home; In progress then starred items as suggestions in an empty week; the four defaults of its section 10: Monday weeks, 15 entries a week, carry-over asks first, Claude only reads in M12a). This section decides how it looks, reads and behaves. Written on 2026-12-10 from the scope and the code; no screens yet. **No new colour tokens**: every pair is already in section 2.2 or 11.15.10 (15.14). **One new icon**, `CalendarCheckIcon` (15.2).

**Words.** The section is **"Plan"** in the menu and **"Weekly plan"** where a sentence or heading needs the full name (Settings, `h1`, `<title>`, the hidden banner, privacy page). One line in a week is an **"entry"**. An entry is either an **item** (anything the person can tick elsewhere in the app) or a **task** (a short line they type). The rows the app adds by itself (classes, revisions due, job next steps) have no collective name on screen; each has its own label. Moving last week's unfinished entries forward is "move" in the UI ("Move them"); "carry-over" is only the spec's name. Nowhere says "sprint", "backlog", "to-do", "agenda", "schedule" (except the Scaler class schedule) or "calendar". Examples use made-up generic content only ("Chunking strategies", "Reranking", "Rewatch CMU lecture 3", "Example Co").

**Privacy rule for every screen here:** the plan is seen by the person and nobody else. No admin page, count or audit sentence mentions it. Task text and notes never go into a page address or `<title>`; the address holds only the week (`/plan?week=2026-12-14`).

**What it never does** (the scope, restated as rules for the build): it never moves an entry by itself; it never unticks an item (removing an item entry leaves the item's tick alone); it never stores the automatic rows; it never counts planning, editing or moving as activity.

### 15.1 Decisions at a glance

| Question | Decision | Why |
|---|---|---|
| Phone bar | **Plan never takes a bar cell.** It is the **first row of the More sheet**, above Insights (15.2) | The bar is Home and the first three sections. As a bar cell Plan would push Scaler (the owner's after-class ticks) into More. Plan's daily part, today's entries, is on Home's card (15.10), which is one tap from anywhere (question 1) |
| Menu count | **None** | A count of unfinished entries would nag all week, and the Home card already shows "3 of 7 planned done this week" (principle 5; question 2) |
| Days on a phone | **Below `md`: each day is a disclosure; today is open, the others closed.** From `md`: every day open, no disclosure | The scope's "today open, the rest collapsible" on a phone and "a list" on a wide screen. One DOM: below `md` the day heading holds a button; from `md` the button is `display: none` and the plain heading shows, so there is never a stale `aria-expanded` (15.4) |
| Open state | **Not stored.** Each visit: today open in the current week; every day closed in other weeks | Days change every week; a stored list would be wrong by Monday. Each closed day's heading says what's in it, so nothing is hidden without a hint |
| Automatic rows vs entries | **No tick box.** An automatic row has its section's icon in the tick column and a **kicker label** ("Scaler class", "Revision due", "Job next step") above its text, and comes first in its day | Shape (icon, not box) and words (the label) both say "the app put this here", so it is never colour alone. They can't be ticked on the plan, so they must not look tickable |
| "Today" | A **`now` chip "Today"** in the day's heading, an `accent` card border, and `aria-current="date"` on the heading | Words, a shape change and the semantics; the border alone would be colour alone |
| Week label | Kicker **"This week"** (or "Next week", "Last week", "In 3 weeks", "5 weeks ago") above the range **"14 to 20 Dec"** as the page's `h2` | The scope's "14 to 20 Dec". Section 8's en dash ("24 Nov – 1 Dec") is kept for other ranges; "to" reads better aloud in a heading that changes (question 13) |
| Week navigation | **Three links**, "Previous", "This week", "Next", that stay links at every week. At a limit (or on the current week for "This week") a link gets `aria-disabled="true"`, the disabled look and a click does nothing | Real links, so a week can be opened in a new tab. Keeping the same element means focus stays put when it reaches a limit (a disabled `<button>` swapped in would drop focus to the body) |
| Edit and Remove | **One "Edit" button per entry** opening an Edit Dialog with Day, Note (and Task text), "Save changes", and **"Remove from plan"** inside it | One visible control per row keeps rows calm on a phone. Removing is two deliberate taps (Edit, then Remove), so no second confirmation (principle "nothing destroyed by one tap"; question 9) |
| "Plan something" Dialog shape | **Tabs** "Pick an item" and "Write a task" (the app's first ARIA tabs), a shared **"Day"** select above them, **"Done" at the top right**, and a fixed-height box | Day above the tabs lets several picks go to one day. "Done" at the top stays reachable while the phone keyboard covers the bottom. A fixed height stops the box jumping as results change (15.7) |
| Picker rows | **A visible "Add" button per row**; an item that can't be planned shows **its reason as text** in the button's place ("Already planned this week", "Already done on 4 Dec") | A disabled button can't say why (the v0.6 rule). The name "Add: Chunking strategies" starts with the visible word (WCAG 2.5.3) |
| Carry-over "Choose…" | **Hidden when only one entry is unfinished**; the banner then says "Move it" | Choosing one of one is the same as "Move it" |
| Moved and unavailable entries in "N of M" | **Left out of both numbers**; the header adds " · 2 moved" | A moved entry belongs to the new week now; an unavailable item can't be ticked. Counting either would make a past week look worse than it was, or a full week look unfinishable (question 3) |
| Home card when nothing is planned | **The one-line link "Plan your week"**, hidden while the first-visit banner shows | The scope. "First visit" is read as "the first-visit banner is showing" (data-based, like that banner), so it needs no new flag (question 10) |
| "Added by Claude" | **The `neutral` chip "Claude"** with a visually hidden "Added by " (read "Added by Claude"), as the learning log (13.1) | One look for Claude's additions across the app; the scope words are what screen readers hear (question 11) |

### 15.2 The menu, the More sheet and the Settings switch

**Icon.** New `CalendarCheckIcon`: Lucide "calendar-check" (a calendar page with two rings on top and a tick inside). Copy the path from `lucide-static`, check the current version on npm and note it in the comment, as for `NotebookPenIcon`. For reference, the paths are a 18 by 18 rounded rectangle at (3, 4) with 2 px corners, two rings `M8 2v4` and `M16 2v4`, a rule `M3 10h18`, and the tick `m9 16 2 2 4-4`, on the shared 24 px grid with the 1.75 px stroke. Why this one: no existing icon says "a week", and the tick inside says "things to get done", which `CalendarIcon` alone doesn't.

**Menu.** A new switchable section `plan`: `{ href: "/plan", label: "Plan", Icon: CalendarCheckIcon }`, no `countKey`.
- **Sidebar** (3.2, 3.5): **Home, Plan, Insights, Log, Roadmap, …** A 44 px link like the others, current on `/plan` (any `?week=`). No count. The owner's sidebar now has 15 links (about 928 px with the lockup and the foot), so at 1280×900 the nav part scrolls by about 28 px (the 3.5 rule; check on the build).
- **Bottom bar:** Plan **never takes a cell**, like Insights and Log. Owner: Home, Roadmap, Reading, Scaler, More (unchanged). `phoneSplit` adds `/plan` to its never-in-bar set.
- **More sheet:** Plan is the **first row**, above Insights (sidebar order). Owner: Plan, Insights, Log, Certifications, Courses, Projects, Career, Jobs, divider, Notifications, Settings, Admin, account row. **Opening the sheet now focuses Plan** (its first row). More takes the current style on `/plan`. The sheet grows by one 52 px row (about 684 px); the sheet-height rule (3.1) scrolls it on short screens.
- **Hidden-section banner** (`hiddenSectionBanner("plan")`): **"You've hidden the weekly plan from your menu."** with "Turn it back on in Settings". The page works as usual (plan, tick, edit) and nothing is deleted. No nav item is current then.
- **First-visit banner on Home** (section 8): short label **"the weekly plan"** (`SHORT_LABELS.plan`): "Want Scaler, Projects, Career, Jobs, the learning log or the weekly plan too? Turn them on in Settings."

**Settings, Sections card:** a new switch row, **the last one, after Learning log** (add-ons go last, 13.1).
- Label **"Weekly plan"**; description **"What you mean to do each week, next to your classes and what's due."** Off for new users; on for the owner (migration 0013).
- Behaves as every switch row (section 4, Switch). Turning it off hides Plan from the menu and the Home card, and leaves the Claude export without `weeklyPlan`; nothing is deleted.

### 15.3 The page `/plan`

Route `app/(app)/plan`, `<title>` **"Weekly plan · FDE Journey"** (the same for every week). The usual app frame and the 960 px column. The PageHeader renders at once; everything that needs the person's time zone, settings and entries is in one Suspense boundary. The app frame's `MidnightRefresh` moves "today" at the person's midnight; on Monday's midnight a page with no `?week=` moves to the new week, and one with `?week=` stays on its week (now "Last week").

**The address.** `/plan` is the current week. `/plan?week=2026-12-14` opens that week. A date that isn't a Monday is replaced (`router.replace`, no new history entry) by its week's Monday; a date more than 4 weeks ahead by the 4th week ahead; anything that isn't a date by `/plan`. Previous, This week and Next are links (`push`), so Back returns to the week before. They don't move focus (only `pathname` changes move it, `RouteFocus`); the page's live region announces the new week (15.13).

**Order** (the same at every width):
1. **PageHeader:** `h1` **"Weekly plan"**; description **"What you mean to do each week, next to your classes and what's due. Weeks run Monday to Sunday in your time zone. Admins never see this."**
2. **Week bar** (15.3.1): the kicker, the range (`h2`), the three week links, the counts line and the goal line.
3. **Banners** (section 6 order): hidden section, offline, save failed, signed out, the carry-over banner (15.8) and the result banners.
4. **"Plan something"** (primary Button, 20 px `PlusIcon`, `w-fit`) and its limit line, on weeks that can be planned. On a past week, in its place, one line (`small`, `muted`): **"This week has passed. You can still tick its entries, but not plan or edit them."** ("this week" meaning the week shown).
5. **EmptyState** when the week has no planned entries (15.9).
6. **The days**, Monday to Sunday (15.4).
7. **"Any day this week"** (15.4), when it has entries, or always on a week that can be planned (so the drop target of "Any day" is visible).

#### 15.3.1 The week bar

```
390 px                                        1280 px (960 px column)
THIS WEEK                                     THIS WEEK                                 [‹ Previous] [This week] [Next ›]
14 to 20 Dec                       (h2)       14 to 20 Dec                       (h2)
[‹ Previous] [This week] [Next ›]             3 of 8 planned done · 1 moved
3 of 8 planned done · 1 moved                 Weekly goal: 5 of 8 done this week · Insights →
Weekly goal: 5 of 8 done this week
Insights →
```
- **Kicker** (`label`, `muted`): "This week", "Next week", "In 2 weeks" … "In 4 weeks", "Last week", "2 weeks ago" and so on.
- **Range** (`h2`, `type-title`, `ink`, `tabindex="-1"`): **"14 to 20 Dec"**; across months **"28 Dec to 3 Jan"**; with the year when the week isn't in this calendar year, or spans two: "4 to 10 Jan 2027", "28 Dec 2026 to 3 Jan 2027". Dates in the person's time zone.
- **Week links** (`<nav aria-label="Weeks">`, a `flex flex-wrap gap-2` row): secondary `sm` buttons styled as links (`buttonStyles.secondarySm`, `small` 500, 36 px visible in a 44 px hit area): **"‹ Previous"**, **"This week"**, **"Next ›"** (the chevrons `aria-hidden`). Names: "Previous week", "This week", "Next week" (the visible word first, WCAG 2.5.3). Below `md` they sit under the range, left-aligned; from `md` the kicker and range are on the left and the links on the right of the same row (`md:flex md:items-end md:justify-between`).
  - **"This week"** is `aria-disabled="true"` (disabled look, click does nothing) while the current week is shown.
  - **"Next"** is `aria-disabled="true"` on the 4th week ahead, and the line **"You can plan up to 4 weeks ahead."** (`small`, `muted`) shows under the links, tied to Next with `aria-describedby`.
  - **"Previous"** has no limit (question 12).
- **Counts line** (`small`, `muted`, numbers in `num`): **"3 of 8 planned done"**, plus **" · 2 moved"** on a week with moved entries. Hidden when the week has no planned entries. M counts entries shown with a tick (not moved, not unavailable); N those of them done (an item entry is done when the item is; a task when its own tick is).
- **Goal line** (current week only, when the person has a weekly goal; M5b): **"Weekly goal: 5 of 8 done this week"**, **"· goal met"** once reached, then the link **"Insights"** (accent, underlined, " →" `aria-hidden`; name "Insights, weekly goal"). The number is Insights' own (`weekGlance`), so the two always agree. No goal: no line, and no prompt to set one.
- The counts and goal lines follow ticks once the save returns (the page refreshes, as for any tick), not at the tap.

### 15.4 The days, and "Any day this week"

Each day is a card (`<section aria-labelledby>`, `CARD_STYLES`, 12 px between cards).

```
390 px, current week (Wednesday is today)            1280 px, the same week: every day open
+------------------------------------------+         +----------------------------------------------------------------------+
| › Monday 14 Dec                          |         | Monday 14 Dec                                                        |
|   1 of 1 done · Scaler class             |         | 1 of 1 done · Scaler class                                           |
+------------------------------------------+         |----------------------------------------------------------------------|
| › Tuesday 15 Dec                         |         | [cap] SCALER CLASS                                                   |
|   Nothing planned                        |         |       09:00 to 11:30 IST                                             |
+------------------------------------------+         |----------------------------------------------------------------------|
+==========================================+ accent  | [✓]   Embeddings and vector databases                       [ Edit ] |
| ⌄ Wednesday 16 Dec               [TODAY] |         |       Roadmap · Phase 2                                              |
|   1 of 3 done · Scaler class · 1 revision|         +----------------------------------------------------------------------+
|   due                                    |         | Tuesday 15 Dec                                                       |
|------------------------------------------|         | Nothing planned                                                      |
| [cap] SCALER CLASS                       |         +----------------------------------------------------------------------+
|       09:00 to 11:30 IST                 |         +======================================================================+
|------------------------------------------|         | Wednesday 16 Dec  [TODAY]                                            |
| [nb]  REVISION DUE                       |         | 1 of 3 done · Scaler class · 1 revision due                          |
|       Reranking                          |         | … rows as on the left, Edit in column 3 …                            |
|       Overdue by 2 days         (danger) |         +======================================================================+
|------------------------------------------|         | … Thursday to Sunday …                                               |
| [ ]   Chunking strategies                |         +----------------------------------------------------------------------+
|       Roadmap · Phase 2                  |         | Any day this week                                                    |
|       [CLAUDE]                           |         | 0 of 2 done                                                          |
|       Read the overlap part first.       |         | [ ]   Rewatch CMU lecture 3                                 [ Edit ] |
|       [ Edit ]                           |         |       Task                                                           |
|------------------------------------------|         +----------------------------------------------------------------------+
| [✓]   Rewatch CMU lecture 3              |
|       Task                               |
|       [ Edit ]                           |
+==========================================+
| › Thursday 17 Dec  …                     |
+------------------------------------------+
| Any day this week                        |
| 0 of 2 done                              |
| …                                        |
+------------------------------------------+
```

**Day head** (padding 14 px 16 px, at least 56 px tall, the Card head layout):
- `h3` (`type-title`): **"Wednesday 16 Dec"** (weekday in full, then the date as section 8; the year only when it isn't this year). Today's heading carries `aria-current="date"`.
- **Below `md`** the `h3` holds a `<button type="button" aria-expanded aria-controls>` with the caret (`Caret`, `aria-hidden`, 90° when open, `motion-safe` 200 ms) and the day; its `::after` stretches over the whole head (the CollapsibleCard rule: the head draws the ring, the `h3` and button aren't positioned). Today's button text ends with a visually hidden ", today". **From `md`** that button is `md:hidden` and a plain `<span>` with the same words shows (`hidden md:inline`), so wide screens have no disclosure at all.
- **"Today" chip** (`now`: `accent-ink` on `accent`) in the chip group on the right (`self-start`, never splitting; section 4, Card). Today's card border is `accent` instead of `line`.
- **Summary line** (`small`, `muted`, `num` for numbers), at every width, parts joined with " · " in this order: "1 of 3 done" (planned entries, as the counts line), "Scaler class", "1 revision due" / "2 revisions due", "1 job step" / "2 job steps". Nothing at all: **"Nothing planned"**. On today with overdue revisions: "2 revisions due (1 overdue)".
- **Body** (`<ul>`, rows with 1 px `line` top dividers): below `md` it has `max-md:hidden` while closed (a class, not the `hidden` attribute, so from `md` it always shows); from `md` a day with nothing in it has no body, only its head.

**Open state below `md`:** the current week opens **today** only; other weeks open nothing. A click on a head opens or closes it. **Opening by the app:** after the Plan something Dialog adds to a day, after an edit moves an entry to another day, and on arrival at `/plan#entry-{id}`, that entry's day opens (so focus can go to it). Never stored.

**Order inside a day:** automatic rows first (Scaler class; revisions due, most overdue first; job next steps, soonest first), then planned entries in the order they were added (the scope: no reordering).

**"Any day this week"** (on other weeks **"Any day that week"**): a card like a day, never collapsible at any width, after Sunday. Summary "0 of 2 done", or "Nothing planned" (shown only on weeks that can be planned). No automatic rows. Carried-over entries land here (their day is cleared).

**Days and weeks in the past:** a day before today in the current week looks like any other day. No colour change: "past" is clear from the date and the Today chip.

### 15.5 The automatic rows (read-only, nothing stored)

Built like an ItemRow's grid (`[44px] [minmax(0,1fr)] [auto]`, padding 4 px 16 px 4 px 4 px) so their text lines up with the entries' text. **No tick box, no Edit.**

| Kind | Shows when | Column 1 (20 px, `muted`, `aria-hidden`) | Kicker (`label`, `muted`) | Main line | Second line (`small`) |
|---|---|---|---|---|---|
| Scaler class | Scaler is on (and unlocked); on the person's day that holds the class start: Monday, Wednesday and Friday at 09:00 IST | `GraduationCapIcon` | **"Scaler class"** | The time in the person's zone, `body-strong`: **"09:00 to 11:30 IST"** for a person in India; elsewhere **"03:30 to 06:00"**, with **"next day"** after the end when it passes midnight ("23:30 to 02:00 next day") | Only outside India: **"09:00 to 11:30 IST"** (`muted`), so the class's own time is always there |
| Revision due | The Log section is on; a topic's next revision falls on that day; **on today** also every overdue topic | `NotebookPenIcon` | **"Revision due"** | The topic name, a link to **`/log/{id}`** (`body-strong`, `accent`, underlined; question 6) | Today: **"Due today"** (`ink` 500) or **"Overdue by 2 days"** (`danger` 500, the 13.6 wording). Other days: no second line |
| Job next step | The Jobs section is on; an **open** application's next step is due that day | `ClipboardListIcon` | **"Job next step"** | The next step's text ("Send the take-home task"), a link to **`/jobs/{id}`** (`body-strong`, `accent`, underlined) | "Example Co · Backend engineer" (`muted`); on today "Due today" (`ink` 500); on a past day of the current week, still open: **"Overdue by 2 days"** (`danger` 500) (question 5) |

- The kicker is the row's first text, so screen readers hear "Scaler class, 09:00 to 11:30 IST" and "Revision due, Reranking, link, Overdue by 2 days". The icons repeat the menu's, so the picture means the same thing everywhere.
- A class that starts on a different day in the person's zone (19:30 the day before in Los Angeles) is shown on that day. Monday's class can therefore sit on the week's Sunday or on the previous week's Sunday; each day shows whatever starts on it.
- **Past weeks:** classes, and job steps still open whose due date falls on that day (an application keeps its step's date until it's changed, so a missed step shows where it was due). No revisions: a revision only knows its next date, which is now or later. (Changed 2026-12-10 to match the built code, agreed by the lead.) **Future weeks:** classes, revisions due on those days, job steps due on those days.
- Links follow WCAG 2.5.8 (one-line links pass by spacing, section 4). The class row has no link (question 6).

### 15.6 Planned entries

**Row** (`<li>`, the ItemRow grid and padding: `grid-cols-[44px_minmax(0,1fr)]`, from `md` `md:grid-cols-[44px_minmax(0,1fr)_auto]`):
1. **Tick box** (the existing `TickBox` in a `RowShell`): name **"Mark done: {title}"**. Item entries save through `toggleDone` (the item's own tick, soft lock and In progress clearing included, section 4 and 12.4); task entries through the plan's own save. Optimistic; on failure "Couldn't save this tick." with Try again, as every tick.
2. **Text column** (`py-2.5`, `min-w-0`):
   - **Title.** Item: a link to the item's row, `/{page}#item-{id}` (the Starred targets, 12.11), `body-strong`, `accent`, underlined, `[overflow-wrap:anywhere]`. Task: the text, `body-strong`, `ink`, not a link. Done: `muted` with a line-through (the `.item-row` CSS), links keep their underline.
   - **Place line** (`small`, `muted`): item entries the Starred place ("Roadmap · Phase 2", "Reading · Paper", "Scaler course · Module 3", "Certifications · Example Cert (EX-01)", …); task entries **"Task"**.
   - **Chip line** (`mt-1 flex flex-wrap gap-2`): the `neutral` chip **"Claude"** (hidden prefix "Added by ") when a Claude session added it (M12b; nothing writes it in M12a, but the row is built for it).
   - **Note** (when set; `small`, `ink`, `max-w-[34em]`, `[overflow-wrap:anywhere]`, `dir="auto"`), 4 px above it.
   - The tick failure line (`TickError`).
3. **"Edit"** (secondary `sm` Button, name **"Edit: {title}"**): from `md` in column 3, top-aligned; below `md` under the text in column 2, `w-fit`. Not on past weeks, not on moved entries.

No note button, In progress toggle or star on plan rows: the item's own page has them.

**Moved entry** (a past week's entry that was carried forward): no tick box (the 44 px column stays, empty, so text lines up). Title in `muted` (a task) or a `muted` link (an item); place line as usual; then **"Moved to the week of 14 Dec"** (`small`, `muted`) where "the week of 14 Dec" is a link to `/plan?week=2026-12-14` (name "Moved to the week of 14 Dec"). Not counted in N or M (15.3.1).

**Unavailable item entry** (its item was hidden by an admin, or its section is off): no tick box; title `muted`, not a link (the stored title when the item is admin-hidden; "An item that isn't available now (xr12)" with the id `dir="ltr"` when nothing is known); instead of the place line, **"Not shown: section off"** or **"No longer available"** (`small`, `muted`). "Edit" stays, so it can be removed. Greyed with `muted` text, **never opacity**, so it stays readable (4.5:1). Not counted in N or M. If the section is turned back on, the row is a normal entry again.

**Past weeks:** ticks work (item and task entries); no Edit, no Plan something, no carry-over banner.

#### The Edit Dialog

The shared Dialog box in its **form variant** (13.6): `min(440px, 100% - 32px)`, `max-height` with its own scroll, not destructive (backdrop does nothing; Escape cancels unless pending).

```
390 px (box 358 px)
+--------------------------------------+
| Edit entry                     (h2)  |
| Chunking strategies · Roadmap ·      |   sub line, small muted
| Phase 2                              |
|                                      |
| Day                                  |
| [Wednesday 16 Dec               v]   |
| Note (optional)                      |
| Up to 300 characters.                |
| [                                  ] |   textarea, 3 rows
| 27 of 300 characters                 |
|                                      |
| [         Save changes            ]  |
| [            Cancel               ]  |
|--------------------------------------|
| [       Remove from plan          ]  |   danger-secondary
| Removing it from your plan doesn't   |   small muted
| untick the item.                     |
+--------------------------------------+
```
- **Title** "Edit entry"; **sub line** "{title} · {place}" (`<bdi>` round user text). `aria-labelledby` both.
- **Fields** (`<form noValidate class="grid gap-5">`, the shared field look of 11.4):
  1. **"Task"** (task entries only, first): text, `autocomplete="off"`, hint "Up to 120 characters."
  2. **"Day"**: a native select: **"Any day"**, then "Monday 14 Dec" … "Sunday 20 Dec" for the entry's week.
  3. **"Note (optional)"**: textarea (`TEXTAREA_STYLES`, 3 rows, `min-h-[96px]`), hint "Up to 300 characters.", counter "27 of 300 characters" (`num`, `muted`, `danger` when over; described, not live).
  4. The form error line (`role="alert"`, `small`, `danger`) and the stale-tab message (below).
  5. **"Save changes"** (primary, loading "Saving…") and **"Cancel"** (secondary): stacked full width below `md`, one row right-aligned from `md`, as every Dialog.
  6. A 1 px `line` divider, then **"Remove from plan"** (`danger-secondary`, `w-full` below `md`, `w-fit` from `md`, loading "Removing…") and its line (`small`, `muted`): item entries **"Removing it from your plan doesn't untick the item."**; task entries **"Removing a task deletes it and its note."**
- **Focus:** on open, "Task" for a task, else "Day". Cancel and Escape return focus to the row's "Edit".
- **Stale tab** (the `updatedAt` guard): **"This entry was changed in another tab or on another device after you opened it, so your changes weren't saved. Copy anything you need, then load the saved version."** with **"Load the saved version"** (fills the fields with the saved values; the line "Loaded the saved version." replaces the message).

| Outcome | What shows | After | Focus |
|---|---|---|---|
| Saved, same day | Dialog closes; page announcement "Saved." | Row shows the new note or text | The row's "Edit" |
| Saved, new day | Dialog closes; announcement **"Saved. Chunking strategies is now on Friday."** ("… is now on any day.") | The row moves to the end of that day's list; below `md` that day opens | The row's "Edit", in its new place |
| Removed | Dialog closes; announcement **"Removed Chunking strategies from this week."** | The row goes; counts update | The next row's tick box in that day, else the previous row's, else the day's `h3` (`tabindex="-1"`) |
| Field problem | The field's message; error line "Fix the 1 problem above, then save again." | Dialog stays | The first field with a problem |
| `conflict` | The stale-tab message | Dialog stays | "Load the saved version" |
| `not-found` (removed elsewhere) | Dialog closes; announcement **"That entry was already removed in another tab or on another device."** | The row goes on refresh | As Removed |
| `past` (the week ended while it was open) | Error line **"This week has passed, so its entries can't be changed any more. You can still tick them."** | Dialog stays; Save and Remove answer the same | "Cancel" |
| `failed` | Error line **"Couldn't save your changes. Check your connection and try again."** (Remove: **"Couldn't remove the entry. Nothing was changed. Try again."**) | Dialog stays, values kept | The button pressed |
| `signed-out` | Dialog closes; `save.markSignedOut()` | | The row's "Edit" |

### 15.7 The "Plan something" Dialog

Opened by **"Plan something"** (15.3). A form-variant Dialog, larger than the others because it holds a list:
- Box: width `min(560px, 100% - 32px)`, **height** `min(680px, 100dvh - 32px)` (fixed, so the box doesn't change size as results change or tabs switch), padding 24 px (20 px below `md`). Below `md` it sits at the **top** (`margin-top: max(16px, env(safe-area-inset-top))`), as the typed-confirm Dialog, so the keyboard never covers the search field.
- A flex column: header, Day, tabs fixed; the tab panel scrolls (`overflow-y: auto`, `min-height: 0`, `overscroll-behavior: contain`).

```
390 px (box 358 px, inner 318 px)
+--------------------------------------+
| Plan something (h2)          [Done]  |   Done: secondary sm, top right
| For 14 to 20 Dec. 8 of 15 planned.   |   small muted
| Day                                  |
| [Any day                        v]   |
| [ Pick an item ]  [ Write a task ]   |   tablist; selected: accent-soft + 2 px accent bar
|--------------------------------------|
| [⌕ Search items…                  ]  |
| IN PROGRESS                          |   label kicker
| Embeddings and vector      [ Add ]   |
| databases                            |
| Roadmap · Phase 2                    |
| Building with the API     [ Added ]  |   accent, check icon, not a button
| Courses & badges                     |
| STARRED                              |
| Agent design patterns                |
| Reading · Paper                      |
| Already planned this week            |   muted words in place of Add
| …                     (scrolls)      |
+--------------------------------------+
```
- **Header:** `h2` **"Plan something"**; at the top right **"Done"** (secondary `sm`; closes, the same as Escape). Sub line (`small`, `muted`): **"For 14 to 20 Dec. 8 of 15 planned."** The count follows each add. At 15 the sub line is followed by **"This week has 15 entries, the most a week can hold. Remove one to plan something else."** (`small`, `warn`).
- **"Day"**: a native select, full width, options **"Any day"**, "Monday 14 Dec" … "Sunday 20 Dec" (the week the Dialog plans). Default "Any day" on each open. It **stays as chosen** while the Dialog is open, so several picks can go to the same day, and applies to both tabs.
- **Tabs** (WAI-ARIA tabs, automatic activation): a `role="tablist"` (`aria-label="What to plan"`) with two `role="tab"` buttons, **"Pick an item"** and **"Write a task"**, each 44 px tall, half the width (`grid grid-cols-2 gap-2`), `md` radius, `body-strong`. Selected: `aria-selected="true"`, `accent-soft` background, `accent` text and a 2 px `accent` bar along its bottom (a shape, not only colour); not selected: `ink` on `surface`, 1 px `line-strong` border, hover `hover`. Left and Right arrows move between the tabs and select (Home and End too); only the selected tab is in the Tab order (`tabindex="-1"` on the other); Tab goes on into the panel. Each panel is `role="tabpanel"` labelled by its tab. Opens on "Pick an item" every time.

**Pick an item**
- **Search** (`type="search"`, 44 px, 16 px text, magnifier icon), label **"Search items"** (visually hidden), placeholder **"Search items…"**. It matches every word typed, in any order, against the title and the place line (section, phase, module, certification or project name), ignoring case. A visually hidden live region says "12 items found" ("1 item found", "No items found") 400 ms after the last change.
- **With the search empty**: two groups, each with a kicker (`label`, `muted`, an `h3`): **"In progress"** (oldest started first) then **"Starred"** (most recently starred first), each **up to 8**, an item listed once (In progress wins), done items left out. Under them, `small` `muted`: **"Search to find any other item: tasks, learning resources, papers, classes and more."** With nothing in progress or starred, only that line, worded **"Search for any item you can see: roadmap tasks, learning resources, papers and books, classes, courses, certification and project steps, career milestones."**
- **With a search**: one list, In progress items first, then starred, then menu and content order; **up to 50**, then **"Showing 50 of 132. Type more to narrow it down."** No matches: **"No items match “vectr”."** and the inline text button **"Write it as a task"** (switches to "Write a task" with the typed text in the field, and focuses it).
- **Which items:** every item the person can see (`listMarkableItems`): sections they show, published admin items, Scaler only while unlocked. Hidden ones never appear.
- **Result row** (`<li>`, `grid grid-cols-[minmax(0,1fr)_auto] gap-x-3`, padding 8 px 0, 1 px `line` dividers): the title (`body` 500, `ink`, `[overflow-wrap:anywhere]`) and the place line (`small`, `muted`); on the right, one of:
  - **"Add"**: secondary `sm` Button, name **"Add: {title}"**;
  - **"Added"**: after adding it in this Dialog; `CheckIcon` 16 px and "Added" (`small` 600, `accent`); text, not a button;
  - a reason, as text (`small`, `muted`, right-aligned, wraps): **"Already planned this week"**, **"Already done on 4 Dec"** (another year "4 Dec 2025"). The title stays `ink` so it reads normally.
- **Adding:** the row's "Add" shows "Adding…" (loading, full opacity); on success it becomes "Added", the polite region in the Dialog says **"Added: Chunking strategies, Wednesday."** ("Added: Chunking strategies, any day."), the sub line's count goes up, and the page behind refreshes. **Focus** moves to the next row's "Add", else the previous row's, else the search field (the button removed itself).

**Write a task**
- **"Task"** text field (`autocomplete="off"`, `enterkeyhint="done"`), hint **"A short line, such as “Rewatch CMU lecture 3”. Up to 120 characters."**, then **"Add task"** (primary, `w-fit`, loading "Adding…"), then a status line (`small`, `role="status"`, `empty:sr-only`). Enter in the field adds.
- **On success:** the field empties, focus stays in it, the status line says **"Added: Rewatch CMU lecture 3, any day."**
- Problems under the field: empty **"Write the task first."**; over 120 **"Tasks can be up to 120 characters. This has 131."**

**Answers shared by both tabs** (shown in the Dialog's error line under the tabs, `role="alert"`, `small`, `danger` on `danger-soft`, and the row or field keeps its button):

| Answer | Words | Focus |
|---|---|---|
| `limit` | "This week has 15 entries, the most a week can hold. Remove one to plan something else." | Stays on the button pressed |
| `duplicate` (planned in another tab) | "Chunking strategies is already planned this week." The row then shows "Already planned this week" | The next row's "Add" (as success) |
| `done` (ticked elsewhere) | "Chunking strategies was already done on 4 Dec." The row shows the reason | As above |
| `unavailable` | "That item isn't available now." The row leaves the list | As above |
| `too-far` / `past` | "You can plan up to 4 weeks ahead." / "This week has passed, so it can't be planned any more." | "Done" |
| `failed` | "Couldn't add it. Check your connection and try again." | Stays on the button pressed |
| `signed-out` | The Dialog closes; `save.markSignedOut()` | "Plan something" |

- **Closing** ("Done" or Escape, never while an add is on its way): focus returns to "Plan something". The added entries are already on the page; below `md` the days that received entries are open. No banner (each add was announced).
- **Offline or read-only while open:** every "Add" and "Add task" is disabled; a line under the sub line, **"You're offline. Nothing can be added until you're back online."** (`small`, `warn`).

### 15.8 Carry-over: the banner and the Choose Dialog

**When:** the **current week** is shown; **last week** has unfinished entries (not done, not moved, not unavailable; an item done since then is finished); the person hasn't answered for this week (Not now, or a move); the page isn't offline, read-only or signed out. Never on other weeks, never on Home.

**The banner** (info, in the banner area, `role="status"`), message then the actions group (`inline-flex flex-wrap gap-x-4`, wrapping under the message at 390 px), as the "New" banner (14.6):
- **"3 entries from last week aren't done. Move them to this week?"** with **"Move them"**, **"Choose…"** and **"Not now"**.
- One entry: **"1 entry from last week isn't done. Move it to this week?"** with **"Move it"** and **"Not now"** (no Choose…).
- All three are inline text buttons (underlined, `inline-flex min-h-11 items-center`; Move them weight 600, the others 400). Names: "Move them", **"Choose which to move"** (starts with the visible "Choose"), "Not now".

```
390 px                                        1280 px
+------------------------------------+        +------------------------------------------------------------------------+
| 3 entries from last week aren't    |        | 3 entries from last week aren't done. Move them to this week?          |
| done. Move them to this week?      |        | Move them   Choose…   Not now                                         |
| Move them   Choose…   Not now      |        +------------------------------------------------------------------------+
+------------------------------------+
```

- **Move them / Move it** (one tap; nothing is lost, last week keeps a record): moves every one that can move. Each becomes a new entry in this week with **no day** and the **same note**; the old one shows "Moved to the week of 14 Dec". Items done since, or already planned this week, are skipped; the 15 limit stops it at the room left.
- **Not now:** the banner goes for this week (saved on the account, so it doesn't come back on the other device; question 7). Nothing moves. Announcement **"OK. Last week's entries stay in last week."**
- **Answered:** after Move them, Not now, or a move from Choose…, the banner doesn't come back this week, even if unfinished entries are left.
- **Focus:** the banner removes itself, so focus moves first: after a move, to the **"Any day this week"** `h3` (`tabindex="-1"`), where the entries landed; after Not now, to **"Plan something"**.

**Results** (an info banner in the same place, `role="status"`, gone on the next visit; errors as the error banner):

| Outcome | Banner |
|---|---|
| All moved | **"Moved 3 entries to this week."** ("Moved 1 entry to this week.") |
| Some skipped | **"Moved 2 entries to this week. 1 was skipped because it's done or already planned."** ("… 2 were skipped …") |
| Limit reached | **"Moved 2 entries to this week. 1 didn't fit: a week holds at most 15."** |
| Nothing could move | **"Nothing was moved: those entries are done or already planned this week."** |
| `failed` | Error banner **"Couldn't move last week's entries. Nothing was moved. Check your connection, then try again."**; the carry-over banner stays; focus stays on the button pressed |
| `signed-out` | `save.markSignedOut()` |

**The Choose Dialog** (form variant, `min(440px, 100% - 32px)`):

```
390 px (box 358 px)
+--------------------------------------+
| Move entries from last week   (h2)   |
| They go to “Any day this week” with  |
| their notes. Last week keeps a note  |
| of where they went.                  |
|                                      |
| Entries to move           (legend)   |
| [✓] Chunking strategies              |
|     Roadmap · Phase 2                |
| [✓] Rewatch CMU lecture 3            |
|     Task                             |
| [ ] Agent design patterns            |
|     Reading · Paper                  |
| This week has room for 2 more.       |   small warn, only when short of room
|                                      |
| [          Move 2 entries         ]  |
| [             Cancel              ]  |
+--------------------------------------+
```
- **Title** "Move entries from last week"; **body** "They go to “Any day this week” with their notes. Last week keeps a note of where they went."
- A `fieldset` with the legend **"Entries to move"**: one native checkbox per unfinished entry (`TickCheckbox`, a 44 px row, the whole label clickable): the title (`body-strong`) and the place line ("Task" for tasks), then the note's first line (`small`, `muted`, one line, clipped with an ellipsis; the full note is moved). **All ticked at first.** Order: last week's day order, then "Any day".
- An entry that can't move now (planned this week meanwhile) shows unticked and disabled with **"Already planned this week"** (`small`, `muted`) under its title; it isn't counted.
- **Room line** (`small`, `warn`), only when more are ticked than fit: **"This week has room for 2 more."** ("room for 1 more", "has no room left: it holds at most 15.").
- **Buttons:** "Cancel" and **"Move 2 entries"** (primary; the count follows the ticks: "Move 1 entry"; with none ticked "Move entries"; loading "Moving…").
- **Answers:** none ticked: error line **"Tick at least one entry, or choose Cancel."**; more than fit: **"This week has room for 2 more entries. Untick 1, then move them."**; `failed`: **"Couldn't move the entries. Nothing was moved. Try again."** (Dialog stays, ticks kept, focus on the move button).
- **Focus:** on open, the first checkbox. Cancel and Escape: back to "Choose…" (the banner stays). Success: as Move them (results table above), focus to "Any day this week".

### 15.9 Empty week

When the week shown has **no planned entries** (automatic rows don't count), an EmptyState sits under "Plan something", before the days, which still show (with their classes and anything due).

```
390 px
[+ Plan something]
+ - - - - - - - - - - - - - - - - - - +    dashed line border, lg radius
| Nothing planned yet.                 |   body, ink
| Pick what you mean to do this week.  |   small muted
| Started and starred items are a good |
| place to begin:                      |
| Embeddings and vector       [ Add ]  |
| databases                            |
| Roadmap · Phase 2 · In progress      |
| Building with the API       [ Add ]  |
| Courses & badges · In progress       |
| Agent design patterns       [ Add ]  |
| Reading · Paper · Starred            |
+ - - - - - - - - - - - - - - - - - - +
```
- The EmptyState look (section 4: `surface`, 1 px dashed `line`, `lg` radius), **left-aligned** here because it holds a list, padding 20 px. No "Plan something" inside it: the button is right above (the 13.3 precedent).
- **Text:** **"Nothing planned yet."** (`body`, `ink`), then **"Pick what you mean to do this week. Started and starred items are a good place to begin:"** (`small`, `muted`).
- **Suggestions:** up to **5**: In progress items first (oldest started first), then starred ones (most recently starred first), not done, each once. Rows as the picker's (15.7), with the place line ending " · In progress" or " · Starred", and **"Add"** (name "Add: {title}"). One tap adds it to **Any day** in the week shown.
- **No suggestions** (nothing in progress or starred): the second sentence reads **"Use Plan something to pick any item or write a short task."** and there is no list.
- **After the first add** the week isn't empty any more, so the EmptyState goes: focus moves to the **"Any day this week"** `h3`, and the page announces **"Added: Embeddings and vector databases, any day. Use Plan something to add more."**
- **Past week with nothing planned:** **"Nothing was planned this week."** (`small`, `muted`, centred, the plain EmptyState), no suggestions.
- Offline, read-only, signed out: the Add buttons are disabled; the offline banner explains.

### 15.10 Home: the "This week's plan" card

**Place:** after the NowPanel, **before** "Revision due" (section 5, Home, new item 4a; Revision due becomes 4b and Starred 4c). Today's own plan comes before what the log suggests and what's starred. It renders with the rest of `HomeContent`, has no skeleton of its own, and never pushes the tiles or the NowPanel down.

**When:** the Weekly plan section is on. Then:
- the week has planned entries → **the card**;
- nothing is planned this week → **the one line "Plan your week"**, except while the first-visit banner shows (that is the person's first visit; question 10);
- the section is off → nothing.

```
390 px                                         1280 px
+----------------------------------------+     +-------------------------------------------------------------+
| This week                       (h2)   |     | This week                                            (h2)  |
| 3 of 7 planned done this week.         |     | 3 of 7 planned done this week.                             |
| TODAY, WED 16 DEC                      |     | TODAY, WED 16 DEC                                          |
| [ ]  Chunking strategies               |     | [ ]  Chunking strategies          [✓]  Rewatch CMU lecture 3|
|      Roadmap · Phase 2                 |     |      Roadmap · Phase 2                 Task                 |
| [✓]  Rewatch CMU lecture 3             |     | [ ]  Agent design patterns                                 |
|      Task                              |     |      Reading · Paper                                       |
| [ ]  Agent design patterns             |     | and 2 more today · Go to Weekly plan                       |
|      Reading · Paper                   |     +-------------------------------------------------------------+
| and 2 more today · Go to Weekly plan   |
+----------------------------------------+
```
- **Card:** `<section aria-labelledby>`, `CARD_STYLES`; `h2` **"This week's plan"**; sub line **"3 of 7 planned done this week."** (`small`, `muted`, `num` numbers; the page's N and M). No count on the right.
- **Today:** a kicker (`label`, `muted`) **"Today, Wed 16 Dec"**, then up to **3** of today's entries (those with today's day), not done first, then done, each in the order added. Rows: the plan row without "Edit" (tick box, linked title or task text, place line); from `md` two columns, filled row by row (`md:grid-cols-2 gap-x-6`). Ticks save exactly as on `/plan` (the item's own tick, with the soft lock where it applies; a task's own tick); failures "Couldn't save this tick." with Try again.
- **Nothing for today** (but the week has entries): instead of the rows, **"Nothing planned for today."** (`small`, `muted`).
- **Foot line** (`small`, `muted`): more than 3 today: **"and 2 more today · "**; then always the link **"Go to Weekly plan"** (to `/plan`; name "Go to Weekly plan, 3 of 7 done").
- **The one line** (nothing planned this week): a link styled as the Insights line (section 10.7): `CalendarCheckIcon` 18 px `accent`, **"Plan your week"** (`ink` 500, hover `accent`), " →" (`accent`, `aria-hidden`), `min-h-11 w-fit`. Name "Plan your week". Not a heading, no card.
- Updates at the person's midnight (`MidnightRefresh`); on a Monday it becomes the new week's card.
- Offline, read-only and signed out: ticks disabled, as everywhere.

### 15.11 Settings, the tour, the privacy page and the exports

**Settings** (15.2 has the switch):
- **Your data** card text: "… your suggestions, your job applications, your learning log and your weekly plan. It comes as a JSON file …"
- **Claude export keys** card text, first sentence, adds: "… and your learning log and weekly plan while they're on." Key rows, the checkbox and the Revoke Dialog don't change (M12a keys only read the plan).
- **Delete account** text and Dialog body: "… job applications, learning log, weekly plan, notification devices and sign-ins."

**The tour** (14.3, step 6): with the section on, one more sentence after the learning log's: **"Plan, in your menu, holds what you mean to do this week."** The tour stays at six steps. Step 4's list of visible sections leaves Plan out, as it leaves out Log (each has its own sentence in step 6). Step 4's off sentence names "the weekly plan" through `SHORT_LABELS` ("… Jobs, the learning log and the weekly plan are off. You can turn them on in Settings.").

**Privacy page** (`app/privacy/page.tsx`; change `LAST_UPDATED` in the same commit). The scope's two changes:
- "What's stored", a **new bullet after the learning log bullet**: **"Weekly plan, if you use it: the entries you plan for each week (an item from the app, or a short task you type), each entry's day and note, whether a task is done, when an entry was moved to a later week, and whether you or a Claude session added it. The classes, revisions and job steps shown beside them aren't stored again."**
- "Who can see it", the owner bullet: "… and they don't read your notes, links, Weekly notes, job applications, learning log or weekly plan."

Recommended in the same commit, so the page stays true everywhere (question 14): "In short" ("… never your notes, links, Weekly notes, job applications, learning log, weekly plan or email address."); the Vercel bullet ("… job applications, learning log, weekly plan, email address or keys …"); the admin bullet's last sentence (the same list); the export key bullet ("… and, while they're on, your learning log and weekly plan …"); Download ("… your learning log (…), and your weekly plan, as a JSON file …"); Delete ("… learning log, weekly plan, export keys …").

**Exports:** Download my data includes the plan entries (no ids). The Claude export's `weeklyPlan` is not shown on any screen.

### 15.12 States

| State | What shows | Behaviour |
|---|---|---|
| Loading | The PageHeader at once. Skeleton (`aria-busy="true"`, hidden "Loading", pulse `motion-safe` only): a 12 by 80 px bar (kicker), a 22 by 160 px bar (range), a 44 by 280 px block (week links), a 16 by 220 px bar (counts), a 44 by 170 px block (Plan something), then one 180 px card and three 56 px cards (below `md`) or three 120 px cards (from `md`) | After 3 s the "still loading" line (section 6) |
| Page error | The app's error card, "This page didn't load." with Try again and Go to Home | `error.tsx` |
| First visit, section just turned on | The current week, the EmptyState with suggestions (or the no-suggestions sentence), the days with classes and anything due | No carry-over (last week has nothing) |
| Offline | Warning banner. Ticks, Plan something, Edit, the empty-state Add buttons and the carry-over banner's buttons are disabled; the carry-over banner itself is hidden until back online | Week links still work as links; the page shows what was loaded |
| Read-only (the app's read-only mode) | The read-only banner; as offline, with the carry-over banner hidden | Every save refuses on the server anyway |
| Signed out while using | The signed-out error banner with "Sign in" | As offline; an open Dialog closes (15.6, 15.7) |
| Save failed | Inline "Couldn't save this tick." with Try again; the page's save-failed banner | As every tick |
| Hidden section | "You've hidden the weekly plan from your menu." + "Turn it back on in Settings" | Everything works; no nav item current; the Home card is hidden |
| Past week | No Plan something (the "has passed" line), no Edit, no carry-over banner; ticks work | Moved entries show where they went |
| 4th week ahead | "Next" `aria-disabled` with "You can plan up to 4 weeks ahead." | Planning works as usual |
| 15 entries | **"This week has 15 entries, the most a week can hold. Remove one to plan something else."** (`small`, `warn`, `max-w-[34em]`) under "Plan something", in the button's `aria-describedby`, not live | The button stays enabled; adding answers with the same words |
| Section off for Scaler, Log or Jobs | Their automatic rows aren't there; nothing says so | The summary lines simply don't mention them |

### 15.13 Announcements, focus and keyboard

**One polite live region for the page** (`role="status"`, visually hidden, present from the first render, a new key each time so repeated words are read again): week changes (**"Showing 21 to 27 Dec. 2 entries planned."**, "Showing 14 to 20 Dec, this week. Nothing planned yet."), Saved / moved / removed (15.6), the empty-state add (15.9), Not now (15.8). Not on the first load. The Plan something Dialog has its own polite region (15.7). Errors in Dialogs are `role="alert"`; banners as section 4. "Saving…", "Adding…" and "Moving…" are shown on buttons, never announced.

**No toast** anywhere: results are announcements, a status line in the Dialog, or a banner (13.1's rule).

**Tab order on `/plan`:** skip link, nav; then Previous week, This week, Next week, the Insights link; banner buttons; Plan something; the empty-state Add buttons; then each day: its head button (below `md`), then each row: automatic row links, then entry tick box, title link, Edit; then Any day's rows.

**Focus never falls to the page body:**
- Week links keep focus (they stay the same elements at the limits).
- After a Dialog closes: back to its opener ("Plan something", the row's "Edit", "Choose…"), or the documented fallback (15.6 removed: next row's tick, previous row's, the day's `h3`; carry-over moved: the "Any day this week" `h3`; Not now: "Plan something"; empty-state add: "Any day this week").
- In the picker: after an add, the next "Add", else the previous, else the search.
- Try again on a tick: the tick box first.

**Keys:** native buttons, links, selects and checkboxes only, plus the tabs' arrow keys (15.7). Enter and Space open and close a day below `md`. Escape closes each Dialog (not while pending). Enter in "Task" adds; Enter in the search field does nothing (no implicit submit). No swipe or drag.

**Targets (44 px):** tick cells 44 by 44; Edit, Add, week links (`sm`, 44 px hit areas); the tabs; "Done"; banner buttons and "Write it as a task" (`min-h-11`); day heads at least 56 px; checkbox rows 44 px. Title links, topic and job links follow WCAG 2.5.8 (one-line links pass by spacing).

### 15.14 Contrast (pairs from section 2.2 and 11.15.10; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `page` | Week range, goal line | 15.41 | 15.50 |
| Text | `muted` | `page` | Description, kicker, counts line, "has passed" and 4-week lines | 5.25 | 7.07 |
| Text | `accent` | `page` | "Insights" link, "Plan your week" arrow | 4.83 | 9.57 |
| Text | `warn` | `page` | 15-entry line under Plan something | 5.21 | 10.02 |
| Text | `ink` | `surface` | Day headings, entry and task titles, notes, picker titles, Dialog text | 16.76 | 14.29 |
| Text | `muted` | `surface` | Summary lines, place lines, kickers, automatic second lines, reasons, greyed and moved rows, counters | 5.71 | 6.52 |
| Text | `accent` | `surface` | Item title links, topic and job links, "Moved to the week of …", "Added", "Go to Weekly plan" | 5.25 | 8.82 |
| Text | `danger` | `surface` | "Overdue by 2 days", tick failures, field errors | 6.57 | 8.11 |
| Text | `warn` | `surface` | Limit lines in Dialogs, room line | 5.67 | 9.24 |
| Text | `danger` | `danger-soft` | Dialog error lines | 5.75 | 7.36 |
| Text | `accent-ink` | `accent` | "Today" chip, Plan something, Save changes, Add task, Move 2 entries | 5.25 | 8.69 |
| Text | `accent` | `accent-soft` | Selected tab | 4.61 | 6.42 |
| Text | `ink` | `hover` | Tab and secondary buttons on hover | 14.94 | 12.33 |
| Text | `muted` | `sunk` | "Claude" chip (`neutral`) | 4.91 | 5.98 |
| Text | `ink` | `sunk` | Carry-over and result banners, their buttons | 14.42 | 13.11 |
| Text | `danger` | `surface` | "Remove from plan" (`danger-secondary`) | 6.57 | 8.11 |
| UI | `line-strong` | `surface` | Tick boxes, fields, selects, checkboxes, tab and secondary borders | 3.93 | 3.68 |
| UI | `accent` | `surface` | Checked boxes, selected tab bar, focus rings in cards and Dialogs | 5.25 | 8.82 |
| UI | `accent` | `page` | Today's card border (with the chip and `aria-current`), focus rings on the page | 4.83 | 9.57 |
| UI | `accent` | `sunk` | Focus ring on banner buttons | 4.52 | 8.09 |
| UI | `muted` | `surface` | Automatic row icons (decorative; the kicker carries the meaning) | 5.71 | 6.52 |

Lowest text pair: 4.61 (the selected tab, `accent` on `accent-soft`, already used by the `ok` chip). Lowest UI pair: 3.68 (dark `line-strong` on `surface`). Greyed and moved rows use `muted` text, not opacity, so they keep 5.71:1. Disabled controls (0.5 opacity, `aria-disabled` week links) are exempt, as everywhere.

### 15.15 Responsive (320, 390, 768, 1280+; light and dark)

| Width | `/plan` | Plan something Dialog | Edit and Choose Dialogs | Home card |
|---|---|---|---|---|
| 320 | Text column of rows 222 px (as ItemRow); week links fit one row (about 98 + 86 + 73 px plus two 8 px gaps = 273 of 288 px); counts and goal lines wrap; day summaries wrap to two lines; Edit under the text; kickers ("Job next step", about 107 px) fit | Box 288 px, top-aligned, inner 248 px; tabs 120 px each ("Pick an item" about 92 px of text); result text column about 190 px beside a 52 px "Add"; reasons wrap under each other in the right column; Done beside the `h2` (the title wraps first) | 288 px box; buttons stacked; Remove full width | One column; rows 222 px text |
| 390 | As drawn in 15.4 (inner 358 px) | 358 px box, as drawn in 15.7 | As drawn | As drawn in 15.10 |
| 768 | Every day open, no disclosure; Edit in column 3; week bar in one row (range left, links right) | 560 px box, centred; result rows 444 px of text | 440 px box; buttons in one row, right-aligned | Two columns of rows |
| 1280 to 1920 | The 960 px column, one column of day cards | 560 px, centred in the viewport | 440 px | Two columns, about 450 px each |
| Phone landscape (844×390) | As 768 (every day open); the compact bottom bar | Height `100dvh - 32px` (358 px): header, Day and tabs take about 190 px, so the list scrolls in about 130 px; Done stays visible | Their own scroll keeps the buttons reachable | As 768 |

- **No sideways scrolling, 320 to 1920:** titles, task text, notes, topic names and job steps use `[overflow-wrap:anywhere]`; grids use `minmax(0, …)`; selects and fields `w-full max-w-full`; long Day options and item titles are clipped by the native select, never the page.
- **Light and dark:** existing tokens only. Dialogs on `surface` over the scrim (0.3 light, 0.6 dark); "Today" chip and border `accent`; the selected tab `accent-soft`.
- **200% text zoom** on a 1280 px laptop: the page behaves as at 640 px (days become disclosures, Edit under the text); Dialogs scroll inside, Done and the buttons stay reachable.

### 15.16 Accessibility (the checklist, applied)

- **Text contrast:** every text pair in 15.14 is 4.61:1 or more; UI pairs 3.68:1 or more.
- **Visible focus:** the shared ring on every control: week links, Plan something, Edit, tick boxes, tabs, Add, Done, banner buttons, checkboxes; the day head draws the ring for its button (the CollapsibleCard rule). `h2` range and `h3` day headings take programmatic focus with the ring only after keyboard use (`:focus-visible`, `w-fit`).
- **Keyboard:** 15.13. Everything works without a pointer; nothing responds to swipes or drags.
- **Names (WCAG 2.5.3, visible text first):** "Previous week", "This week", "Next week"; "Plan something"; "Mark done: {title}"; "Edit: {title}"; "Add: {title}"; "Add task"; "Done"; tabs "Pick an item", "Write a task"; "Move them", "Choose which to move", "Not now"; "Move 2 entries"; "Remove from plan"; "Save changes"; "Go to Weekly plan, 3 of 7 done"; "Plan your week"; "Insights, weekly goal"; day buttons "Wednesday 16 Dec, today" with `aria-expanded`.
- **Labelled controls:** visible labels on Day, Task, Note and the checkbox rows; the search label "Search items" is visually hidden (with a magnifier and placeholder), as every search field. Hints and errors through `aria-describedby`; errors set `aria-invalid`.
- **Structure:** one `h1` "Weekly plan"; the range is the `h2`; each day and "Any day this week" is a `section` with an `h3`; Dialogs have their own `h2`; the picker's groups are `h3` kickers; rows are `<ul>`; Home's card is a `section` with `h2` "This week's plan". `nav aria-label="Weeks"` for the week links.
- **Tabs:** `role="tablist"` with a label, `role="tab"` with `aria-selected` and `aria-controls`, `role="tabpanel"` with `aria-labelledby`; roving `tabindex`; arrows, Home and End.
- **Status messages:** 15.13; one page region, one Dialog region, the picker's result count after 400 ms; errors `role="alert"`; limit lines not live.
- **Not colour alone:** Today has a chip in words, `aria-current="date"` and a border; overdue is "Overdue by 2 days" in words; automatic rows have a kicker in words and an icon instead of a tick box; done is a checked box plus line-through; greyed and moved rows say why in words; the selected tab has a bar as well as a fill.
- **User text:** text only, never HTML; titles, tasks, notes and topic names inside sentences (announcements, Dialog sub lines, error lines) in `<bdi>`; item ids `dir="ltr"`.
- **Reduced motion:** nothing moves. Rows appear, move days and leave without animation; only the caret rotation, the shared colour transitions, the button spinner and the skeleton pulse, all `motion-safe`.
- **Reflow and zoom:** 320 px and 200% text without sideways scrolling (15.15).

### 15.17 Copy

| Where | Copy |
|---|---|
| Menu | "Plan" (no count); More sheet row "Plan" |
| Settings, Sections | "Weekly plan" / "What you mean to do each week, next to your classes and what's due." |
| Home first-visit sentence | "Want Scaler, Projects, Career, Jobs, the learning log or the weekly plan too? Turn them on in Settings." |
| Hidden banner | "You've hidden the weekly plan from your menu." + "Turn it back on in Settings" |
| Page | `<title>` "Weekly plan · FDE Journey"; `h1` "Weekly plan"; "What you mean to do each week, next to your classes and what's due. Weeks run Monday to Sunday in your time zone. Admins never see this." |
| Week bar | Kickers "This week" / "Next week" / "In 2 weeks" / "Last week" / "2 weeks ago"; range "14 to 20 Dec" / "28 Dec to 3 Jan" / "28 Dec 2026 to 3 Jan 2027"; links "Previous", "This week", "Next" (names "Previous week", "This week", "Next week"); "You can plan up to 4 weeks ahead."; "3 of 8 planned done" + " · 2 moved"; "Weekly goal: 5 of 8 done this week" + " · goal met" + "Insights" |
| Past week | "This week has passed. You can still tick its entries, but not plan or edit them." |
| Days | "Monday 14 Dec"; chip "Today"; summaries "1 of 3 done", "Scaler class", "1 revision due" / "2 revisions due (1 overdue)", "1 job step" / "2 job steps", "Nothing planned"; "Any day this week" / "Any day that week" |
| Automatic rows | Kickers "Scaler class", "Revision due", "Job next step"; "09:00 to 11:30 IST" / "03:30 to 06:00" + "09:00 to 11:30 IST" / "23:30 to 02:00 next day"; "Due today" / "Overdue by 2 days"; "Example Co · Backend engineer" |
| Entry rows | "Task" (task place line); chip "Claude" (hidden "Added by "); "Edit" (name "Edit: {title}"); "Moved to the week of 14 Dec"; "Not shown: section off" / "No longer available" / "An item that isn't available now (xr12)" |
| Edit Dialog | "Edit entry" / "{title} · {place}"; "Task" + "Up to 120 characters."; "Day" ("Any day", "Monday 14 Dec" …); "Note (optional)" + "Up to 300 characters."; "27 of 300 characters"; "Save changes" ("Saving…"), "Cancel"; "Remove from plan" ("Removing…") + "Removing it from your plan doesn't untick the item." / "Removing a task deletes it and its note." |
| Edit results | "Saved." / "Saved. Chunking strategies is now on Friday." / "… is now on any day." / "Removed Chunking strategies from this week." / "That entry was already removed in another tab or on another device." / "This week has passed, so its entries can't be changed any more. You can still tick them." / "Couldn't save your changes. Check your connection and try again." / "Couldn't remove the entry. Nothing was changed. Try again."; stale tab "This entry was changed in another tab or on another device after you opened it, so your changes weren't saved. Copy anything you need, then load the saved version." + "Load the saved version"; "Loaded the saved version." |
| Plan something | Button "Plan something"; `h2` "Plan something"; "For 14 to 20 Dec. 8 of 15 planned."; "Done"; "Day"; tabs "Pick an item", "Write a task" (tablist "What to plan"); search "Search items" / "Search items…"; groups "In progress", "Starred"; "Search to find any other item: tasks, learning resources, papers, classes and more." / "Search for any item you can see: roadmap tasks, learning resources, papers and books, classes, courses, certification and project steps, career milestones."; "12 items found" / "1 item found" / "No items found"; "Showing 50 of 132. Type more to narrow it down."; "No items match “vectr”." + "Write it as a task"; "Add" ("Adding…"), "Added"; reasons "Already planned this week" / "Already done on 4 Dec"; announcement "Added: Chunking strategies, Wednesday." / "Added: Chunking strategies, any day." |
| Write a task | "Task" + "A short line, such as “Rewatch CMU lecture 3”. Up to 120 characters."; "Add task" ("Adding…"); "Added: Rewatch CMU lecture 3, any day."; "Write the task first."; "Tasks can be up to 120 characters. This has 131." |
| Plan answers | "This week has 15 entries, the most a week can hold. Remove one to plan something else." / "Chunking strategies is already planned this week." / "Chunking strategies was already done on 4 Dec." / "That item isn't available now." / "You can plan up to 4 weeks ahead." / "This week has passed, so it can't be planned any more." / "Couldn't add it. Check your connection and try again." / "You're offline. Nothing can be added until you're back online." |
| Carry-over banner | "3 entries from last week aren't done. Move them to this week?" + "Move them", "Choose…" (name "Choose which to move"), "Not now"; "1 entry from last week isn't done. Move it to this week?" + "Move it", "Not now"; "OK. Last week's entries stay in last week." |
| Carry-over results | "Moved 3 entries to this week." / "Moved 2 entries to this week. 1 was skipped because it's done or already planned." / "Moved 2 entries to this week. 1 didn't fit: a week holds at most 15." / "Nothing was moved: those entries are done or already planned this week." / "Couldn't move last week's entries. Nothing was moved. Check your connection, then try again." |
| Choose Dialog | "Move entries from last week" / "They go to “Any day this week” with their notes. Last week keeps a note of where they went."; legend "Entries to move"; "Already planned this week"; "This week has room for 2 more." / "This week has no room left: it holds at most 15."; "Cancel", "Move 2 entries" / "Move 1 entry" / "Move entries" ("Moving…"); "Tick at least one entry, or choose Cancel." / "This week has room for 2 more entries. Untick 1, then move them." / "Couldn't move the entries. Nothing was moved. Try again." |
| Empty week | "Nothing planned yet." / "Pick what you mean to do this week. Started and starred items are a good place to begin:" / "Use Plan something to pick any item or write a short task."; place suffixes " · In progress", " · Starred"; "Added: Embeddings and vector databases, any day. Use Plan something to add more."; past "Nothing was planned this week." |
| Week change (announced) | "Showing 21 to 27 Dec. 2 entries planned." / "Showing 14 to 20 Dec, this week. Nothing planned yet." |
| Home | `h2` "This week's plan"; "3 of 7 planned done this week."; "Today, Wed 16 Dec"; "Nothing planned for today."; "and 2 more today · " + "Go to Weekly plan"; one line "Plan your week" |
| Tour, step 6 | "Plan, in your menu, holds what you mean to do this week." |
| Privacy, Settings, exports | 15.11 |

### 15.18 What the back end provides (proposed names; nothing built yet)

1. **Sections:** `plan` in `SECTIONS`, `SWITCHABLE_SECTIONS`, `DEFAULT_SECTIONS` (off), `OWNER_SECTIONS` (on), `SECTION_LABELS` ("Weekly plan"), `SHORT_LABELS` ("the weekly plan"), `hiddenSectionBanner("plan")` with the phrase of 15.2. `"/plan"` in `NAV_HREFS` **right after Home** (before `/log`), with Insights still placed by the nav components after **Plan**: the sidebar order is Home, Plan, Insights, Log. `phoneSplit` adds `/plan` to `NEVER_IN_BAR` and puts it **first** in `more`; the More sheet then lists Plan before Insights (today it writes Insights first, so `BottomBar` changes too). No `countKey`.
2. **Week helpers** (client-safe): `weekStartOf` (exists), the week label and kicker, the 4-weeks-ahead check, `?week=` normalisation (15.3), the class time in a zone with "next day", and the day list for the Day selects.
3. **Reads:** `getMyPlan(week)` → `week`, `today`, `kind` ("past" | "current" | "future"), `canPlan`, `atLimit`, `days[7]` and `anyDay`, each with `auto[]` (kind, text, link, second line and tone) and `entries[]` (id, kind, itemId or text, title, place, href, done, doneAt, note, day, movedToWeek, source, available: "yes" | "section-off" | "gone", updatedAt), counts `{ done, planned, moved }`, the weekly-goal glance (current week only), `carryOver` (`{ count, entries[] }` or null when answered or nothing to move), and `suggestions` (up to 5, 15.9). The picker's list: `listMarkableItems` plus, per item, `inProgress`, `starredAt`, `startedAt`, `doneAt`, and whether it's planned in the week. Home: `getMyPlanToday()` → `{ planned, done, today: entries (first 3, 15.10 order), todayTotal }` or null when the section is off.
4. **Writes** (`app/actions/plan.ts`): `addPlanEntry({ week, itemId | text, day })`, `updatePlanEntry(id, { day, note, text }, loadedUpdatedAt)`, `removePlanEntry(id)`, `togglePlanTask(id, done)`, `moveCarryOver(ids | "all")` → `{ moved, skipped, overLimit }`, `answerCarryOver(week)` (Not now). Item ticks stay `toggleDone`. Error codes: `invalid` (with `field`), `duplicate`, `done` (with `doneAt`), `unavailable`, `limit`, `too-far`, `past`, `conflict`, `not-found`, `signed-out`, `failed`. Every write: session and active checks, own rows only, read-only refusals; `touchActivity` only for `togglePlanTask` (a task tick is an active day, not a completion); revalidate `/plan`, `/` and the layout.
5. **"Not now" storage:** not in the scope's data model (question 7). The draft migration 0013 (in progress, 2026-12-10) already adds `user_settings.plan_carryover_dismissed date` (nullable, checked to be a Monday): the week whose banner was answered. The spec uses it for "Not now" and for a move (15.8).

### 15.19 Questions for the lead

**Answered by the lead, 2026-12-10** (the owner approved M12 with "go with your proposals"):
- 1, 2, 3, 4, 6, 8, 9, 11, 13, 14, 15, 16, 17: as recommended (13: "14 to 20 Dec" stays).
- 5: overdue job next steps are treated like revisions: on today in the current week, in `danger` with "Overdue by N days", including steps due before this week.
- 7: confirmed. A move also sets `plan_carryover_dismissed` to this week.
- 10: "first visit" as read here. The card title is **"This week's plan"**, so it doesn't repeat the Insights line.
- 12: no limit on Previous.

**Added by the lead after the code review, 2026-12-10:**
- Week turned while the carry-over banner was open (the server refuses a stale week): an info banner **"A new week started while this page was open, so nothing was moved. Showing the new week."**, focus on the week-range heading, then the page reloads on the current week.
- Choose Dialog: an entry already planned this week shows unticked and disabled with **"Already planned this week"** between its title and its place line.
- A task removed elsewhere and then ticked: info banner **"That entry was already removed in another tab or on another device."**, no Try again; the row goes on refresh.
- An empty day is a plain heading at every width, never a disclosure.

The questions as asked:

1. **Plan never in the phone bar** (15.1). Recommended, so the owner's bar keeps Scaler. Alternative: Plan takes the first bar cell after Home (owner: Home, Plan, Roadmap, Reading, More), and Scaler moves to More.
2. **No menu count** (15.1). Alternative: today's unfinished entries, hidden at 0, like Log's due count.
3. **Moved and unavailable entries are left out of "N of M"**, and the header says " · 2 moved" (15.3.1). The scope doesn't say how they count.
4. **Item entries show the item's state now** (the scope's one-tick rule), so a past week can show an item ticked weeks later as done, and its "N of M" can change after the week ends. Accepted as a consequence of the scope; no design change proposed.
5. **Overdue job next steps.** The scope puts overdue revisions on today but job steps only "on that day", so a step due before this week never shows and one due earlier this week stays on its past day (shown "Overdue by 2 days"). Recommended: treat overdue open job steps like revisions (on today, in `danger`). The spec follows the scope until the lead decides.
6. **Revision rows link to `/log/{id}`**, not `/log` as the scope says, matching Home's "Revision due" card, because the topic page has Record revision. The class row has no link (none in the scope).
7. **Where "Not now" is kept.** The scope's data model has no field for it; the draft migration adds `user_settings.plan_carryover_dismissed` (15.18), so the answer holds on every device. Confirm that column, and that a move ("Move them", or a move from Choose…) also sets it, so the banner doesn't come back the same week for the entries left behind.
8. **"Choose…" hidden for a single entry** (15.8).
9. **Edit and Remove through one Edit Dialog**, and Remove with no second confirmation, even for a task (its text is lost) (15.1, 15.6).
10. **Home card on the first visit:** "first visit" is read as "the first-visit banner shows" (nothing saved yet). Then only the one-line "Plan your week" is hidden; if the person has planned something, the card shows. The card title stays the scope's "This week", although Home's Insights line just above also starts "This week: 5 of 8 done". Alternative title: "This week's plan".
11. **"Claude" chip with a hidden "Added by "**, as the learning log, instead of a visible "Added by Claude" (15.1).
12. **No limit on Previous.** The scope limits planning ahead but not looking back. Weeks before the person's first entry show the EmptyState "Nothing was planned this week." Alternative: stop Previous at the week the account was created.
13. **"14 to 20 Dec"** (the scope's wording) for the week range, where section 8 uses an en dash for date ranges.
14. **The privacy page:** the scope names two places (What's stored, the owner bullet). The spec recommends the same change in four more bullets and the Settings card texts (15.11), so the page never says the weekly plan is missing from a list it belongs in.
15. **Tabs** are new to the app (15.7). The alternative, two radio buttons above one panel, has fewer keyboard rules but reads as a form choice rather than two ways to add.
16. **Days collapse below `md` (768 px) only**, so a tablet in portrait and a phone in landscape get the full list (15.4).
17. **Weekly goal line on the current week only** (15.3.1). Past weeks could show "9 done that week", but the goal compared would be today's (there is no goal history; Later in 10.10).

## 16. Claude FDE path on Courses & badges (M14, v0.19)

The plan: the M14 row of `PLAN.md` (approved by the owner on 2026-12-11) and the "Claude FDE path" section of `COURSES.md`. Written from the code as read on 2026-12-11, while the build was still in progress (`components/courses/PathCard.tsx`, `PathFilterButton.tsx`, `PathOrderedList.tsx`, `PathViewStatus.tsx`, `TagSwitch.tsx`, `components/row/TagIndex.tsx`, `content/courses.ts`, `lib/views.ts`, `app/(app)/courses/page.tsx`), and the lead's final copy. No migration, no new tokens, no new icons, no new route.

Anthropic's "Claude Forward Deployed Engineer path" is a learning path on its Partner Academy: 11 courses in two parts, **Build** (steps 1 to 9) and **Deliver** (steps 10 and 11). Eight of the 11 were already on the page; cr30 to cr32 were appended; cr29 stands in for step 4.

### 16.1 Decisions at a glance

| Topic | Decision |
|---|---|
| Where | One card at the top of `/courses`, between the banners and the toolbar. Nothing on Home, Insights or the menu (Later) |
| Progress | Out of 11, then Build out of 9 and Deliver out of 2, each with a bar. Counts come from the same ticks as the provider cards; nothing new is stored |
| The path in order | An option of the existing page filter, "Claude FDE path, in order" (`?tag=claude-fde`), plus a button on the card that sets the same option. While it is on, a path view replaces the three provider cards |
| Labels on rows | `tag` chips "Claude FDE path" (the 11) and "Partner Academy" (cr30, cr31), in every view |
| Unconfirmed facts | Never a guess: a length note in place of a length, no Badge chip, no price (16.5) |
| Switching | No row unmounts and each `item-{id}` exists once; as built, the Anthropic card's rows are put in path order in place (16.6) |

### 16.2 The path card

A Card (`CARD_STYLES`, a `section` labelled by its `h2`). It is not inside any filter wrapper, so search, the status filter and the page filter never hide it, like the page facts: it is a summary, not a list.

```
390 px (inner 324 px)                          1280 px: the same order; the two parts are
+--------------------------------------------+  about 451 px wide each, and the sub line and
| Claude FDE path                       3/11 |  notes stop at 34em
| Anthropic's learning path for Forward      |
| Deployed Engineers: 11 courses, about      |
| 9.5 h in all. A learning path, not a       |
| certification.                             |
|                                            |
| Build              2/9  Deliver        1/2 |   two columns at every width
| [=====-----------]      [========--------] |
|                                            |
| Deliver covers qualifying use cases,       |   small, muted
| pilots, baselines and adoption.            |
| Step 4, "Choosing the right Claude model", |
| is tracked by the tutorial "Choosing a     |
| Claude model for work"; the path may use   |
| a different version.                       |
| Open the path page ↗ (on Anthropic's       |   link in accent, the rest muted
| Partner Academy; registration is for       |
| Claude Partner Network members).           |
|                                            |
| [ Show the path in order ]                 |   secondary button, natural width
+--------------------------------------------+
```

1. **Head** (CardHead): `h2` "Claude FDE path"; sub line (16.11); Count "3/11" in the chip-and-count group (no chip). Screen readers: "3 of 11 done".
2. **Parts:** a `<ul>` of two `<li>` in a two-column grid at every width (`grid-cols-2 gap-x-6 gap-y-3`). Each: the part name (`body-strong`) and its Count on one baseline (`justify-between`), then a ProgressBar (done / total, not rounded, so it is full only when every course of the part is done; zero is an empty track). Columns are about 115 px at 320, 150 px at 390 and 451 px at 1280; "Deliver" plus "1/2" needs about 90 px.
3. **Notes** (`small`, `muted`, `max-w-[34em]`, 4 px apart): the Deliver note; then each step note from `pathNotes()` (today only step 4); then the link line: `ExternalLink` "Open the path page" (`accent`, "↗", hidden "(opens in a new tab)") followed by the parenthesis in `muted`.
4. **Button:** `buttonStyles.secondary` (44 px tall, natural width, left-aligned): "Show the path in order"; while the path option is on, "Show all courses". It sets or clears only the page filter; search and the status filter stay.

States:
- Default and first visit: as drawn; on a first visit "0/11", "0/9", "0/2" and empty bars.
- Hover: the button's `hover` background; the link's underline as every link. Focus: the shared ring on the link and the button.
- Loading: the skeleton's lead card (16.7). Facts that load later don't apply here: the card arrives with the rows.
- After a tick: the Counts and bars follow once the tick saves (each save refreshes the page's data), as the provider cards' Counts do. A failed tick leaves them unchanged.
- Disabled: never. The button is a view switch, not a save, so it works offline and signed out.
- Error and empty: none of its own (the content is in code; a failed page load is handled as on every section page).

### 16.3 The path filter and the path view

**The option.** The Toolbar's page filter (section 4) gains "Claude FDE path, in order", value `claude-fde`, after "Top picks" and before the phases. Its hidden label becomes "Filter by badge, top pick, path or phase". It is stored in the URL like the other filters (`?tag=claude-fde`, replace, not push), so a reload keeps the view and Back doesn't step through switches. The select and the card's button are two ways to set the same state, so each shows the other's change at once.

**The view.** While the option is on, the page shows one Card in place of the three provider cards. As built, it is the Anthropic card (it holds all 11 path courses) in a second form; the two OpenAI cards hide because the filter leaves them no rows:
1. `h2` "Claude FDE path, in order"; sub "Build first, then Deliver. Use Show all courses to see every course by provider." (16.12, question 2); Count "3/11" (done among the 11).
2. `h3` "Build · steps 1 to 9" (`label` type, `muted`, padding 4 px 16 px 8 px), then its 9 rows.
3. `h3` "Deliver · steps 10 and 11", then its 2 rows.
4. The card's other Anthropic rows stay in the list after the path's, hidden by the filter.

Rows are the same ItemRows (16.4), now in path order, with an index "1." to "11." (`num`, `muted`) numbered on through both parts; the index shows only while the option is on. Titles are the app's course titles, which differ from the path's own only in case, except step 4 (cr29), whose why line says so. With the option off, the card returns to "Anthropic Claude Academy", its sub line, its Count of all its courses and list order.

**Search and status inside the view.** They narrow the path's rows as they narrow any card: a part's `h3` hides when none of its rows shows, and the Card hides when nothing matches, leaving the EmptyState. "Clear search and filter" clears the path option too (so the provider cards return), then moves focus to the search field, as everywhere.

### 16.4 Rows: path and Partner Academy tags

- Row-chip order: **Badge** (when the provider awards one), **Partner Academy** (a course on Anthropic's partner site: cr30, cr31), **Claude FDE path** (the 11), then the **phase** (`neutral`). The three tags use the `tag` variant (outlined): they are attributes, not statuses.
- The same row, chips included, in both orders (it is one row that moves, 16.6). In the path view every row carries "Claude FDE path"; accepted, so a row never changes between views.
- All chip words are searchable, and so is the full name "Claude Forward Deployed Engineer path", so "partner" or "FDE path" finds them.
- The "Anthropic Claude Academy" card's sub line defines "Partner Academy" (section 8), and the path card's link line repeats who can register.
- cr29's why line: "In the path as “Choosing the right Claude model”. This Academy tutorial stands in for it; the path may use a different version." A top pick's why line wins over a step note; no path course is both today.
- Widths (estimated, check in the screen review): "PARTNER ACADEMY" and "CLAUDE FDE PATH" are about 139 px each as chips. At 390 px (292 px text column) a row with Badge or Partner Academy plus the path tag fills the first chip line and the phase moves to the second; at 320 px each tag may take its own line. Chips never wrap inside themselves (v0.7 row rule). At 1280 px all chips sit on one line.

### 16.5 Never a guess: lengths, badges and price

The path page and the three new courses' pages couldn't be opened (`COURSES.md`), so the page states only what the search results said, and says where the rest is:
- **Length:** a course with no confirmed length shows a length note in the meta line instead: cr30 "Length: see the path page", cr31 "About 40 min by third-party accounts; see the path page", cr32 "Length: see the course page". A note never counts as a stated length: these three are left out of "Stated length", which stays "47–52 h (21 of 32 courses)".
- **Badge:** no Badge chip on cr30 to cr32. Here no chip means "not confirmed"; no copy anywhere says "no badge". They are not in "With a badge" or the 22 of "Badges earned".
- **Price:** not stated anywhere (the card's sub line doesn't say "free").
- **Small print** under the cards, second line: "The Claude FDE path and its three newest courses come from search results of 11 Dec 2026, as the path page couldn't be opened. Where a length or badge isn't confirmed, the row doesn't give one." The Sources line ends with the path page's link.
- When the path page is read and confirms a length or a badge, the content changes (a length replaces the note, a Badge chip appears); the design doesn't.

### 16.6 Behaviour: switching between the two orders

What must hold, however it is built:
- **Every row stays mounted** while the order switches: nothing unmounts, so an open note editor, typed text, a note waiting for the connection and a "Not saved." line with Try again are all still there after switching, and again after switching back.
- **`item-{id}` exists once per course** on the page. Every link into the page (Home's Starred card, Insights' In progress card, notifications) points at `/courses#item-{id}` and lands on that row in whichever order shows. `ScrollToHash` is unchanged.
- **The order follows the filter's applied tag**, the same moment the rows' visibility changes, so the rows never show in one order with the other's filter for a frame. Whatever is inactive is `hidden` (out of the layout, the tab order, the accessibility tree and find-in-page).

How it is built (as built on 2026-12-11; `PathOrderedList`, `TagSwitch`, `TagIndex`): there are no separate path rows. The Anthropic card's rows are one keyed list; with the option on, the same rows are put in path order, with the two part headings as list items between them (`role="none"`, so the list reads as 11 items), and the card's head is swapped. React moves keyed rows without remounting them, which is what keeps their state. Only the head is swapped outright, which is fine because it holds no state of its own.

- **Focus** stays where it is: on the button (it stays on the page, in the card above the list) or on the select.
- **Announcement.** The button's words change while it has focus, and screen readers often don't read that change, so the switch is announced, politely, once per switch, from a visually hidden status line in the path card: "Showing the Claude FDE path in order." / "Showing all courses by provider." Silent on first load. The Toolbar's "{n} items shown" follows 400 ms later, as for any filter change.

### 16.7 States

| State | What shows |
|---|---|
| Loading | `ListSkeleton leadCard`: the path card's shape (head, two part blocks, one text line, a 44 px button block), then the toolbar and three cards. The two part blocks sit **side by side at every width** (`grid-cols-2`), like the card, so the toolbar doesn't jump when the card arrives |
| Signed out | Rows read-only as on every section page; the card, the button, the filter and the link all work |
| First visit | Zeros and empty bars; nothing special |
| Save failed | As ItemRow: the row's inline line with Try again, and the page banner. The line moves with its row when the order switches (16.6) |
| Offline | As every section page: ticks disabled, notes wait; the view switch works |
| Filtered to nothing | The view's Card hides and the EmptyState shows; the path card stays |

### 16.8 Responsive (320, 390, 768, 1280+; light and dark)

| Width | Path card | Toolbar | Path view |
|---|---|---|---|
| 320 | Inner 254 px; parts about 115 px each; sub line about 5 lines; the button (about 200 px) fits | Three rows: search, status, the page filter full width | Index, title and meta in the 222 px text column; chips wrap between chips |
| 390 | As drawn in 16.2 | Search and status, then the page filter full width | NoteButton and toggles under the text (ItemRow rule) |
| 768 | Parts about 340 px each | One row: search, status, the page filter at its natural width (about 240 px) | Action cell in column 3 |
| 1280 to 1920 | The 960 px column; parts about 451 px each; text lines stop at 34em | One row | As the provider cards |

No sideways scrolling at any width: titles and notes wrap (`[overflow-wrap:anywhere]` on the `h2`), chips wrap between chips, the select is `w-full` below `md`. Light and dark use existing tokens only.

### 16.9 Contrast (pairs from section 2.2; no new tokens)

| Kind | Foreground | Background | Used for | Light | Dark |
|---|---|---|---|---|---|
| Text | `ink` | `surface` | Card titles, "Build" and "Deliver", the button text, tag chips | 16.76 | 14.29 |
| Text | `muted` | `surface` | Sub lines, notes, Counts, `h3` part labels, row index and meta | 5.71 | 6.52 |
| Text | `accent` | `surface` | "Open the path page", row title links | 5.25 | 8.82 |
| Text | `muted` | `sunk` | Phase chip (`neutral`) | 4.91 | 5.98 |
| Text | `ink` | `hover` | The button on hover | 14.94 | 12.33 |
| UI | `accent` | `sunk` | Part bars: fill on its track | 4.52 | 8.09 |
| UI | `accent` | `surface` | Part bars: fill next to the card; focus rings | 5.25 | 8.82 |
| UI | `line-strong` | `surface` | Button border, tick boxes, tag chip outlines (decorative) | 3.93 | 3.68 |

Lowest text pair 4.91 (light phase chip); lowest UI pair 3.68 (dark `line-strong` on `surface`).

### 16.10 Accessibility (the checklist, applied)

- **Heading order:** `h1` "Courses & badges" → `h2` "Claude FDE path" (the card) → then either the provider cards' three `h2`s, or `h2` "Claude FDE path, in order" with `h3` "Build · steps 1 to 9" and `h3` "Deliver · steps 10 and 11". No level is skipped. Hidden cards' headings leave the heading list, so it holds one set only. In the path view the two `h3`s sit inside the rows' `<ul>` as list items with `role="none"`, so the list announces 11 items (question 3).
- **Counts for screen readers:** every Count reads "x of y done" (visible "x/y" is `aria-hidden`): the card "3 of 11 done", the parts "Build, 2 of 9 done" and "Deliver, 1 of 2 done" (the part name, then its Count), the path view "3 of 11 done". The bars are `aria-hidden`; the numbers say the same.
- **Button:** a native `<button type="button">`, 44 px tall, with the shared focus ring. Its words say what it will do next ("Show the path in order", "Show all courses"), so there is no `aria-pressed` (a changing label plus a pressed state would say the state twice). The switch is announced (16.6).
- **Link:** "Open the path page" names where it goes; "↗" and the hidden "(opens in a new tab)" say it opens a new tab. The parenthesis after it is plain text.
- **Select:** a native `<select>` with the hidden label "Filter by badge, top pick, path or phase", different from "Show".
- **Keyboard:** native controls only. Tab order: the link, the button, then the toolbar, then the rows in the order shown. Nothing hidden takes focus.
- **Not colour alone:** progress is in numbers; tags are words; done is a checked box and a line-through.
- **Targets:** the button and the select are 44 px; tick cells 44 by 44; the text link follows WCAG 2.5.8 (one line, passes by spacing).
- **Reduced motion:** only the bars' width transition moves, under `motion-safe`.
- **Reflow and zoom:** 320 px and 200% text without sideways scrolling (16.8).

### 16.11 Copy

All in section 8, "Courses & badges copy", v0.19 rows: the path card, the path view, the length notes, cr29's why line, the filter label and option, the Anthropic card's sub line, the small print and the switch announcement.

### 16.12 Questions for the lead (settled 2026-12-11)

All four settled before merge: 1 to 3 were built as recommended; 4 is kept as recommended.

1. **Skeleton:** the lead card's part blocks are two columns at every width (16.7), so the toolbar doesn't jump on a phone when the card arrives. Built.
2. **The path view's sub line** "Build first, then Deliver. All courses brings back every course by provider." uses "All courses" (the filter option's name) as the subject of a sentence, which reads oddly, and the path card's button says "Show all courses". Recommended: "Build first, then Deliver. Use Show all courses to see every course by provider." Polish.
3. **Part headings as list items.** The `h3`s are `<li>`s in the rows' list, so the list reads as 13 items, not 11. Recommended: `role="none"` on those two `<li>`s (their `h3`s stay in the heading list), so the list announces "11 items". Polish.
4. **"About 9.5 h" in the card's sub line** comes from the same search results as cr31's "about 40 min", which the row credits to third-party accounts. The sub line states it without a source; the small print below the cards says the path's facts come from search results. Recommended: keep it (it's "about", and the small print covers it). Alternative: drop the hours from the sub line until the path page is read.

## 17. Short roadmap task titles (M15, v0.20)

The plan: the M15 row of `PLAN.md` (short titles approved by the owner on 2026-12-14). Written from the code as read on 2026-12-14 (`content/types.ts`, `lib/views.ts` `roadmapView` and `rowSearchText`, `components/ItemRow.tsx`, `components/row/RowShell.tsx` and `TickBox.tsx`, `lib/summary.ts`, `lib/ids.ts`, `lib/content-items.ts`, `lib/content-tasks.ts`, `lib/notifications.ts`, the tracker's `itemHTML` and `renderRoadmap`). No migration, no new tokens, no new icons, no new copy, no new route.

A roadmap task becomes `[title, tag, description?]`. 14 tasks get a short title (listed in the plan); each one's current text moves, word for word, into its description. The other tasks have no description and look exactly as today.

### 17.1 Decisions at a glance

| Topic | Decision |
|---|---|
| Where the description shows | Only in the roadmap task row: in the app (`/roadmap`) and in the tracker artifact's Roadmap tab |
| Full or clamped | **In full**, never clamped, no "Show more" (17.2) |
| Order in the text column | Title, tag line, **description**, core hint, then the failure lines (17.2) |
| Everywhere else | **Title only** (17.3). The short title is now also what every control's accessible name and the soft-lock Dialog use |
| Search | The Roadmap page's search (and the tracker's) matches description words; the match is always visible because the description always shows. The Weekly plan's picker searches titles only (17.3) |
| Screen readers | The tick box keeps "Mark done: {short title}" as its name and is **described** by the description (17.5) |

### 17.2 The roadmap task row

```
390 px (text column about 292 px)                 1280 px: the same order; the description
+----------------------------------------------+   stops at 34em (about 442 px, about 70
| [ ]  NexusRAG one-page design doc            |   characters a line); the action cell sits
| 44px FDE craft                               |   in column 3
|      Write the NexusRAG one-page design doc: |   small, muted, 4 px above
|      start with a use-case qualification     |
|      check (clear user and pain, data        |
|      available, cost of a wrong answer, …    |   (all of it, about 8 lines here)
|      …). Rehearse it as a mock discovery     |
|      call                                    |
|      Finish the core resources first (1 of   |   core hint, as today (only while it applies)
|      3 done)                                 |
|      [ Add note ] [ In progress ] [ ☆ ]      |   action cell below md, as today
|      › Learning resources  2/9               |
|        [====------------]                    |
+----------------------------------------------+
```

- **Element:** a `<p>` in the text column, after the tag line (`meta`) and before `CoreHint`: `type-small mt-1 max-w-[34em] text-muted`, the classes of the why line plus 4 px above it, so the short tag stays attached to the title and the paragraph reads as its own block. Its `id` comes from `useId` (the `hintId` pattern in `RowShell`), never from the item id, because hidden pages can stay mounted.
- **Shown in full.** Measured from the content: the longest (l2-6) is 375 characters; the next is 165 (l4-12); the other twelve are 82 to 139. In `small` type (13 px, about 6.2 px a character) that is, for l2-6, about 11 lines (about 207 px) at 320 px, 8 lines at 390 px, 6 lines at 768 px and 1280 px; l4-12 is 5 lines at 320 px and 3 at 1280 px; the rest 2 to 4 lines at 320 px. The l2-6 row at 320 px is about 400 px tall with its resource toggle, under half of an 844 px screen. A clamp would hide the actual instructions behind a "Show more" button, add a tab stop and a state to remember in 14 rows, and make search match text that isn't on screen. Not worth it at these lengths.
- **Done rows:** the title gets its line-through and `muted` as today; the description stays as it is (`muted`, no line-through, like meta and why lines). Not hidden: the learner may want to check what the task asked for.
- **Rows without a description** are unchanged: no empty element, no extra space.
- **Search:** the description joins `rowSearchText` (after the why line). The Toolbar's "{n} items shown" and the EmptyState are unchanged.
- **The NotePreview and the NoteEditor** stay under the text column as today, so they follow the description.
- **States:** default as drawn; hover and focus: none of its own (it is plain text; the tick box keeps its ring); disabled (signed out, offline): the description still shows, it is content; loading: `ListSkeleton` unchanged (no description block in the skeleton); error and empty: none of its own; a failed tick's line and Try again follow the description and core hint, as today.

### 17.3 Other places a roadmap task title appears

All show the **short title only**. The short titles were chosen to stand alone, and these places have no room for a paragraph.

| Place | Code | Shows |
|---|---|---|
| Home, "Up next this phase" | `lib/summary.ts` (`phase.tasks[j][0]`), `components/home.tsx` | Title only, with " · In progress" as today |
| Home, "Starred" card; Insights, "In progress" card; notifications ("…for {task}") | `lib/ids.ts` (`t[0]`), `lib/notifications.ts` (`taskTitle`) | Title only |
| Weekly plan: entries, the This week card, the Plan something picker and its search | `lib/ids.ts`, `lib/plan-view.ts` `matchesPick` | Title only; the picker matches title and place line only (question 1) |
| Learning log: the linked-item picker (a select) and linked items | `lib/ids.ts`, `lib/log-view.ts` `pickerPlace` | Title only |
| A learning resource's place line, wherever it shows ("Phase 2 · {task title}" on Home, Insights, the plan, the log picker's "{task title}: {resource title}") | `lib/ids.ts` | The short title (the gain: these lines no longer carry 375 characters) |
| Admin Content: the task picker ("2.3 · {title}") and its context line; the fixed task label | `lib/content-tasks.ts`, `lib/content-items.ts`, `lib/content-view.ts` | Title only |
| Suggestions: the task select and "Suggest a resource for this task, {title}" | `lib/content-tasks.ts` `suggestTaskGroups`, `components/ItemRow.tsx` | Title only |
| Soft-lock Dialog "Mark “{title}” done?"; names of the tick box, note fields, In progress and star | `TickBox.tsx`, `NoteArea`, `RowMarks.tsx` | Title only (the gain: "Mark done: NexusRAG one-page design doc" in place of 375 characters) |
| Roadmap page search | `lib/views.ts` `rowSearchText` | Matches the description; it is on screen (17.2) |
| Claude export | back end | Carries the description (plan); no UI |

### 17.4 The tracker artifact (`tracker/fde-journey-tracker.html`)

- `PHASES` tasks gain the optional third element; the 14 short titles as in the app.
- `renderRoadmap` passes the description to `itemHTML` as the row's `why` option, so it renders as the existing `<span class="meta why">` inside the row's `<label>`, after the tag's `<span class="meta">`: `display:block`, `.78rem`, `var(--muted)`. Same order as the app: title, tag, description. No new CSS.
- That also puts it in the row's `data-search`, so the tracker's search matches description words.
- Give the span `id="ds-{itemId}"` and the checkbox `aria-describedby="ds-{itemId}"` when there is a description (the tracker renders each id once, so the item id is safe there).
- Accepted as today: the text sits inside the `<label>`, so a tap on the description ticks the box, as it already does on a resource's why line.
- Contrast, computed from the tracker's own colours (`#5a6a64` on `#ffffff`, `#93a39d` on `#151d1a`): 5.71 light, 6.52 dark, the same as the app's `muted` on `surface`.
- The tracker's "Up next this phase" and every other use of the task's title show the short title only.

### 17.5 Accessibility (the checklist, applied)

- **Name and description.** The tick box keeps `aria-label="Mark done: {short title}"`. `aria-describedby` lists the description's `id` first, then the core hint's `id` when the hint shows (`"{descId} {hintId}"`, the visual order). The description is **not** `aria-hidden` (unlike the hint): it is content, so it is read in reading order too. Accepted: a screen reader reads it after the box's name and state on each visit to a described box (14 boxes), and may read it again when browsing past the text. The user can interrupt it; the name stays short.
- **Other controls** (Add note, In progress, star, Suggest a resource) are not described; their names carry the short title.
- **Contrast** (section 2.2; task rows sit on the card `surface`): description `muted` on `surface` **5.71** light, **6.52** dark; title `ink` on `surface` 16.76 and 14.29. No new pair.
- **Reflow and zoom:** wraps at 320 px and at 200% text with no sideways scrolling (ordinary words, no long unbroken strings).
- **Keyboard and focus:** nothing new to reach; the description is not focusable. Tab order unchanged.
- **Not colour alone, targets, reduced motion:** unchanged; nothing moves.

### 17.6 Responsive (320, 390, 768, 1280+; light and dark)

| Width | Text column | l2-6 description | Notes |
|---|---|---|---|
| 320 | About 222 px | About 11 lines | Action cell under the text (ItemRow rule) |
| 390 | About 292 px | About 8 lines | As drawn in 17.2 |
| 768 | About 400 px (action cell in column 3) | About 6 lines | |
| 1280 to 1920 | Capped at 34em (about 442 px) | About 6 lines | The title may use the full column, as today |

Light and dark use existing tokens only. Check in the screen review: the l2-6 and l4-12 rows at 320 and 1280, light and dark, done and not done, with the resource list open, and a Roadmap search for a word only in a description (for example "qualification", which appears nowhere else in the content).

### 17.7 Copy

No new UI strings. The 14 short titles are the plan's approved list; the descriptions are the old titles word for word (content, not copy). Rule for future titles, which the plan's test enforces: a title is at most 80 characters and names the task; instructions go in the description.

### 17.8 Questions for the lead

1. **Picker search.** Some distinctive words leave the title (l4-12 loses "Ollama" and "vLLM"; l2-6 loses "FAA"). The Roadmap search still finds them; the Weekly plan's Plan something picker searches title and place line only, so "Ollama" no longer finds l4-12 there. Recommended: keep it so in M15 (a picker result should show why it matched, and the picker has no room for the description); the "Later" list has the alternative. Polish.

## 18. Lab tag on roadmap tasks (M16, v0.21)

The plan: the M16 row of `PLAN.md`. Written by the lead on 2026-12-15 from the code as read that day (`lib/views.ts` `roadmapView`, `components/row/RowChips.tsx`, `lib/status.ts`, the tracker's `.chip` style and `renderRoadmap`). No migration, no new tokens, no new icons, no new route.

### 18.1 What it is
A roadmap task whose result is something that runs (code, an experiment, an eval run, a deployment) is a **lab**. It shows a **"Lab"** chip. Study topics, documents (design, handover, security note) and career steps have no chip. The 27 lab tasks are listed in the plan row. The data is a `LAB_TASKS` array of task ids in the tracker, next to `RESOURCES`, so a task's id is the only key and ids stay positional and append-only.

### 18.2 The app's roadmap row
- The chip uses the existing row-chip line (`RowChips`, section 4 "row chips"), as the resource rows' "Core" chip does, with the same **outlined tag** variant ("Core" and "New" use it): "lab" is an attribute of the task, not a status.
- Order in the text column: title, tag line, **chip line**, description (section 17), core hint, failure lines. Rows that are not labs keep no chip line.
- Label: **"Lab"**. Search: the row's search text includes "Lab", so searching "lab" lists every lab task (as "Core" does for resources).
- Filtering: v0.21 left it to search. v0.22 adds the "Labs only" page filter (18.5).
- Accessibility: the chip is visible text read in order; no extra `aria-describedby` (the tick box's accessible description stays description, then core hint).

### 18.3 Elsewhere
- **Tracker artifact:** a `<span class="chip">Lab</span>` after the task's tag, in the existing `.chip` style; included in the row's search text.
- Home, Insights, the weekly plan, pickers and notifications: no chip (title only, as in 17.3).
- The Claude export: unchanged.

### 18.4 Copy
- "Lab" (the chip).
- v0.22: "All tasks" and "Labs only" (the Roadmap page filter's options) and "Filter by task type" (its hidden label).
- Future tasks: when adding a roadmap task whose result runs, add its id to `LAB_TASKS`.

### 18.5 "Labs only" filter on the Roadmap (M16b, v0.22)
- The Roadmap's Toolbar gets the page filter: the same optional third select as Courses (section 4, Toolbar; built as `tagFilter`). Options: **"All tasks"** (value "", the default) and **"Labs only"** (value `lab`). Hidden label: **"Filter by task type"**. It is kept in the URL as `?tag=lab`, as on Courses, so reload and Back keep it.
- Matching: a lab task's row carries the tag `lab` (`row.tags`), and so do its learning resources, so a search under "Labs only" still finds a lab task through one of its resources (the task shows with its list open, as without the filter). No other task or resource carries it. The chip itself is unchanged.
- It combines with search and the status filter: "Labs only" with "Not done" lists the labs still to do. As on every page, a ticked lab whose learning resources are not all done still shows, with its list open, because those resources match "Not done".
- Empty: the existing "no match" empty state; "Clear search and filter" also resets this filter to "All tasks".
- Layout: as on Courses. Below `md` the select takes a full row under the search and status; from `md` it sits in the one row at its natural width.
- Phase cards with no lab task hide, as with any filter. Phase 8's card shows only l8-3.
- Tracker artifact: no filter (searching "lab" there lists the labs).

## 19. Item ids on rows (M17, v0.23)

The plan: the M17 row of `PLAN.md`. Why: the owner refers to items in chat with Claude, which uses the ids (`l2-6`, `r1-1-3`); showing them lets the owner quote the exact item. No migration, no new route, no new icon.

### 19.1 Where
- Every **ItemRow**: roadmap tasks (`l…`), learning resources (`r…`, admin-added `xr…`), Scaler classes (`s…`), certification steps (`c…`), project steps (`p…`), career milestones (`k…`), papers and books (`pp…`, `bk…`, admin-added `xp…`, `xb…`), courses (`cr…`).
- Not: the weekly notes (`journal`), Jobs (their ids are long and random), Home, Insights, the weekly plan, pickers, notifications and the tracker artifact.

### 19.2 Look
- The id is the first thing on the row's meta line, in the mono number face (`type-num`), muted, followed by " · " and the meta text: `l2-6 · Planning`. A row with no meta line gets one holding just the id.
- It is a small text button (no border, no fill). Hover and keyboard focus: underline and the usual focus ring. Its hit area is at least 24 by 24 px (WCAG 2.5.8) without changing the line height: 3 px of vertical padding with a matching negative margin, and a 24 px minimum width (no side padding, so the focus ring stays clear of the tick box and the " · ").
- Tapping or clicking it never ticks the row or opens a disclosure.

### 19.3 Copy
- Activating it copies the id to the clipboard (`navigator.clipboard.writeText`). For 2 seconds the button's text reads **"Copied"** (same face), and a polite live region says "Copied l2-6" (one region for the whole signed-in app, not one per row). If the clipboard is unavailable or refuses, it reads **"Couldn't copy"** for 2 seconds instead, and the live region says "Couldn't copy l2-6". Either way it then shows the id again.
- Accessible name: "Copy item id l2-6", unchanged while "Copied" shows. It contains the visible id (WCAG 2.5.3, label in name).
- Read-only mode (another person's view): the copy button works the same; it changes no data.

### 19.4 Search
- Each row's search text includes its id, so typing `l2-6` on a page finds that item. Search is a substring match, so `l4-1` also finds `l4-10` to `l4-12`, and an id can match inside a longer one on the same page (`p1` finds `pp1` and `xp1` on Reading; `r1` finds `cr1` to `cr19` on Courses); that is accepted.

### 19.5 Copy text
- "Copy item id {id}" (accessible name), "Copied", "Couldn't copy", "Copied {id}" (announcement).

## 20. Labs and the resource bar's states (M18, v0.24; labs per subtopic M19, v0.25; collapsible M20, v0.26)

The plan: the lead's M18 and M19 briefs (owner's requests 2026-12-15). A Lab task's resources can all be ticked while its labs were never built; the owner wants to record each hands-on lab on its own, and a task can have several (M19: "several labs per task"). No migration (`progress.item_id` has no check on id shape), no new route, no new token, no new icon.

### 20.1 What it is
- Every Lab task (the 27 in `labTasks`) has **one or more labs**, each its own item, id **`lb{phase}-{task}-{n}`**: n is the lab's 1-based place in its task's list (`lb2-8-1`, `lb2-8-2` for `l2-8`; `lib/ids.ts` `labId`), numbered as resources are (`r{phase}-{task}-{n}`). Lists are append-only: a new lab goes at the end of its task's list. App only, like courses: never in the tracker artifact.
- Retired: the two-part `lb{phase}-{task}` of v0.24 (one Lab row per task). It no longer validates or counts; no saved progress used it.
- Content: `content/labs.ts`, `Record<taskId, { title, url? }[]>`, the source of truth. Every Lab task has at least one lab, every key is a Lab task, titles are non-empty and unique (a unit test checks all three). Links must be https; today only `lb2-5-1` has one ("Lab 01: RAG with Qdrant, answered by Claude or DeepSeek", its repository). No default title.

### 20.2 The Labs group
```
| [ ]  Add Langfuse tracing and a first RAGAS run…  [Add note][In progress][☆] |
|      l2-8 · Evaluation                                                     |
|      [LAB]                                                                 |
|      › Learning resources 2/5 · core 1/2                                   |
|        [==========                    ]                                    |
|      › Labs 1/2                                                            |  closed (the default)
```
```
|      ⌄ Labs 1/2                                                            |  open
|      +-----------------------------------------------------------------+   |
|      | [x] Trace the retrieval prototype in Langfuse  [Add note] [☆]   |   |
|      |     lb2-8-1                                                     |   |
|      |-----------------------------------------------------------------|   |
|      | [ ] First Ragas run: faithfulness, answer…  [Add note][In pr…][☆]|   |
|      |     lb2-8-2                                                     |   |
|      +-----------------------------------------------------------------+   |
```
- After the ResourceList (and after the NoteArea when a task has no resources), a **disclosure** built like the ResourceList (section 4): a `<button type="button" aria-expanded aria-controls>` holding the caret (`aria-hidden`, turns 90° when open) and **"Labs a/b"** (b = the task's labs), in the resource button's look: `small` 600 `accent`, the count in the number face (`muted`, 500), at least 44 px tall, `w-fit`, focus ring with `sm` radius. No progress bar: the count is enough for two or three labs. Once every lab is ticked, the resource list's 14 px check mark (`accent`, `aria-hidden`) follows the count, in one `whitespace-nowrap` unit with it; the count's words ("3 of 3 done") already say it, so the button has no description.
- The body (`hidden` while closed) is a `<ul>` with the resource list box's look (`sunk`, 1 px `line`, `md` radius), straight under the button. The group sits in the text column from `md`, and full width with a 12 px inset below it, as the ResourceList, 4 px higher (`-mt-1`, taking back the ResourceList's bottom margin) so the two 44 px buttons touch without overlapping. It is **not** inside the resource list's disclosure: each opens on its own.
- **Open state** (v0.26): closed by default. Opening or closing it is remembered per task on the device, in `localStorage` under its own key **`fde-open-labs`** (a JSON array of task ids, as `fde-open-res`; app only, never the tracker's key, so `fde-open-res` keeps meaning resource lists). While a search or filter is active and one of the task's labs matches it, the group is open (20.4) until the person closes it, as for the ResourceList. A link to a lab's row (`/roadmap#item-lb2-8-1`, from Home's Starred card, Insights' In progress card, the weekly plan and the learning log, 20.5) opens its group, stores it as open, and scrolls to the row, as a link to a learning resource does (section 11.5); focus doesn't move.
- The button is not a heading: 27 "Labs" headings would crowd the page's outline without saying which task they belong to. Its name, which also labels the list, carries the task's title for screen readers only: "Labs for {task title} 1 of 2 done".
- One ItemRow per lab, in content order, divided by the usual 1 px `line`: tick box, title (a link with "↗" only when the content has a url), the meta line holding just the id (section 19), then the action cell (Add note, In progress, star). Note placeholder: "What did you build? What worked, what broke… Put your repo link in the link field."
- **The count follows a tick at once** (optimistic, as the resource count does) and goes back with the box if the save fails. It shows with the group closed.
- **Separate ticks.** The group sits outside the resource list, so a lab's tick never moves "Learning resources x/y", the bar, the core hint or the soft lock; ticking the task never ticks a lab; ticking a lab never ticks another lab and never asks the soft-lock question. Done style as any row.
- Names: each lab's controls use its own title ("Mark done: Trace the retrieval prototype in Langfuse", "Star: …", "Note for …"). Titles are unique across all labs, so no two controls share a name. The visible title starts the name (WCAG 2.5.3).

### 20.3 Copy
- "Labs" (the disclosure's label) with the count "a/b"; "Labs for {task title}" plus the count's words (the button's and the list's name); each lab's title (its controls, and its name away from the Roadmap).
- Roadmap description: "Learning resources and labs are tracked separately from roadmap progress."

### 20.4 Search and filters
- Search text: id, title, note and link, plus the task's title, so searching `lb2-8-1`, "langfuse" or the task's title finds the lab. Searching `lb2-8` finds all of that task's labs (a substring, 19.4). A match keeps its task shown and, from v0.26, **opens the task's Labs group** while the search is active; it never opens the task's resource list (and a resource's match never opens the Labs group). The search itself stores nothing: clearing it closes the group again unless the person had opened it.
- "Labs only" (18.5) shows every lab. Every lab carries the `lab` tag, so each one matches it directly: under "Labs only" every Labs group opens, as every lab task's resource list already does (their resources carry the tag too); the person can close any of them. Status filters apply to each lab as to any row: under "Not done", a ticked lab hides and an open one stays, keeping its task shown. "Not done" on its own leaves the Labs groups closed (owner's choice, v0.27: it would open nearly every group); with a search or "Labs only" as well, a group whose lab matches opens as above. When the filter leaves none of a task's labs, the whole group hides (button and box), so no empty disclosure is left behind.

### 20.5 Elsewhere, and how it counts
- **Counted with the Roadmap** (`itemKind` "roadmap"), one per lab: Insights' weekly chart, This week and the streak; the admin Users list ("Roadmap N") and its total, which agree with the overview's done-this-week count.
- The chart's kind is **"Roadmap tasks and labs"** (key, table, summaries; "Most were roadmap tasks and labs (5)."). The In progress card's "Roadmap tasks" group and the pickers' "Roadmap tasks" section keep their names.
- **Unchanged:** the Roadmap nav count and "Technical learning" (tasks only), "Learning resources studied", each phase card's "x/y", Home's phase panel and Insights' phase projection (all count `l` or `r` ids by name).
- Home's Starred card, Insights' In progress card ("Roadmap tasks" group), the weekly plan's picker and the learning log's item picker list each lab after its task's resources, in list order, under its own title, place "Roadmap · Phase 2". Links go to `/roadmap#item-lb2-8-1`.
- Download my data: its progress like any item. Claude export: its progress with `labFor` (the task's id).

### 20.6 The resource bar's states by colour
The ResourceList's ProgressBar (section 4) fills in the colour of its state; the empty track is unchanged.

| State | When | Fill | On `sunk` light / dark | On `surface` light / dark | Extra sign |
|---|---|---|---|---|---|
| Not started | nothing ticked | none (no width) | | | "0/5" |
| In progress | some ticked, a core resource still open (or, with no core resources, some left) | `muted` | 4.91 / 5.98 | 5.71 / 6.52 | the counts |
| Core done | every core resource ticked, others left (tasks with core resources only) | `kind-resources` | 3.56 / 4.41 | 4.14 / 4.81 | "· core 3/3" |
| Complete | every resource ticked | `accent` | 4.52 / 8.09 | 5.25 / 8.82 | a 14 px check mark (`accent`, `aria-hidden`) after the counts, inside the "· core x/y" unit when there is one, so it never wraps alone |

- Every fill reaches 3:1 on its track and the card (WCAG 1.4.11). Admin-added `xr…` resources count, as in the bar today. A task whose resources are all core goes from In progress to Complete.
- `kind-resources` is Insights' "Learning resources" colour (10.3); this is its only use outside `/insights`, and it means the same thing.
- **Not colour alone (WCAG 1.4.1):** the counts stay as they are, the check mark marks Complete, and the button is **described** (`aria-describedby`, not its name) by the state in words: "Not started", "In progress", "Core resources done, others left", "All resources done". Its name is unchanged ("Learning resources 4 of 5 done, 3 of 3 core done").
- The colour follows a tick at once (optimistic, with the bar) and goes back with the box if the save fails. Colour changes are instant; only the width animates, `motion-safe`.

## 21. Certifications and badges in the roadmap phases (M21, v0.28)

The plan: the M21 row of `PLAN.md` (owner's request 2026-12-16: "Phases plus Phase 9"). Written from the code as read on 2026-12-16 (`lib/views.ts` `roadmapView`, `certsView`, `courseRow`, `filterEntries`; `lib/filter.ts` `computeVisibility`; `components/LabList.tsx`, `SectionCards.tsx`, `ScrollToHash.tsx`, `useRememberedOpen.ts`; `lib/open-state.ts`; `lib/insights.ts` `targetDateOf`; `lib/marks.ts`; the tracker's `PHASES`, `CERTS`, `renderRoadmap`, `updateSummary`). No migration (ids unchanged; progress is keyed by id), no new token, no new icon, no new route.

**Owner's decisions (2026-12-16).** Job applications come in **two waves**: wave 1, a short targeted list once AIF-C01 and SAA-C03 are passed (about mid-March 2027); wave 2, the full push once AIP-C01 is passed (about May 2027). This replaces the earlier principle "applications never wait for certifications". AIF-C01 is taken by the end of January 2027, in the AWS phase. System design practice goes only in the final block, Phase 9 (not a weekly thread). About 20 to 30 hours a week in total. The 15 Feb readiness review stays as a checkpoint. The group, the flag, the Courses page changes, filters, deep links, accessibility and tests read whatever the data says, so later changes to these values need no design change.

### 21.1 Decisions at a glance
- Each roadmap phase card gets a **"Certifications & badges" group** (app only, like the Labs group): a disclosure, closed by default, remembered per phase on the device. It holds the certifications whose **exam** is in this phase (their steps as rows, same ids `c{n}-{t}`), a **"Prepare here for …"** line for each certification whose **prep** includes this phase (no rows), and the **badge courses** placed in this phase (rows, same ids `cr{n}`), each marked **"Before applying"** or **"Optional"** (21.3).
- **One tick everywhere.** A row in the group is the same item as on Certifications or Courses & badges: ticking it in either place shows on both. Nothing is listed twice on one page: a certification's steps appear only in its exam phase; prep phases get a line, not rows.
- **Counts.** The group's rows never count toward the phase card's "x/y", its chip, Home's phase panel, "Up next", Insights' phase projection, the Roadmap nav count or "Technical learning" (all count `l` ids only, as for labs, 20.5). A tick still counts in its own kind (Certifications, Courses) everywhere it counted before.
- **Data.** `Cert` gets optional `phase` (exam phase, a `Phase.n`) and `prep` (`Phase.n[]`); `Course` gets optional `beforeApplying: true`. Both are set in content only, no id changes. A certification with no `phase` (CCAR-F, AI-103, Google GenAI Leader and, by the owner's choice, NCA-GENL) stays on the Certifications page only.
- **Phase 9 "Certifications, system design and applications"**, 2027-02-16 to 2027-04-30, appended to `PHASES` after Phase 8 in number and dates (ids `l9-1` to `l9-6`). Its own tasks are only things no certification step list already has. The design treats Phase 9 like any other phase; nothing in it is special-cased.

### 21.2 Data (tracker first, then `npm run content:sync`)
- **Phase 9**, appended to `PHASES`: `{n:9, title:"Certifications, system design and applications", start:"2027-02-16", end:"2027-04-30"}`, tasks in this order (`[title, tag, description?]`; every title is at most 80 characters, the longest is l9-2 at 78):

| Id | Title | Tag | Description |
|---|---|---|---|
| l9-1 | Classic system design: scaling, caching, queues, databases and consistency | System design | – |
| l9-2 | AI system design: RAG and agents at scale, evals, monitoring, cost and latency | System design | Go deeper than l8-4: design RAG and agent systems end to end, with evals, monitoring, cost and latency budgets |
| l9-3 | Timed system design mock interviews with written feedback | System design · Interviews | – |
| l9-4 | Wave 1 applications: a short targeted list | Job search | A short targeted list once AIF-C01 and SAA-C03 are passed (about mid-March) |
| l9-5 | Add each new certification and badge to your CV, LinkedIn and portfolio | Career | – |
| l9-6 | Wave 2: the full application push | Job search | The full push once AIP-C01 is passed (about May) |

  None of them is a Lab task (nothing in them runs), so `LAB_TASKS` and `content/labs.ts` don't change and "Labs only" hides Phase 9.
- **Existing items, text only (ids unchanged):**
  - `l8-5` becomes `["Prepare the application kit: target list, CV, LinkedIn and cover note", "Job search"]` (69 characters). The applying itself moves to l9-4 and l9-6. This is a deliberate retitle of the same item: update its title in `tests/unit/baseline-ids.json` in the same pull request, or the baseline test fails ("an id now points at a different title"). Saved progress on `l8-5`, if any, stays with it.
  - Career `k1` "Start job applications" keeps its title; `date` becomes "Wave 1 mid-March 2027; wave 2 May 2027" and `desc` "Wave 1: a short targeted list once AIF-C01 and SAA-C03 are passed and Portfolio v1 is live. Wave 2: the full push once AIP-C01 is passed. Target Junior GenAI Engineer, AI Application Engineer, Backend AI Engineer and FDE roles." The other career items are unchanged.
  - The Career card's sub line, "Apply while learning; don't wait for every certification." (`lib/views.ts:683` `CAREER_SUB`, the tracker's `renderCareer` at line 740, design spec section 5), now contradicts the two waves. Copy rule (section 8): change it in both to **"Apply in two waves: a short list after AIF-C01 and SAA-C03, the full push after AIP-C01."** (confirmed by the owner 2026-12-16).
- `CERTS` entries gain `phase` and `prep` (optional), and a reworded `date`:

| Cert (index, ids) | `phase` (exam) | `prep` | `date` | Countdown (21.6) |
|---|---|---|---|---|
| AIF-C01 (0, `c1-…`) | 6 | – | "By 26 January 2027 (end of the AWS phase)" | 2027-01-26 |
| SAA-C03 (6, `c7-…`) | 9 | [6] | "By 15 March 2027 (Phase 9), then wave 1 of applications" | 2027-03-15 |
| AIP-C01 (2, `c3-…`) | 9 | [6, 7] | "By 30 April 2027 (Phase 9), when timed mocks say ready; then wave 2" | 2027-04-30 (new) |
| NCA-GENL (4, `c5-…`) | – | – | "After AIP-C01, only if time allows" | none (was 2027-03-31) |
| CCAR-F, AI-103, Google GenAI Leader | – | – | unchanged | unchanged (none) |

  Settled 2026-12-16: Phase 6 "AWS cloud and deployment" runs 13 to 26 Jan 2027, so the owner moved AIF-C01 to 26 Jan to match "end of the AWS phase".

- `content/types.ts` `Cert`: `phase?: number; prep?: number[]`, each documented as "a `Phase.n`; the group in 21.3 reads it". `Course`: `beforeApplying?: true`, documented as "one of the badges to earn before applying for jobs (M21); only on `badge: true` courses". The `phase` doc comment loses "1 to 8" (it is any `Phase.n`).
- `content/courses.ts`: `beforeApplying: true` on exactly **cr4, cr5, cr17, cr18, cr20, cr25, cr26, cr27, cr28** (9; all have `badge: true`). `COURSES.md` gets the same list under a "Before applying" heading so the content plan and the code agree (a unit test checks, 21.11).
- `l7-5` "AWS GenAI Professional mock exams and labs" stays a roadmap task as it is (it is a task, not a certification step; ticking it never ticks `c3-3`).
- Any later roadmap task is **appended** to its phase's list (next id), never inserted.
- **Phase order.** Phases render in array order, and "the phase you're in now" picks by date. A unit test checks that phase `n` starts after phase `n − 1` ends, so numbers and dates never disagree (21.11). With Phase 9 after Phase 8 in both, it passes.

### 21.3 The group in a phase card
```
390 px (card 358 wide)                          1280 px (card in the 880 px column)
+------------------------------------------+    +---------------------------------------------------------------+
| Phase 6 · AWS cloud and deployment   [UPCOMING] 0/6                                                          |
| 13 Jan – 26 Jan 2027                                                                                         |
|------------------------------------------|    | ...task rows, their resources and labs, as today...           |
| ...task rows...                          |    |---------------------------------------------------------------|
|------------------------------------------|    | › Certifications & badges 2/4                                 |  closed
| › Certifications & badges 2/4            |    +---------------------------------------------------------------+
+------------------------------------------+
```
```
open
| ⌄ Certifications & badges 2/4                                                    |
| +------------------------------------------------------------------------------+ |
| | AWS Certified AI Practitioner (AIF-C01)                   [IN PROGRESS] 1/3   | |  h3, chip, Count
| | By 26 January 2027 (end of the AWS phase) · Target exam                      | |  small muted
| | [x] Review official exam guide and domains        [Add note][☆]              | |
| |     c1-1                                                                     | |
| | [ ] Complete practice questions and review weak areas [Add note][In pr…][☆]  | |
| |     c1-2                                                                     | |
| | [ ] Pass exam and confirm 50% benefit is available   ...                     | |
| |------------------------------------------------------------------------------| |
| | Prepare here for AWS Solutions Architect – Associate (SAA-C03)               | |  prep line, a link
| |   By 15 March 2027 (Phase 9), then wave 1 of applications                    | |
| | Prepare here for AWS Certified Generative AI Developer – Professional        | |
| |   (AIP-C01)                                                                  | |
| |   By 30 April 2027 (Phase 9), when timed mocks say ready; then wave 2        | |
| |------------------------------------------------------------------------------| |
| | Badges                                                              1/1       | |  h3, Count
| | Before applying: earn these before you apply for jobs. The rest are optional.| |  small muted
| | [x] Claude with Amazon Bedrock ↗                  [Add note][☆]              | |
| |     cr25 · Anthropic · {length}                                              | |
| |     [BEFORE APPLYING]                                                        | |
(a phase with an Optional badge, e.g. Phase 4, lists it after the Before applying ones:)
| | [ ] Design and Build Agentic Systems ↗            ...                        | |
| |     cr6 · OpenAI Academy                                                     | |
| |     [OPTIONAL]                                                               | |
| +------------------------------------------------------------------------------+ |
```
- **Place.** The last thing in the phase card, after the task list, separated from it by the row divider (1 px `line`). It belongs to the phase, not to a task, so it never sits inside a task row.
- **The button.** Built like the Labs button (20.2): `<button type="button" aria-expanded aria-controls>` with the caret (`aria-hidden`, turns 90° when open, `motion-safe`) and **"Certifications & badges"**, then the Count "a/b" (b = the rows in the group: certification steps plus badges). `small` 600 `accent`, count in the number face (`muted`, 500), at least 44 px tall, `w-fit`, focus ring with `sm` radius, left padding 16 px like the card's rows. Once every row is ticked the 14 px check mark (`accent`, `aria-hidden`) follows the count in one `whitespace-nowrap` unit. When the group has lines but no rows (b = 0, for example a person with Certifications switched off and a phase with only prep lines), the button shows no count.
- **The body** (`hidden` while closed): one box with the resource list's look (`sunk`, 1 px `line`, `md` radius), 16 px side margins and 12 px under it inside the card, at every width. Inside, **blocks in this order**, divided by 1 px `line`:
  1. **Each certification whose exam is in this phase**, in rank order (`certsInDisplayOrder`). Head: `h3` the full name (`body-strong`; the trailing "(CODE)" in a `whitespace-nowrap` span, as in Insights, 10.2 F), and on the right the same StatusChip as its Certifications card (`certChip`: priority, "In progress", "Passed") and Count "x/y" of its steps. Under it a `small` `muted` line "{date} · {status}", the Certifications card's sub line word for word. Then a `<ul aria-labelledby={h3 id}>` of its steps as ItemRows: tick box, title, meta line holding just the id (section 19), action cell (Add note, In progress, star). Note placeholder: the task one (as on Certifications).
  2. **Prep lines**, one `<p>` per certification whose `prep` includes this phase, rank order: "Prepare here for " then the certification's full name as a link to `/certs#item-c{n}-1` (its first step on the Certifications page; same tab, no "↗"; ScrollToHash on `/certs` already handles it), then on its own line, `small` `muted`, its `date` text (which names the exam phase). No tick, no count: the steps are ticked in the exam phase or on Certifications. 12 px 16 px padding, link at least 24 px tall (WCAG 2.5.8).
  3. **Badges**, when the phase has any `badge: true` course: `h3` "Badges" (`body-strong`) with Count "x/y" on the right; the line "Before applying: earn these before you apply for jobs. The rest are optional." (`small` `muted`, only when at least one badge here is Before applying; otherwise no line). Then a `<ul aria-labelledby>` of ItemRows, **Before applying first, then Optional, each in list (id) order**: linked title (new tab, "↗"), meta "{id} · {provider} · {length or length note} · {level}" (parts that exist), then one chip: **"Before applying"** or **"Optional"**, both the outlined `tag` variant (an attribute, like Core and Lab). No Badge chip (every row here is a badge), no phase chip (the card says the phase), no top-pick why line (kept on Courses). Note placeholder: the course one.
  4. **Phase 8 only: the before-applying summary**, last, `small`: "Badges to earn before applying: " + the number face "3 of 9" + " · " + the link "See them on Courses & badges" to `/courses?tag=before-applying` (21.5). In Phase 8 because it holds the apply step (`l8-5`) whatever Phase 9 becomes. Counts all 9 wherever they sit; it is not a row and has no tick.
- **No group** in a phase with none of the above (Phase 3). Never an empty disclosure.
- **What each phase holds** (from the data above; for the tests): Phase 1: 6 badges (cr28 Before applying; cr12, cr13, cr14, cr15, cr16 Optional). Phase 2: cr7 (Optional). Phase 3: no group. Phase 4: cr17, cr18, cr20 (Before applying); cr6, cr9, cr19 (Optional). Phase 5: cr10, cr11, cr23 (Optional). Phase 6: AIF-C01 (`c1-1` to `c1-3`); prep lines SAA-C03 then AIP-C01; cr25 (Before applying). Phase 7: prep line AIP-C01; cr5, cr26 (Before applying); cr8 (Optional). Phase 8: cr4, cr27 (Before applying); the before-applying summary. Phase 9: SAA-C03 (`c7-1` to `c7-4`) then AIP-C01 (`c3-1` to `c3-5`), rank order; no badges.
- **Ticks.** Each row's tick is its own; the group's Count and a block's Count follow a tick at once (optimistic, through `ResourceTickContext`, as LabList does) and go back with the box if the save fails. The certification head's chip and the Phase 8 summary follow when the save completes (`revalidatePath("/", "layout")` already refreshes every page). Rows never ask the soft-lock question (they have no learning resources).
- **Section switches.** Certification blocks and prep lines show only while the person's Certifications section is on; Courses & badges has no switch, so badges always show. A group left with nothing hides.
- **Read-only mode** (another person's view): as every row (disabled ticks; the id still copies).
- Done style, failure line and "Saving…" state: as any ItemRow.

### 21.4 Open state, filters and deep links
- **Open state.** Closed by default. Opening or closing is remembered per phase on the device, in `localStorage` under its own key **`fde-open-phase-extras`** (a JSON array of card keys, `["phase-4"]`; app only, never in the tracker). Built with `useRememberedOpen` (`defaults: []`, `revealable: true`).
- **Search.** Each row's search text: its id, title, meta, chip label and note and link, plus, for a certification step, the certification's name and date text (so "AIF-C01" or "Pass exam SAA" finds the step), and for a badge, "Badge" and its provider. A match keeps the phase card shown (the entry's section is the card's key), shows only the matching rows and the blocks that hold them, and **opens the group** while the search is active, as a lab match opens its Labs group (20.4). It never opens a task's resource list or Labs group, and a task's match never opens this group. Clearing the search closes it again unless the person opened it.
- **Status filter.** Rows filter like any row. "Not done" on its own leaves the groups closed (the v0.27 rule for labs: it would open every group); with a search, or any other status (Done, In progress, Starred, With notes), a group with a matching row opens. When the filter leaves none of a group's rows, the whole group hides (button and box). Prep lines and the Phase 8 summary are not rows: they show while their group shows and never make it show.
- **"Labs only"** (`?tag=lab`): group rows don't carry the `lab` tag, so every group hides, and a phase with no lab task hides as today (18.5).
- **Filter model.** Group rows go into `filterEntries` with the card's section and a flag naming the group (for example `extraFor: "phase-4"`, alongside `lab`); `computeVisibility` returns the set of groups to open (for example `openExtras`) with the same "Not done alone" rule as `openLabParents`. No entry has a `parent`, so no task is kept shown by a group match.
- **Deep links.** `/roadmap#item-c1-2` and `/roadmap#item-cr25` open the group that holds the row, store it as open, and scroll to the row; focus doesn't move (as for labs, 20.2). A helper (for example `phaseExtrasOf(id)` next to `labTaskOf` in `lib/content-view.ts`) maps a `c` id to its certification's exam phase and a `cr` id to its course's phase when the course has a badge; anything else, or a certification with no exam phase, returns null and the link only scrolls (to nothing, if the row isn't on the Roadmap).
- **Same id on two pages.** With Cache Components, a hidden `/certs` or `/courses` can stay mounted while `/roadmap` shows, so `item-c1-2` can exist twice in the document. `ScrollToHash` must look for its target **inside its own page** (or take the first match that is rendered, `getClientRects().length > 0`), never the first `getElementById` match. Links elsewhere are unchanged: Home's Starred card, Insights' In progress card, the weekly plan and the learning log keep sending certification steps to `/certs#item-…` and courses to `/courses#item-…`.

### 21.5 Courses & badges page
- **Chip.** A course with `beforeApplying` shows **"Before applying"** (`tag`) right after "Badge" in its chip line: Badge, Before applying, Partner Academy, Claude FDE path, phase. Searchable. No "Optional" chip on this page (it would mark 13 rows with a word that adds nothing here).
- **Fact.** The facts row gains **"Before applying" "3 of 9"** after "Badges earned" ("–" until progress loads, as the others). Facts wrap at 390 px (`flex-wrap`); the order of reading is Done, Badges earned, Before applying, Stated length.
- **Filter option.** The page filter gains **"Before applying"** (`?tag=before-applying`) after "Top picks", so the Phase 8 summary's link and the count have a list to land on. The filter's hidden label becomes "Filter by badge, top pick, path or phase" (unchanged: "badge" covers it). The lead may drop this option; then the summary links to `/courses` and the chip and search do the job.
- `COURSES_DESCRIPTION` is unchanged.

### 21.6 Roadmap page, Home, Insights, weekly plan, exports
- **Roadmap description** (`ROADMAP_DESCRIPTION`, hand-written, a unit test checks it): **"Nine phases from 24 Nov 2026 to 30 Apr 2027. A phase's count covers its tasks only: learning resources, labs, certifications and badges are counted on their own."**
- **Home.** The eyebrow already reads the first and last phase dates (`JOURNEY`), so it becomes "24 Nov 2026 – 30 Apr 2027" by itself. The phase panel, "Up next" and the tiles: tasks only, unchanged; from 16 Feb 2027 the panel shows Phase 9 like any phase. "Technical learning" counts Phase 9's tasks too (owner's choice). "Readiness review" stays 15 Feb 2027 and reads "(passed)" after it (owner's choice: it is a checkpoint). The footer sentence stays.
- **Insights.** Charts count group ticks in their own kind (Certifications, Courses), as today. The current-phase card shows Phase 9 in its dates, and "The roadmap's last phase ended on …" moves to its end date. **Certification countdowns** read the date text (`targetDateOf`), so the new texts change them:
  - Today's parser returns **null** for all three "By {day} {Month} {year}" texts, so the countdowns would vanish. Extend `targetDateOf` to accept a leading "By" and a day-first date as that exact day: "By 26 January 2027 (end of the AWS phase)" → 2027-01-26, "By 15 March 2027 (Phase 9), …" → 2027-03-15, "By 30 April 2027 (Phase 9), …; then wave 2" → 2027-04-30. A day that doesn't exist ("By 31 February 2027") gives null; what follows the date must not extend it (the existing "– February", "or …" rule).
  - AIP-C01 gains a countdown and NCA-GENL ("After AIP-C01, only if time allows") loses its 2027-03-31 one: the owner accepted both.
- **Weekly plan, learning log, pickers.** Unchanged: certification steps stay under "Certifications", courses under "Courses & badges". Phase 9's tasks (l9-1 to l9-6) appear under "Roadmap · Phase 9" by themselves. The admin and suggestion task pickers gain a Phase 9 group by themselves; the admin paper-week picker runs to the new last phase week (it reads `roadmapSpan`).
- **Download my data and the Claude export:** unchanged (no new fields; a step or course ticked on the Roadmap is the same record).

### 21.7 The tracker artifact
Data only; its UI is not redesigned.
- `PHASES` gets Phase 9 and `l8-5`'s new title; `CAREER` gets `k1`'s new date and description; `CERTS` gets `phase`, `prep` and the new `date` texts (its UI ignores the two fields; the Certifications tab shows the new date text in each card's sub line).
- Checked with nine phases: the Roadmap tab renders each phase in a loop; `currentPhase()` and `phaseState()` pick by date, so from Phase 9's start the "now" panel shows it; the summary tiles and tab counts read `LEARNING_IDS`, so "Technical learning" and "Roadmap" grow by Phase 9's tasks (as Phase 8's career tasks already count there). The "Readiness review" countdown and the footer stay on 15 Feb.
- **Two text fixes:** the header eyebrow is hard-coded "AI Engineering &amp; FDE · 24 Nov 2026 → 15 Feb 2027" (`tracker/fde-journey-tracker.html:116`): change it to **"24 Nov 2026 → 30 Apr 2027"**, as the app's Home eyebrow. The Career sub line (line 740) gets the two-wave sentence (21.2).

### 21.8 Responsive (320, 390, 768, 1280+; light and dark)
- 320 and 390: the box spans the card with 16 px margins; certification names wrap between words, the "(CODE)" never breaks; chip and Count stay on the head's first line, the name wraps under them as on Card heads. A row's action cell sits under its text (ItemRow rule). No sideways scroll.
- 768 and up: the same single column (no two-column layout: reading order stays the DOM order, and Phase 9's three certifications stay easy to scan top to bottom). Rows' action cells move to the right as everywhere.
- Dark: `sunk` box, `line` dividers and the `tag` chips as in 2.1; no new pairs.

### 21.9 Contrast (pairs from section 2.2; no new tokens)
`accent` button text on `surface`; `muted` count and lines on `sunk` and `surface`; `ink` titles and the h3s on `sunk`; outlined `tag` chips on `sunk`; `accent` links on `sunk`. All are existing pairs at 4.5:1 or more in both schemes (2.2, 20.6).

### 21.10 Accessibility (the checklist, applied)
- The disclosure is a real `<button>` with `aria-expanded` and `aria-controls`; Enter and Space toggle it; it is not a heading. Its name carries the phase for screen readers only: "Certifications & badges for Phase 6, 2 of 4 done" (visible text starts the name, WCAG 2.5.3; `&` stays in the visible text).
- Each block has a real `h3` (the certification's name, "Badges") under the card's `h2`, and its list is labelled by it, so the many "Mark done: Pass exam" controls (one per certification, as on Certifications today) are told apart by their list's name.
- Chips are visible text read in order; colour is never the only signal (Count words, check mark, chips' words).
- Links: the prep line's link names the certification; "See them on Courses & badges" says where it goes. External course links keep "↗" and "(opens in a new tab)" as on Courses.
- Targets: button 44 px tall; links at least 24 px; ItemRow controls as built. Focus is never moved by a filter, a deep link or a tick. Reduced motion: the caret doesn't animate.

### 21.11 Tests the front-end engineer must satisfy
Unit (Vitest):
1. Content: every `Cert.phase` and every `prep` value names an existing phase; a certification's `prep` never includes its own exam phase and every prep phase comes before the exam phase; the values are exactly those in 21.2 (AIF-C01 6; SAA-C03 9 with [6]; AIP-C01 9 with [6, 7]); certifications without `phase` are exactly CCAR-F, AI-103, NCA-GENL and Google GenAI Leader.
2. Content: phases are in date order (phase n starts after phase n − 1 ends, no overlap); `task-titles.test.ts` counts become `[7, 8, 8, 12, 6, 6, 6, 5, 6]` and 64 tasks, and Phase 9's titles, tags and descriptions match 21.2 word for word; no title over 80 characters (as today).
3. Courses: `beforeApplying` is set on exactly the 9 ids above, only on `badge: true` courses, and `COURSES.md` lists the same 9.
4. `roadmapView`: each card's `done` and `rows.length` are unchanged by the group (tasks only); every phase holds exactly what 21.3 "What each phase holds" lists, in that order (for example Phase 4: cr17, cr18, cr20, cr6, cr9, cr19 and no certification; Phase 6: `c1-1` to `c1-3`, prep lines SAA-C03 then AIP-C01, cr25; Phase 9: `c7-…` then `c3-…`, no badges); Phase 3 has no group; Phase 8 has the summary "x of 9"; with Certifications off, no certification block or prep line anywhere.
5. No id appears twice on the Roadmap (tasks, resources, labs, group rows).
6. `filterEntries` / `computeVisibility`: a group-row match opens only its group and keeps its card; "Not done" alone opens none; "Done" alone opens a group with a done row; "Labs only" leaves no group row; no group entry keeps a task shown.
7. `targetDateOf`: "By 26 January 2027 (end of the AWS phase)" → "2027-01-26"; "By 15 March 2027 (Phase 9), then wave 1 of applications" → "2027-03-15"; "By 30 April 2027 (Phase 9), when timed mocks say ready; then wave 2" → "2027-04-30"; "By 31 February 2027" → null; "After AIP-C01, only if time allows" → null; existing cases unchanged. Insights' certification card shows the three countdowns and none for NCA-GENL.
8. The deep-link helper: `c1-2` → "phase-6"; `c7-1` → "phase-9"; `cr25` → "phase-6"; `cr17` → "phase-4"; `cr1` (no badge) → null; `c5-1` (NCA-GENL, no exam phase) → null.
9. Ids: the baseline test passes with exactly one deliberate change, `l8-5`'s title in `baseline-ids.json`; nothing removed or moved; `l9-1` to `l9-6` are appended; the tracker parity test passes after `content:sync` (it passes `phase` and `prep` through).
10. Page copy: `ROADMAP_DESCRIPTION` is the 21.6 sentence and matches the phase count and dates (replace the `toHaveLength(8)` / `phases[7]` checks in `small-helpers.test.ts:109-113` with nine phases and the last phase's end); `READINESS_REVIEW` equals Phase 8's end, not the last phase's; `CAREER_SUB` is the two-wave sentence.

End to end (Playwright, 390 and 1280, made-up data):
1. Phase 6's group is closed on first visit; opening it with the keyboard shows the AIF-C01 block, the two prep lines and cr25; it stays open after a reload; closing it stays closed.
2. Ticking `c1-1` in the group ticks it on `/certs`, and unticking it there unticks it on the Roadmap; same for `cr25` with `/courses`. The phase card's count doesn't move; the group's Count does at once.
3. A failed save puts the box back, reverts the group's Count and shows the row's failure line.
4. Search "AIF-C01" opens only Phase 6's group and shows only its certification block; clearing the search closes it. "Not done" alone leaves groups closed. "Labs only" hides every group.
5. `/roadmap#item-c1-2` and `/roadmap#item-cr25` open their group and scroll the row into view, also after first visiting `/certs` and `/courses` in the same tab (the hidden-page duplicate id).
6. Phase 6's prep line goes to `/certs` and scrolls to SAA-C03's first step.
7. Courses: cr25 shows "Before applying"; the fact reads "0 of 9" for a new user; `?tag=before-applying` lists exactly the 9 and survives a reload.
8. Phase 9 shows its six tasks and its group (SAA-C03, then AIP-C01); "Labs only" hides Phase 9.
9. Screens at 320, 390 and 1280, light and dark, with no sideways scroll; existing filter and lab tests still pass (update any search whose term now also matches a group row).

### 21.12 Settled questions, and one note
Settled by the owner on 2026-12-16: Phase 9's title, dates and tasks; two waves of applications; the exam and prep phases and the date texts (21.2); AIP-C01 gaining a countdown and NCA-GENL losing one; Home's "Readiness review" stays 15 Feb 2027 and reads "(passed)" after it; "Technical learning" counts Phase 9's tasks. The lead accepted the before-applying summary in Phase 8, the Courses option `?tag=before-applying`, and `ScrollToHash` looking only inside its own page.

Settled (owner, 2026-12-16): AIF-C01's text is "By 26 January 2027 (end of the AWS phase)", the last day of Phase 6, and the Career sub line is the proposed two-waves sentence.

### 21.13 Places that assume eight phases (fix list for the engineer)
Change:
- `web/content/page-copy.ts:5`: `ROADMAP_DESCRIPTION` "Eight phases from 24 Nov 2026 to 15 Feb 2027 …" → the 21.6 sentence.
- `web/content/types.ts:162`: the `Course.phase` comment "Phase.n, 1 to 8" → any `Phase.n`.
- `web/tests/unit/small-helpers.test.ts:109-113`: `toHaveLength(8)`, `phases[7]`, and "the last phase ends on `READINESS_REVIEW`" → nine phases, the last phase's end, and Phase 8's end equals `READINESS_REVIEW`.
- `web/tests/unit/task-titles.test.ts:59-61`: counts `[7, 8, 8, 12, 6, 6, 6, 5]` and 58 → `[7, 8, 8, 12, 6, 6, 6, 5, 6]` and 64.
- `web/tests/unit/baseline-ids.json:60`: `l8-5`'s title (deliberate retitle, 21.2).
- `web/lib/insights.ts:330`: `targetDateOf` doesn't read "By {day} {Month} {year}" (21.6).
- `web/lib/views.ts:683`: `CAREER_SUB` (21.2).
- `tracker/fde-journey-tracker.html:116` (eyebrow) and `:740` (Career sub line) (21.7).
- This spec, section 5: Home's eyebrow example "24 Nov 2026 – 15 Feb 2027", the Roadmap description and "Eight phase Cards", and the Career sub line; section 10.2's example "The roadmap's last phase ended on 15 Feb 2027." and 11.4's "roadmap's last week (Mon 15 Feb 2027)" now read 30 Apr 2027 and Mon 26 Apr 2027.

Adapt by themselves (check, no code change): `web/app/(app)/page.tsx:31` (`JOURNEY`), `web/lib/content-tasks.ts:43` (`roadmapSpan`: the admin paper-week picker runs to Mon 26 Apr 2027), `web/lib/insights-view.ts:540` (`outsideRoadmap`), `web/lib/status.ts:57` (`pickCurrentPhase`, needs phases in date order: test 2), `web/lib/content-tasks.ts` and `lib/content-items.ts:250` (admin and suggestion task pickers gain a Phase 9 group), `web/lib/marks.ts` (pickers and cards gain "Roadmap · Phase 9"), the tracker's `currentPhase()`, `phaseState()` and summary tiles.

Still pass, worth a look: `web/tests/e2e/filter.spec.ts:38`, `web/tests/e2e/lab-tag.spec.ts:89-90`, `web/tests/unit/labs.test.ts:148` (Phase 8 under "Labs only"; Phase 9 hides), `web/tests/unit/courses.test.ts:340` (no course is in Phase 9, so no new filter option or short name), `web/tests/e2e/saving.spec.ts:36` and `stars.spec.ts:47` (use the unchanged title "Start job applications").

## 22. Collapsible phases and a sticky toolbar on the Roadmap (M22, v0.29)

The plan: the M22 row of `PLAN.md`. The owner asked on 2026-12-17 (with a desktop screenshot of `/roadmap` in dark mode): "Could you make each phase collapsible so it's become easier to go from one phase to another, and a master button up from where we can collapse all the section. And I think it will be better if we fix the search field and filter section, so it get fixed, and you can scroll through the phases section." Written from the code as read on 2026-12-17: `app/(app)/roadmap/page.tsx`, `app/(app)/layout.tsx`, `components/SectionCards.tsx`, `CollapsibleCard.tsx`, `Card.tsx`, `PhaseExtrasDisclosure.tsx`, `ScrollToHash.tsx`, `useRememberedOpen.ts`, `useStoredList.ts`, `components/filter/Toolbar.tsx` and `Filtered.tsx`, `lib/open-state.ts`, `lib/filter.ts` (`computeVisibility`), `lib/status.ts` (`pickCurrentPhase`, `phaseChip`), `lib/content-view.ts` (`resourceTaskOf`, `labTaskOf`), `app/globals.css`.

No migration, no new ids, no new route, no new token, no new icon. Counts, chips, the readiness review, Home, Insights, the exports and the tracker artifact are unchanged.

### 22.1 Decisions at a glance
- **Each phase card is a disclosure** built like the Scaler module card (section 4, CollapsibleCard): the head (caret, "Phase {n} · {title}", dates, StatusChip, Count, and a small progress bar, 22.2) always shows; the body (task rows, their resource lists and Labs groups, the "Certifications & badges" group) shows only when open.
- **Remembered per phase on the device**, in `localStorage` under its own key **`fde-open-phases`** (22.3). App only; never in the tracker.
- **First visit** (nothing stored): **only the current phase is open**, the rest closed. Owner's decision, 2026-12-17.
- **A master button, "Collapse all" / "Expand all"**, in the toolbar. It changes the phase cards only, never the inner groups, and is written to storage (22.5).
- **The toolbar is sticky**: search, "Show" (All items…), "Filter by task type" (All tasks / Labs only) and the master button stay at the top of the screen while the phases scroll, at phone and desktop widths (22.4). Not sticky below 360 px wide or on short screens (phone landscape), where it would cover too much of the list.
- **Search and filters** open the phases that hold a match without storing anything; "Not done" on its own opens none (22.3, the v0.27 rule for labs and 21.4 for the phase groups).
- **Deep links** open the phase first, then any inner group, then scroll, landing under the sticky bar (22.6).

Lead's defaults, which the owner can change (22.14): remembered per device; the filter rules; Collapse all writes to storage and leaves inner groups alone; not sticky below 360 px or on short screens; the progress bar in the head.

### 22.2 The phase card as a disclosure
```
390 px, scrolled, the bar stuck at the top (113 px)       1280 px, scrolled (bar 69 px)
+--------------------------------------------+            +-----------+---------------------------------------------------------------------+
| [ Search tasks…            ] [All items  v]|  row 1     | sidebar   | [ Search tasks…                      ] [All items v] [All tasks v] [Collapse all] |
| [All tasks                v] [Collapse all]|  row 2     | (fixed)   |---------------------------------------------------------------------|  1 px line
|--------------------------------------------|  1 px line |           | +-----------------------------------------------------------------+ |
| +----------------------------------------+ |            |           | | › Phase 1 · Foundations                 [COMPLETE] 7/7 [======] | |  closed
| | › Phase 1 · Foundations                | |  closed    |           | |   {start} – {end}                                               | |
| |   {start} – {end}                      | |            |           | +-----------------------------------------------------------------+ |
| |   [COMPLETE] 7/7 [======]              | |            |           | +-----------------------------------------------------------------+ |
| +----------------------------------------+ |            |           | | ⌄ Phase 3 · {title}                    [THIS PHASE] 1/4 [=     ] | |  open
| +----------------------------------------+ |            |           | |   {start} – {end}                                               | |
| | ⌄ Phase 3 · {title}                    | |  open      |           | |-----------------------------------------------------------------| |
| |   {start} – {end}                      | |            |           | | [ ] {task title}                          [Add note][In pr…][☆] | |
| |   [THIS PHASE] 1/4 [=     ]            | |            |           | |     l3-1 · {tag}                                                | |
| |----------------------------------------| |            |           | |     › Learning resources 4/4 ✓                                  | |
| | [ ] {task title}                       | |            |           | |     ...                                                         | |
| |     l3-1 · {tag}                       | |            |           | +-----------------------------------------------------------------+ |
+--------------------------------------------+            +-----------+---------------------------------------------------------------------+
  bottom bar (fixed, unchanged)
```
- **Markup.** The CollapsibleCard pattern exactly (section 4): `<section aria-labelledby={titleId}>` holding the `.card-head` (`relative`, at least 56 px tall), whose `h2` holds `<button type="button" aria-expanded aria-controls={bodyId}>` with the Caret (`aria-hidden`, `muted`, turns 90° when open, `motion-safe`) and the title in `<span id={titleId}>`. The button's `::after` stretches over the whole head, so the whole head is the target (chip, count and bar included; none of them is interactive). Never `<details>`/`<summary>` (it flattens the heading for some screen readers). The body is `<div id={bodyId} hidden={!open}>`: the ItemList and, when the phase has one, the "Certifications & badges" group, in today's order. The `FilterSection` wrapper stays, so a card with no match still hides whole.
- **Suggested build:** generalise `CollapsibleCard` to take the open-state inputs (`storageKey`, `member`, `defaults`, `matchInside`, `asNumbers`) instead of `moduleNumber` / `currentModule`; `ModuleCard` passes the Scaler values, so Scaler doesn't change.
- **Head content**, left to right: title block (caret and title, then the date sub line in `type-num` `muted`, as today), then the chip-and-count group (`whitespace-nowrap`, never splits; wraps under the title block when there's no room, as on every Card head).
- **Progress cue:** a ProgressBar (section 4, `aria-hidden`, 6 px, `accent` fill on the `sunk` track, width `motion-safe` only) **64 px wide, after the Count, inside the same nowrap group**, vertically centred. Fill = tasks done / tasks (the card's own Count, `l` ids only), not rounded. It shows open and closed, so the head never changes height on toggle. Because it lives in the chip group, the bars line up: at the right edge on desktop, at the left under the title on phones. It adds no height (the group already takes its own line below about 560 px of card width). Fill colour is always `accent`; the chip already says Complete, This phase, Behind or Upcoming.
- **Focus:** the head draws the ring (`.card-head:has(button:focus-visible)`: 2 px `accent`, 2 px offset, `lg` radius); the button draws none (already in `globals.css`).
- **Name and description.** Name: the title only, "Phase 3 · {title}" (state from `aria-expanded`), as for modules. New for phases: `aria-describedby` on the button pointing at the date line and the chip-and-count group, so tabbing through closed phases tells their progress: "Phase 1 · Foundations, button, collapsed, {dates}, Complete, 7 of 7 done". The Count's visible "7/7" stays `aria-hidden` and its hidden words are read, as today.
- **Done style, read-only mode, failure lines:** unchanged inside the body. A closed phase's head works in read-only mode (opening is local, not a save).
- **Find in page.** The browser's find (Ctrl+F) won't find text in a closed phase: `hidden="until-found"` would allow it, but React 19.3 in this repo doesn't render that value (checked: no support in `react-dom`), so it isn't specified. The page's own search opens matching phases (22.3). Under Later.

### 22.3 Open state
- **Key** `fde-open-phases` (`OPEN_PHASES_KEY` in `lib/open-state.ts`, documented like its neighbours): a JSON array of card keys, `["phase-3", "phase-6"]`, strings (not numbers), parsed with `parseStoredList`. Values that aren't a phase are ignored. Separate from `fde-open-phase-extras` (the groups inside phases), `fde-open-res` and `fde-open-labs`, which keep their meanings.
- **Default with nothing stored** (owner's decision 2026-12-17: current phase only): the phase from `pickCurrentPhase` (`lib/status.ts`, the same one Home's phase panel shows), and no other.
  - During the roadmap: the phase whose dates contain today (the person's today in their time zone, as the "This phase" chip).
  - Before it starts (before 24 Nov 2026): Phase 1.
  - After it ends (after 30 Apr 2027): the first phase not complete, else Phase 9.
  - Computed **on the server** with the person's today and passed in as `defaults` (`["phase-3"]`), so the server and the first browser render agree.
  - **Fixed for the page view.** The default is taken when the page mounts and not recomputed after a tick (nor at midnight: in a page kept open across a phase change, the new phase opens by itself only after a reload). After 30 Apr 2027 the default depends on completion, so a tick that completes the open phase would otherwise close it under the person's thumb.
- **Once anything is stored, the stored list wins**, including `[]` (all closed). Any click on a head, a reveal (22.6) and the master button (22.5) write it. Built with `withMember(stored ?? defaults, member, open)`, so the first click keeps the default phase's state. When a new phase starts and something is stored, the new current phase is opened once, the first time each device sees it as current: it is added to the stored list, and the phase already auto-opened is remembered under a second key (`fde-open-phases-auto`), so closing it again sticks and the owner's other choices are left alone (lead's choice, 22.14 question 2).
- **Search and filters** (follows 20.4 and 21.4). While a search or filter is active, a phase holding a shown row (a task, or a task kept shown by its resource or lab, or a row of its "Certifications & badges" group) **shows open without writing storage**. Clearing the search or filter returns every phase to its stored (or default) state.

| Active filter | Phases with a match open? |
|---|---|
| A search (any text), with or without a status or tag | Yes |
| "Labs only" (`?tag=lab`), with or without a status | Yes (every phase with a Lab task; others hide as today) |
| Done, In progress, Starred or With notes, alone | Yes |
| **"Not done" alone** | **No**: phases keep their stored state. It would open nearly every phase (the v0.27 rule). Cards with no match still hide. |
| None | No: stored state |

  - Model: `computeVisibility` gains `openSections` (the cards to show open: `sections` under the rule above, else empty), using the same "Not done alone" test (`labsOpen`) as `openLabParents` and `openExtras`. The phase's `matchInside` is `visibility.openSections.has(card.key)`. Scaler keeps `sections.has` (modules open under "Not done" as today).
  - A click on a head under a filter is the person's choice until the filter changes and is stored (the existing `choice` keyed by the filter key, as every remembered disclosure).
  - Inner groups follow their own rules, unchanged: a resource list opens for a matching resource (also under "Not done"), a Labs group and a phase group for a matching row (not under "Not done" alone).

### 22.4 The sticky toolbar
**Where it sits.** Phones have no top bar (section 3.1), so the toolbar sticks to the top edge of the screen and the list scrolls between it and the fixed bottom bar. On desktop it sticks to the top of the window inside the 960 px content column, right of the fixed sidebar. It never overlaps the sidebar or the bottom bar.

**Build.** CSS only, no script: the Toolbar's root (on the Roadmap; for example a `sticky` prop) gets `position: sticky; top: 0; z-index: 10`. In the DOM it is a direct child of the page column (Suspense and FilterProvider add no element), so it stays stuck for the whole list. No ancestor may get `overflow: hidden | auto | scroll` (it would break sticky); `overflow-x: clip` would be fine.
- **Background and border:** `page` background, solid (cards must not show through), and a 1 px `line` bottom border, always on, so at rest it reads as the toolbar's divider. Same column width as the cards, no bleed. No shadow and no "stuck" style change (that would need script and motion).
- **Padding:** 8 px top and bottom below `lg`, 12 px from `lg`, with an equal negative top margin (`-mt-2`, `lg:-mt-3`) so at rest the controls sit exactly where they do today.
- **Z-order:** 10, above row parts that set their own (the Switch input sets 1), below the sidebar (20), the More sheet's scrim (30), the sheet and bottom bar (40) and the skip link (50). Dialogs use the top layer.
- **Safe area:** the app doesn't draw under the status bar today (no translucent status-bar style), so `env(safe-area-inset-top)` is 0 in Safari and in the Home Screen app, and `top: 0` is right. If that ever changes, use `top: env(safe-area-inset-top)` with a `page`-coloured band above.
- **What stays in the flow:** the page header, the description and the banners (offline, save failed, read-only) scroll away above it as today. A failed tick still shows its row's failure line. A sticky banner is under Later.

**Layout and height by width** (controls are 44 px; gap 8 px):

| Width | Rows | Sticky | Height (padding + rows + border) |
|---|---|---|---|
| 320 | Search (full row) / Show + Filter by task type / master button (natural width, left) | **No** (three rows, about 165 px, would be 30 to 35% of the list area) | – |
| 360 to 767 (390 phones) | Search + Show / Filter by task type (grows) + master button (the break is forced: when sticky, search gets `max-md:flex-[1_1_calc(100%-160px)]`, so from about 617 px the four controls still don't share one row) | Yes | 8 + 44 + 8 + 44 + 8 + 1 = **113 px** |
| 768 to 1023 | One row: search (grows), Show, Filter by task type, master button | Yes | 8 + 44 + 8 + 1 = **61 px** |
| 1024 and up (1280) | One row, as above | Yes | 12 + 44 + 12 + 1 = **69 px** |
| Short screens (`short` variant: below 1024 px and at most 500 px tall, e.g. 844×390) | One row | **No** (61 of about 340 px) | – |

- Flex rules (one `flex-wrap` container, DOM order = visual order = focus order: search, Show, Filter by task type, master button): search `flex: 1 1 180px`; Show `flex: none` (natural width, about 136 px); Filter by task type **`flex: 1 1 120px` below `md`** (today it is `basis-full`), `md:flex-none md:basis-auto`; master button `flex: none`. Check at 390: row 1 is 180 + 8 + 136 = 324 of 358 px, and the filter's 120 px basis no longer fits, so it wraps; row 2 is 120 + 8 + about 125 = 253, so filter and button share it and the filter grows. At 360: 324 of 328 px, the same two rows. At 320: three rows as in the table. From 768: about 180 + 136 + 115 + 125 + 24 = 580 of 720 px, one row.
- **On a phone, nothing collapses or hides while scrolling.** A hide-on-scroll bar would move under the thumb, need script and motion, and the owner asked for it to stay fixed. At 390 the bar is the same two rows the toolbar already has today, now with the button in the second row: no taller than now. On a 390×844 phone in Safari, about 560 to 650 px sit between the bar and the bottom bar, depending on Safari's own bars. The sticky bar keeps 113 px of that; about 450 to 540 px stay for the list (four or five closed phase heads, or about five task rows).
- **Nothing hides under it** (WCAG 2.4.11): while it is sticky, `html` gets `scroll-padding-top` = bar height + 8 px: **121 px** below `md`, **69 px** from `md`, **77 px** from `lg`. Use the same media conditions as sticky (none below 360 px or on short screens). Scope it with `html:has([data-sticky-toolbar])`. A Roadmap kept hidden by Cache Components still matches, which only adds harmless top room when tabbing on another page. `scroll-padding` covers Tab, `#item-…` on a full load and `scrollIntoView` (ScrollToHash already uses `block: "start"`). The existing `scroll-padding-bottom` for the bottom bar stays.
- **As built (M22):** the bar's own controls get `scroll-margin-top: calc(-1 * var(--sticky-toolbar-room))` (and a matching bottom margin), or focusing them while the bar is stuck would scroll the page up by hundreds of pixels; the sticky rules are plain CSS in `globals.css` (one media list, `(width >= 22.5rem) and (height > 500px), (width >= 64rem)`), because Tailwind's `@custom-variant` drops the second query of a list. Known Chrome limit: a text field's caret reveal ignores `scroll-margin`, so Shift+Tab or `focus()` into the search field while scrolled deep still scrolls the page up (a mouse click doesn't). Putting the room on the targets instead of `html` was tried and rejected: Shift+Tab into a row's note field then left it hidden under the bar.
- **Loading:** `ListSkeleton`'s toolbar block should match the new height: two 44 px rows with an 8 px gap below `md`, one row from `md`. Otherwise the first phase head jumps 52 px when the content streams in. The skeleton isn't sticky.
- Other pages' toolbars are unchanged (sticky elsewhere is under Later).

### 22.5 Collapse all / Expand all
- **Look:** secondary Button (section 4: 44 px, `surface`, 1 px `line-strong` border, `ink`, `body-strong`, padding 0 16 px, `md` radius, hover `hover`), no icon, last in the toolbar.
- **Label:** **"Collapse all"** when at least one phase shown on the page is open (after the filter and the stored, default or forced state), else **"Expand all"**. Both labels are rendered in one grid cell, with the inactive one `invisible` and `aria-hidden`, so the button is always as wide as "Collapse all". The search field never changes width when the label flips, which can happen right after hydration (22.7).
- **Accessible name:** the visible label plus a visually hidden " phases": **"Collapse all phases"** / **"Expand all phases"** (visible text starts the name, WCAG 2.5.3). Not a toggle: no `aria-pressed` (the label names the action). No `aria-controls` (nine regions; the status line below says what happened).
- **Action:**
  - Collapse all: every phase card closes, including ones open because of a search or filter. Stored list becomes `[]`.
  - Expand all: every phase opens. Stored list becomes all nine keys in phase order.
  - Under a search or filter, the action holds until the filter changes (the same per-filter-key choice as a head click), then 22.3 applies again over the new stored list.
  - **Inner groups are untouched**: `fde-open-res`, `fde-open-labs` and `fde-open-phase-extras` don't change, so a reopened phase shows its resource lists and groups as they were.
- **Disabled** (native `disabled`, shared look) when the filter shows no phase (the EmptyState is showing). Label "Expand all".
- **Focus** stays on the button. A polite, visually hidden status line in the toolbar (next to the "{n} items shown" region) says **"All phases collapsed."** or **"All phases expanded."** once per click (the button's own text change is often not read).
- **Scroll anchor.** Collapsing or expanding nine cards can move the page by thousands of pixels; browser scroll anchoring isn't reliable here (Safari). Before the change, note the **anchor phase**: the first shown card whose bottom edge is below the sticky bar's bottom edge. After the change renders (next frame), if the list's top was already above the bar's bottom (the person had scrolled into the list), `scrollIntoView({ block: "start" })` the anchor's head, instant, so it sits 8 px under the bar. If the page was at the top, nothing scrolls. A single head click needs no adjustment: nothing above the head changes.
- Suggested build: a small client provider around the toolbar and the cards (for example `PhaseOpenProvider`) owns the stored list (`useStoredList`), the per-filter-key choices, the defaults and the forced set. Cards read `open` and `toggle(member)` from it; the master button reads "any shown open" and calls `setAll(open)`. It also listens for `revealPhase(member)` (22.6). This replaces per-card events for the master button.

### 22.6 Deep links
- Every row on the Roadmap lives in a phase, so every `/roadmap#item-…` link opens its phase first. A helper next to `labTaskOf` (for example `roadmapPhaseOf(elementId, extras)`):
  - `item-l{p}-{t}`, `item-r{p}-{t}-{n}`, `item-xr{p}-{t}-{n}`, `item-lb{p}-{t}-{n}` → `phase-{p}`
  - `item-c…`, `item-cr…` → the `extras` index value ("c1-2" → "phase-6", "cr25" → "phase-6"), which is the phase's key
  - anything else → null (only scrolls, as today)
- **Order in `ScrollToHash`** (Roadmap only, for example a `phases` prop): `revealPhase(phase)` (opens and stores, as a click), then the inner reveal it already does (`revealResources`, `revealLabs`, `revealPhaseExtras`), then the frame loop that waits for the row to be rendered and scrolls it with `block: "start"`. Inner groups' stored states change only as today. **On the Roadmap the first scroll attempt is always in the next frame, never synchronously in the effect**: on a full load the stored open state applies in a re-render right after hydration, after `ScrollToHash`'s effect has run, and phases above the target opening or closing then would move the row after it was scrolled to.
- The row lands 8 px under the sticky bar (`scroll-padding-top`, 22.4); focus doesn't move (as today).
- **Once per address, never after a tick** (the M21 review bug): keep `handled` per href and `[path]` as the only dependency. The phase is worked out from the id itself or through the existing `useEffectEvent`, never from a server-built object in the dependency list.
- Unchanged: links from Home's "Up next" and Starred card, Insights' In progress card, the weekly plan, the learning log and notifications; the `getClientRects()` check for duplicate ids on hidden pages; Back and Forward to a `#target` address (the browser's own; the phase is still open because it was stored).

### 22.7 Hydration and layout shift
- The server and the first browser render use the defaults (`defaults` from the server) and the URL's filter (forced opens included), so they match. `useStoredList` already returns null for the server snapshot. No hydration warning.
- After a **client navigation** (tapping Roadmap in the nav, an "Up next" link), the stored list applies on the first render: no flip.
- On a **full load** the stored list applies right after hydration, as for Scaler modules, resource lists and Labs groups today. If it differs from the default, phases open or close once at that moment. Accepted, as for the existing disclosures. Kept calm by:
  - the default being the current phase only (on most days the stored list and the default agree on what's visible at the top);
  - the master button's fixed width (22.5);
  - `ScrollToHash` scrolling only after that re-render (22.6);
  - the sticky bar being CSS only.
- The default must never use the browser's clock or storage on the first render.

### 22.8 Responsive and dark (320, 390, 1280; light and dark)
- **320:** toolbar in three rows, not sticky. Phase heads: title wraps between words; the chip, Count and bar group sits under the title block on its own line (about 190 px of a 256 px head). No sideways scroll.
- **390:** two-row sticky bar (113 px). Heads as at 320, with the group under the title. Closed heads are about 100 to 130 px tall (one or two title lines); nine closed cards take about 1,000 to 1,200 px, between one and two screens.
- **1280:** one-row sticky bar (69 px) in the 960 px column. Heads keep the group on the right of the title, bars aligned at the right edge. Nine closed cards (about 75 px each with 12 px gaps) fit in about 790 px: nearly one window at 1280×900.
- **Dark:** the bar's `page` background is `#0e1412` under `surface` cards (`#151d1a`); the 1 px `line` (`#27332f`) separates them. No new pairs. Light and dark are both checked for cards not showing through the bar while scrolling.

### 22.9 Contrast (existing pairs; computed 2026-12-17)
| Pair | Light | Dark | Need |
|---|---|---|---|
| `ink` on `surface` (inputs, button text, titles) | 16.76 | 14.29 | 4.5 |
| `muted` on `surface` (dates, Count, caret) | 5.71 | 6.52 | 4.5 |
| `line-strong` on `page` (input and button borders in the bar) | 3.61 | 3.99 | 3 (WCAG 1.4.11) |
| `accent` fill on `sunk` track (head bar) | 4.52 | 8.09 | 3 |
| `accent` fill on `surface` (head bar against the card) | 5.25 | 8.82 | 3 |
| `line` on `page` (bar's bottom border) | 1.22 | 1.42 | decorative, none |
| Focus ring `accent` on `page` (bar controls) | 4.83 | 9.57 | 3 |

Chips use the StatusChip pairs in 2.2, unchanged.

### 22.10 Accessibility (the checklist, applied)
- **Keyboard and focus order:** skip link, sidebar (desktop), banners, then search, Show, Filter by task type, master button, then Phase 1's head button, Phase 1's rows if open, Phase 2's head, and so on. Closed bodies are `hidden`, so Tab skips them. Enter and Space on a head toggle it (native button). Focus never moves on a toggle, a master click, a filter or a deep link.
- **Visible focus:** the shared ring on the bar's controls; the head ring on phase heads. Nothing focused is hidden under the sticky bar, including with Shift+Tab going up (`scroll-padding-top`, 22.4).
- **Names:** phase button "Phase {n} · {title}" with `aria-expanded`, `aria-controls` and the description in 22.2; master "Collapse all phases" / "Expand all phases"; the selects keep their hidden labels ("Show", "Filter by task type"); the search keeps "Search this page".
- **Status messages:** "All phases collapsed." / "All phases expanded." (polite); "{n} items shown" unchanged.
- **Headings:** each phase stays an `h2` (heading navigation lists all nine, open or closed).
- **Targets:** heads at least 56 px tall across the full card width; bar controls 44 px.
- **Reduced motion:** the caret's turn is `motion-safe` only; opening and closing are instant (no height animation); programmatic scrolls are instant (no smooth scrolling); the head bar's width transition is `motion-safe`; the sticky bar has no animation.
- **Colour:** the bar repeats the Count, and the chip has words; nothing relies on colour alone.
- **Zoom:** at 200% on a 1280 px laptop the layout is the 640 px one, but the window is then about 450 px tall or less, so the short-screen rule applies and the bar is not sticky (as built).

### 22.11 Copy
- Master button: "Collapse all" / "Expand all"; names "Collapse all phases" / "Expand all phases"; status "All phases collapsed." / "All phases expanded."
- No other new text. The Roadmap description, placeholders, select labels and options are unchanged.

### 22.12 Tests the front-end engineer must satisfy
Unit (Vitest):
1. `open-state`: `OPEN_PHASES_KEY === "fde-open-phases"`, different from the other four keys; `parseStoredList` and `withMember` work on phase keys (strings).
2. Default: on 2026-12-17 the default is `["phase-3"]`; before 2026-11-24, `["phase-1"]`; after 2027-04-30, the first phase not complete, or `["phase-9"]` when all are complete. The value equals Home's current phase for the same day (same `pickCurrentPhase`).
3. `computeVisibility().openSections`: a search opens only the phases with a match (including through a resource, a lab or a group row); "Not done" alone gives none; "Not done" plus a search gives the matching ones; "Labs only" gives exactly the phases with Lab tasks; Done, In progress, Starred and With notes alone give the phases with such rows; no filter gives none. `sections`, `openParents`, `openLabParents` and `openExtras` are unchanged for the existing cases.
4. `roadmapPhaseOf`: `item-l6-1` → "phase-6"; `item-r1-1-3` → "phase-1"; `item-xr2-3-1` → "phase-2"; `item-lb2-8-1` → "phase-2"; `item-c1-2` → "phase-6"; `item-cr25` → "phase-6"; `item-cr1` → null; `item-s3-2`, `item-k1`, `item-pp1` → null.
5. The open-state function (pure, for example `phaseOpen({ stored, defaults, forced, choice })`) and the master label: any shown phase open → "Collapse all"; none → "Expand all"; none shown → disabled. Collapse all gives `[]`; Expand all gives the nine keys in order.
6. Counts unchanged: each card's `done` and `rows.length` are as before (the existing `roadmapView` tests keep passing).

End to end (Playwright, 390 and 1280, made-up data; the M22 specs start with `fde-open-phases` cleared):
1. **First visit:** only the current phase is open (find it by its "This phase" chip, or by `pickCurrentPhase` for today; don't hard-code Phase 3). Every other head shows its title, dates, chip and Count; their bodies are hidden.
2. **Keyboard:** Tab to a closed head, Enter opens it (`aria-expanded="true"`, rows visible), Space closes it; the head shows the focus ring; the state survives a reload; storage holds the phase key.
3. **Master button:** "Collapse all phases" closes every phase, the label becomes "Expand all", the status line says "All phases collapsed.", storage is `[]`, and it survives a reload. "Expand all phases" opens all nine and storage holds nine keys. `fde-open-res`, `fde-open-labs` and `fde-open-phase-extras` are byte-for-byte unchanged by both. Scrolled into Phase 5, Collapse all leaves Phase 5's head just under the bar, or, when nine closed cards make the page too short for that, the page at its end with the head below the bar; Expand all from the end of the list keeps the anchor card 8 px under the bar.
4. **Filters:** a search for a word in a closed phase's task opens that phase only, and storage is unchanged; clearing the search closes it again. "Not done" alone opens none. "Labs only" opens the phases with Lab tasks. Collapse all under a search closes the forced-open phases until the search changes.
5. **Deep links:** `/roadmap#item-l6-1` with Phase 6 closed opens Phase 6, stores it, and the row is in view with its top at or below the sticky bar's bottom edge. The same for `#item-r1-1-1` (phase and resource list open), `#item-lb2-8-1` (phase and Labs group), `#item-c1-2` and `#item-cr25` (phase and group), on a full load and after a client navigation from Home's "Up next", also with `/certs` and `/courses` kept in the background.
6. **A tick doesn't close or scroll:** open a non-current phase, scroll to a row in the middle of it, tick it. After the save completes the phase is still open and `scrollY` is unchanged (±2 px). Repeat on an address with a `#target` (the M21 rule): the page doesn't jump back to the target.
7. **Sticky bar:** at 390×844 and 1280×900, scroll to Phase 9. The search field, both selects and the master button are in the viewport with the bar's top at 0. Its computed background colour is `page` (opaque) in light and dark. Shift+Tab up through rows: the focused element's top is never above the bar's bottom edge. At 320×568 and 844×390 the bar is not sticky (scrolled out of view).
8. **Hydration:** a full load with storage `["phase-1","phase-9"]` logs no hydration error or warning, ends with exactly those two open, and the master button's width is the same before and after hydration.
9. **Screens** at 320, 390 and 1280, light and dark, no sideways scroll.

Existing specs: about 28 e2e files visit `/roadmap` and tick rows in phases that will now start closed. Seed `fde-open-phases` with all nine keys in the shared fixture (`tests/e2e/fixtures.ts`, an init script) so they keep testing what they test, and let the M22 specs opt out. Check `disclosure.spec.ts`, `filter.spec.ts`, `phase-extras.spec.ts`, `lab-row.spec.ts`, `back-to-hash.spec.ts` and `responsive.spec.ts` by hand.

### 22.13 Proposal, not in scope: "Jump to phase"
A compact native select "Jump to phase" ("Phase 1 · Foundations" … "Phase 9 · …", short labels as in 5) in the sticky bar. Choosing a phase would open it (stored) and scroll its head under the bar, without moving focus (WCAG 3.2.2).
- For: one step from anywhere on a long open list to any phase.
- Against: on phones it needs a third row in the sticky bar (+52 px, 165 px in all) or must replace something. With Collapse all, the nine closed heads already act as the index: about one window on desktop and one or two phone screens.
- Recommendation: use M22 for a week first. If scrolling between open phases still feels slow, add it on desktop only (it fits the one row) or swap it for the master button on phones.
- Related Later items: "A sticky phase index beside `/roadmap` on wide screens" (D1) and "a 'Jump to current phase' link".

### 22.14 Decided, and open questions for the owner
Decided by the owner, 2026-12-17: on first visit only the current phase is open, the rest closed (before the roadmap starts, Phase 1; after it ends, the first phase not complete, else Phase 9).

Lead's defaults, for the owner to keep or change:
1. **Remembered per device** (`fde-open-phases`): phone and laptop keep their own open phases. The alternative is to forget them and show the default on every visit.
2. **When a new phase starts** after you've opened or closed anything, the new current phase opens once, the first time each device sees it (remembered under `fde-open-phases-auto`), leaving your other choices alone; close it and it stays closed (lead's choice, 2026-12-17, because the owner wants the current phase open). The alternative is to leave it closed until opened, as Scaler modules do.
3. **Filters:** a search, "Labs only", Done, In progress, Starred or With notes opens the phases with matches; "Not done" on its own doesn't (it would open nearly all of them). Nothing is stored; clearing returns to your layout.
4. **Collapse all / Expand all** changes the phases only (not Learning resources, Labs or Certifications & badges inside them) and is remembered like a click.
5. **Sticky bar off below 360 px wide and in phone landscape**, where it would cover a third of the list. Elsewhere on phones it is 113 px (the toolbar's two rows, as today).
6. **The small progress bar** after each phase's count: keep it, or drop it and keep only "x/y".
7. **Find in page** (Ctrl+F) won't find words inside a closed phase; the page's search box does, and opens the phase. OK?
8. **"Jump to phase"** (22.13): not in M22; decide after a week of use.

## 23. Certification and badge phases on the Roadmap (M23, v0.30)

The plan: the lead's M23 brief (the owner approved the order and dates on 2026-12-17). Written from the code as read on 2026-12-17: `lib/views.ts` (`roadmapView`, `phaseExtras`, `phaseExtrasIndex`, `certsView`, `courseRow`, `courseFacts`, `knownHours`, `filterEntries`, `defaultOpenPhases`), `components/PhaseExtras.tsx`, `PhaseExtrasDisclosure.tsx`, `SectionCards.tsx`, `PhaseOpenProvider.tsx`, `ScrollToHash.tsx`, `lib/content-view.ts` (`roadmapPhaseOf`), `lib/status.ts` (`pickCurrentPhase`), `lib/summary.ts`, `lib/insights.ts` (`targetDateOf`, the phase projection, the certification card), `lib/insights-view.ts`, `lib/ids.ts`, `lib/settings.ts` (Claude export), `content/courses.ts`, `content/types.ts`, `scripts/tracker-source.mjs`, `tests/unit/ids.test.ts`, `baseline-ids.json`, and the tracker's `PHASES` (line 164), `CERTS` (240), `CAREER` (256), `reg`, `renderRoadmap`, `updateCounts` and `updateSummary`.

No migration, no id renumbering, no new id prefix, no new route, no new token, no new icon. Section 22 (M22, in review) is not edited; where M23 changes one of its numbers, 23.8 says so.

### 23.0 Three corrections to the brief
- **CERTS steps are 3, 4 and 5**, not 3 each: AIF-C01 has `c1-1` to `c1-3`, SAA-C03 `c7-1` to `c7-4`, AIP-C01 `c3-1` to `c3-5`. The mapping in 23.3 covers all twelve.
- **`l7-5` prepares AIP-C01**, not AIF-C01: "AWS GenAI Professional mock exams and labs", with two core resources (`r7-5-1` the AIP-C01 exam guide, `r7-5-2` its certification page). The AIP-C01 phase replaces it (23.3).
- **Phase 9 has no certification tasks.** M21 put the certification steps in Phase 9's "Certifications & badges" group, not in its task list. That group goes (23.1). Of `l9-1` to `l9-6`, only `l9-6` "Wave 2: the full application push" no longer fits: wave 2 starts after AIP-C01 (end of May), after Phase 9 ends (30 Apr). It is retired (23.2; open question 2).

### 23.1 Decisions at a glance
- **Six new phases** on the Roadmap, between and after the numbered ones, in date order: three **certification phases** ("Certification · …") and three **badge phases** ("Badges · …"). They are unnumbered. Numbered phases keep their `n`, so every `l{phase}-{task}` id stays put.
- **Stored as their own kind, app only**: a new file `web/content/stages.ts` (23.4), not `PHASES` entries. Their rows reuse existing ids: certification steps are `c{cert}-{task}` (one tick shared with Certifications), badges are `cr{n}` (one tick shared with Courses & badges). **No new id prefix.**
- **M21's "Certifications & badges" groups go**, with everything only they used (23.12).
- **Retired but kept**: a new list of retired ids, `RETIRED_IDS`, in the tracker next to `LAB_TASKS` (the same "list of ids as a flag" pattern as M16). A retired id stays in the content and in every id list, so saved progress and the baseline test keep it. It is never shown, never counted, and never offered in a picker (23.2).
- **Certification steps get a display order** (`Cert.order`), because the seven steps mix old ids and appended ones. "Passed" means the **last step in that order** (the exam), never the last id in the array (23.3).
- **Optional badges are listed but not counted**: a badge phase's count, bar, chip and "complete" use its core badges only. Paid badges are always optional (a unit test enforces it) (23.6).
- **Where you are now** is picked from the whole timeline: Home's phase panel, Insights' current-phase card and the Roadmap's first-visit open phase all show a certification or badge phase while today falls inside it (23.8, 23.9).

### 23.2 Retired items
- **Data**: in the tracker's data section, after `LAB_TASKS`: `const RETIRED_IDS = ["l7-5","l9-6","c3-2","c3-4","c7-2"];`. `content:sync` copies it to `TrackerContent.retired: string[]` (`extractContent` returns it too). Append-only, like every list. A retired task's learning resources and labs stay too (none of `l7-5`'s resources are lost: 23.5 shows them in the AIP-C01 phase).
- **Kept**: `listTrackerItems`, `listItems`, the baseline test, the tracker's `ITEMS`, import, server validation (a save to a retired id is still accepted: old weekly-plan entries and imports may point at one) and Download my data.
- **Hidden and not counted**: `roadmapView` and `certsView` skip retired rows; `learningIds`, `milestoneIds`, `certIds` (`lib/summary.ts`), Insights' phase projection and certification counts, the nav counts and the tracker's `GROUPS` leave them out. Pickers (weekly plan, learning log, admin and suggestion task pickers) don't offer them.
- **Where a retired item is still referenced**: Home's Starred card and Insights' In progress card leave it out (it has no row to link to). A weekly-plan entry or a learning-log link to one shows as the existing "unavailable" entry (section 15.6), with no link.
- **Claude export**: each retired entry gets `retired: true` (23.11).

| Id | Title (unchanged) | Why retired |
|---|---|---|
| `l7-5` | AWS GenAI Professional mock exams and labs | The AIP-C01 certification phase replaces it |
| `l9-6` | Wave 2: the full application push | Wave 2 starts after AIP-C01 (end of May), after Phase 9. Career `k1` keeps it |
| `c3-2` | Complete hands-on AWS implementation | No matching step |
| `c3-4` | Book only when ready; apply 50% benefit if valid | Folded into step 6 ("book only once mocks score 80% or more") and the phase's voucher note |
| `c7-2` | Complete architecture labs | No matching step |

### 23.3 Certification steps: mapping and order
Every certification phase has the same seven steps, in this order (titles at most 80 characters, plain English, final copy):

| Step | Title |
|---|---|
| 1 | Read the exam guide and do the official 20-question practice set (free) |
| 2 | Take the official exam prep course on AWS Skill Builder |
| 3 | Review the domains where you're weakest |
| 4 | Mock 1: the Official Practice Exam on Skill Builder |
| 5 | Mock 2, from another practice source |
| 6 | Mock 3; book the exam only once mocks score 80% or more |
| 7 | Take the exam and claim the 50% voucher for your next exam |

Old ids keep their place in the array and take the closest step's title (a deliberate retitle: their baseline titles change in the same pull request). New steps are appended. `order` lists 1-based task numbers (the id's last part) in step order; every task number is either in `order` or in `RETIRED_IDS`, exactly once.

| Certification (array index) | Old ids → step | Appended | `order` |
|---|---|---|---|
| AIF-C01 (0, `c1-…`) | `c1-1` → 1, `c1-2` → 3, `c1-3` → 7 | `c1-4` step 2, `c1-5` step 4, `c1-6` step 5, `c1-7` step 6 | `[1,4,2,5,6,7,3]` |
| SAA-C03 (6, `c7-…`) | `c7-1` → 3, `c7-3` → 4, `c7-4` → 7; `c7-2` retired | `c7-5` step 1, `c7-6` step 2, `c7-7` step 5, `c7-8` step 6 | `[5,6,1,3,7,8,4]` |
| AIP-C01 (2, `c3-…`) | `c3-1` → 3, `c3-3` → 4, `c3-5` → 7; `c3-2`, `c3-4` retired | `c3-6` step 1, `c3-7` step 2, `c3-8` step 5, `c3-9` step 6 | `[6,7,1,3,8,9,5]` |

Why these: `c1-1` already names the exam guide; `c1-2`, `c7-1` and `c3-1` are domain study; the old "Take timed mock exams" becomes Mock 1; every "Pass exam" becomes the exam step, so a saved pass stays a pass. The other four certifications have no `order` and keep their array order.

**"Passed" follows the order.** `certChipOf` already reads the last row, so building rows in `order` is enough there. Change the two places that read the last id of the array: `certsPassed` (`lib/summary.ts`, `certIds(c, i).at(-1)`) and the `passed` flag in `lib/insights.ts`. A helper `certStepIds(cert, index, retired)` (ids in `order`, retired left out) feeds all of them. Exam step ids: `c1-3`, `c7-4`, `c3-5`.

**Other `CERTS` changes** (text only): `date` becomes "By 9 February 2027 (end of its certification phase)" (AIF-C01), "By 9 April 2027 (end of its certification phase), then wave 1 of applications" (SAA-C03) and "By 28 May 2027 (end of its certification phase), then wave 2 of applications" (AIP-C01). `targetDateOf` already reads "By {day} {Month} {year}", so Insights counts down to 9 Feb, 9 Apr and 28 May with no parser change. M21's `phase` and `prep` fields are removed from `CERTS` and from `Cert` (they would now be wrong).

### 23.4 Data: `web/content/stages.ts` (app only)
```ts
interface StageBase { key: string; title: string; start: string; end: string; note: string }
interface CertStage extends StageBase {
  kind: "cert";
  cert: number;            // CERTS array index (ids c{cert+1}-…)
  facts: string;           // "65 questions · 90 min · pass mark 700 · $100"
  resourcesFrom?: string;  // a retired task whose learning resources show under step 1
}
interface BadgeStage extends StageBase {
  kind: "badges";
  core: string[];          // cr ids, in the order to do them; counted
  optional: string[];      // cr ids; listed, never counted
}
export type Stage = CertStage | BadgeStage;
export const STAGES: readonly Stage[];
```
- **Keys** are the stage's open-state and filter key. They never change, and never start with `phase-` or `cert-` (the Certifications page's section keys).
- A pure helper, `roadmapTimeline(content, stages, courses)` in a new `lib/timeline.ts`, merges `PHASES` and `STAGES` by start date. Each entry is `{ kind, key, label, start, end, counted: string[] }`. `counted` holds the visible task ids, the steps in order, or the core badges. Everything that asks "which phase" reads the timeline: the Roadmap, Home, Insights, `defaultOpenPhases`, Home's `JOURNEY`, `outsideRoadmap` and `roadmapSpan`.

| Key | Label on the Roadmap | Dates (2027) | Rows |
|---|---|---|---|
| `exam-aif-c01` | Certification · AWS AI Practitioner (AIF-C01) | 27 Jan – 9 Feb | `c1-…` in order |
| `badges-claude` | Badges · Claude Academy | 10 – 16 Feb | core cr28, cr17, cr18, cr20, cr26, cr27, cr25; optional cr12, cr19 |
| `badges-openai` | Badges · OpenAI | 3 – 6 Mar | core cr4, cr5, cr6, cr7, cr8; optional cr33 |
| `exam-saa-c03` | Certification · AWS Solutions Architect Associate (SAA-C03) | 13 Mar – 9 Apr | `c7-…` in order |
| `badges-msft-google-mongodb` | Badges · Microsoft, Google and more | 10 – 16 Apr | core cr34, cr35, cr37, cr40, cr41; optional cr36, cr38, cr39, cr42, cr43, cr44 (M27) |
| `exam-aip-c01` | Certification · AWS Generative AI Developer Professional (AIP-C01) | 1 – 28 May | `c3-…` in order; `resourcesFrom: "l7-5"` |

**Numbered phases** (tracker `PHASES`, text only):
- Phase 7: `start` "2027-02-17", `end` "2027-03-02".
- Phase 8: "2027-03-07" to "2027-03-12".
- Phase 9: title **"System design and applications"**, "2027-04-17" to "2027-04-30". `l9-4`'s description becomes "A short targeted list once AIF-C01 and SAA-C03 are passed and the core badges are earned (from mid-April)".
- Phases 1 to 6 are unchanged.

The full timeline runs **24 Nov 2026 to 28 May 2027** with no gaps or overlaps (a unit test checks it).

**Facts and notes** (final copy; facts from aws.amazon.com as given in the brief; no prep-course hours):

| Key | `facts` | `note` |
|---|---|---|
| `exam-aif-c01` | 65 questions · 90 min · pass mark 700 · $100 | Only Mock 1 is official: AWS has one Official Practice Exam per certification, it needs a Skill Builder subscription ($29 a month), and a retake shows the same questions in a new order. Take Mocks 2 and 3 from another source you choose. A pass earns a 50% voucher for your next AWS exam. |
| `exam-saa-c03` | 65 questions · 130 min · pass mark 720 · $150 | Same note, then: "Book it with the 50% voucher from AIF-C01." |
| `exam-aip-c01` | 75 questions · 180 min · pass mark 750 · $300 | Same note, then: "Book it with the 50% voucher from SAA-C03." |
| `badges-claude` | – | Free. Claude Academy limits how many badges you can earn in a day: check the limit there and spread these over the week. |
| `badges-openai` | – | Free. Each badge needs 80% or more on the course's assessment. Optimize AI Application Performance builds on the evals from Phase 7. |
| `badges-msft-google-mongodb` | – | Microsoft Applied Skills: each is a 45-minute lab assessment, with a 72-hour wait before another attempt. Google Skills labs use credits; the free plan's monthly credits may not cover all four. MongoDB University courses, the AWS microcredential and the Databricks accreditation are free. |

### 23.5 The Roadmap, sketched
All 15 cards use the M22 phase card (`PhaseSectionCard`, 22.2): the same head, caret, dates, chip, Count and 64 px bar, opened and closed the same way. A certification or badge phase is told apart by its title's first word ("Certification ·", "Badges ·") and by its rows, never by colour. There is no new style.

**Phone, 390 px, closed (scrolled; sticky bar as 22.4)**
```
+--------------------------------------------+
| [ Search tasks…            ] [All items  v]|
| [All tasks                v] [Collapse all]|
|--------------------------------------------|
| +----------------------------------------+ |
| | › Phase 6 · AWS cloud and deployment   | |
| |   13 Jan – 26 Jan 2027                 | |
| |   [UPCOMING] 0/6 [      ]              | |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | › Certification · AWS AI Practitioner  | |
| |   (AIF-C01)                            | |  "(AIF-C01)" never breaks
| |   27 Jan – 9 Feb 2027                  | |
| |   [UPCOMING] 0/7 [      ]              | |  7 steps
| +----------------------------------------+ |
| +----------------------------------------+ |
| | › Badges · Claude Academy              | |
| |   10 Feb – 16 Feb 2027                 | |
| |   [UPCOMING] 0/7 [      ]              | |  core badges only
| +----------------------------------------+ |
| +----------------------------------------+ |
| | › Phase 7 · Evaluation and Project 3   | |
| |   17 Feb – 2 Mar 2027                  | |
| |   [UPCOMING] 0/5 [      ]              | |  l7-5 retired: 5 tasks
| +----------------------------------------+ |
  bottom bar
```

**Desktop, 1280 px, closed** (one line per head, the chip group on the right, as 22.8)
```
| › Phase 6 · AWS cloud and deployment                          [UPCOMING] 0/6 [      ] |
|   13 Jan – 26 Jan 2027                                                                |
| › Certification · AWS AI Practitioner (AIF-C01)               [UPCOMING] 0/7 [      ] |
|   27 Jan – 9 Feb 2027                                                                 |
| › Badges · Claude Academy                                     [UPCOMING] 0/7 [      ] |
|   10 Feb – 16 Feb 2027                                                                |
| › Phase 7 · Evaluation and Project 3                          [UPCOMING] 0/5 [      ] |
| › Badges · OpenAI                                             [UPCOMING] 0/5 [      ] |
| › Phase 8 · Portfolio and career                              [UPCOMING] 0/5 [      ] |
| › Certification · AWS Solutions Architect Associate (SAA-C03) [UPCOMING] 0/7 [      ] |
| › Badges · Microsoft, Google and more                      [UPCOMING] 0/5 [      ] |
| › Phase 9 · System design and applications                    [UPCOMING] 0/5 [      ] |
| › Certification · AWS Generative AI Developer Professional (AIP-C01)                  |
|                                                               [UPCOMING] 0/7 [      ] |
```

**A certification phase, open** (1280; at 390 the same column, action cells under the text as every ItemRow)
```
| ⌄ Certification · AWS AI Practitioner (AIF-C01)             [THIS PHASE] 2/7 [==    ] |
|   27 Jan – 9 Feb 2027                                                                 |
|---------------------------------------------------------------------------------------|
| 65 questions · 90 min · pass mark 700 · $100                                          |  type-num
| Only Mock 1 is official: AWS has one Official Practice Exam … A pass earns a 50%      |  small muted, 34em
| voucher for your next AWS exam.                                                       |
| The same steps as on Certifications: a tick shows on both pages.                      |  small muted
|---------------------------------------------------------------------------------------|
| [x] 1. Read the exam guide and do the official 20-question practice set (free)        |
|        c1-1                                                     [Note ✓] [☆]          |
| [x] 2. Take the official exam prep course on AWS Skill Builder                        |
|        c1-4                                                     [Add note] [☆]        |
| [ ] 3. Review the domains where you're weakest                                        |
|        c1-2                                          [Add note] [In progress] [☆]     |
| [ ] 4. Mock 1: the Official Practice Exam on Skill Builder      c1-5  ...             |
| [ ] 5. Mock 2, from another practice source                     c1-6  ...             |
| [ ] 6. Mock 3; book the exam only once mocks score 80% or more  c1-7  ...             |
| [ ] 7. Take the exam and claim the 50% voucher for your next exam  c1-3  ...          |
```
- **Head chip**: "Passed" (`ok`) once step 7 is ticked, whatever else is ticked. Otherwise the phase chip by dates: This phase, Behind, Upcoming, or Complete once all seven are ticked. Count and bar: steps done out of 7.
- **Body**, in order:
  1. The description: the `facts` line in the number face, then the `note` in `small` `muted` (34em cap), then "The same steps as on Certifications: a tick shows on both pages."
  2. The seven step rows: tick box, index "1." to "7." (the ResourceList's index style), title, then the meta line with the id (section 19), then the action cell. Note placeholder: the task one.
- **AIP-C01 only**: step 1's row carries `l7-5`'s ResourceList, "› Learning resources 0/2 · core 0/2" with its bar, built exactly as on a task. Its member is still `l7-5` in `fde-open-res`; `r7-5-1` and `r7-5-2` keep their ids and ticks. **No soft lock on certification steps**: the confirmation (v0.8.3) applies to roadmap task ticks (`l` ids) only, so ItemRow asks it only when the row's id is a task.

**A badge phase, open**
```
| ⌄ Badges · Claude Academy                                   [THIS PHASE] 2/7 [==    ] |
|   10 Feb – 16 Feb 2027                                                                |
|---------------------------------------------------------------------------------------|
| Free. Claude Academy limits how many badges you can earn in a day: check the limit    |
| there and spread these over the week.                                                 |
| The same badges as on Courses & badges: a tick shows on both pages.                   |
|---------------------------------------------------------------------------------------|
| [x] AI Fluency for builders ↗                                   [Note ✓] [☆]          |
|     cr28 · Anthropic · 9 lessons · 3 h                                                |
| [x] Tool use with the Messages API ↗                            [Add note] [☆]        |
|     cr17 · Anthropic · 9 lessons · 1.5 h                                              |
| ... cr18, cr20, cr26, cr27, cr25                                                      |
|---------------------------------------------------------------------------------------|
| Optional, not counted                                                     0/2         |  h3 + Count
| [ ] Building with the Claude API ↗                    [Add note] [In progress] [☆]    |
|     cr12 · Anthropic · 67 lessons · 9 h                                               |
|     [OPTIONAL]                                                                        |
| [ ] Model Context Protocol: Advanced topics ↗          ...                            |
|     cr19 · Anthropic · 11 lessons · 1.5 h                                             |
|     [OPTIONAL]                                                                        |
```
At 390 (Badges · OpenAI, the paid row):
```
| [ ] Building RAG Agents With LLMs ↗      |
|     cr33 · NVIDIA · 8 h · $90            |
|     [OPTIONAL]                           |
|     [Add note] [In progress]        [☆]  |
```
- **Core rows**: in the stage's `core` order. Linked title (new tab, "↗"); the meta line is "{id} · {provider} · {length or length note} · {price or cost note}", with the parts that exist. No chips: core is the default, so it needs no mark. No Badge chip and no top-pick why line (both stay on Courses).
- **The optional block** shows only when the stage has optional badges. It is a block head like M21's (`h3` "Optional, not counted", `body-strong`, Count on the right, 12 px 16 px padding, a 1 px `line` above), then its rows. Each row carries the outlined `tag` chip **"Optional"**, so a row found by search still says it on its own.
- **Optional badges never count** toward the head's Count, the bar, the chip, "complete" (current-phase choice, Home, Insights) or the Before applying figures. Why: the owner's rule makes every paid badge optional, so counting optional badges would leave a phase looking Behind until money is spent. The head says what must be done; the optional block's own Count shows what else was done.
- **Shared ticks** work as in M21. A row here is the same item as on Certifications or Courses & badges. A tick shows at once in the row, the head's Count and bar, and the optional block's Count (optimistic, as today), and goes back if the save fails. The other page shows it on its next render (`revalidatePath("/", "layout")`, as today). No id appears twice on the Roadmap: each `cr` id is in at most one stage (unit test).
- **Section switch**: certification phases show only while the person's Certifications section is on (as M21's certification blocks did). With it off they leave the Roadmap and the timeline. Badge phases always show (Courses & badges has no switch).
- **Read-only mode, done style, failure lines**: as any ItemRow.

### 23.6 Badges content: `content/courses.ts`
**Model changes** (`content/types.ts`):
- `CourseProvider` gains `"Microsoft" | "Google" | "MongoDB" | "NVIDIA"`.
- New optional `price?: string`: the price as the provider states it ("$90"). It is shown in the meta line. Only where stated, so Microsoft gets none.
- New optional `costNote?: string`: a cost that isn't a price ("Uses Google Skills credits"). Also shown in the meta line.
- New optional `award?: "Credential" | "Certificate"`: what the provider calls it. The Badge chip on Courses shows this word instead of "Badge" (Microsoft "Credential", NVIDIA "Certificate"). `badge` stays `true` for all nine new courses, and they count in "Badges earned".
- **`beforeApplying` is removed.** "Before applying" is now derived: **a course in the `core` list of any badge phase** (all three end by 16 Apr, before wave 1). That is 17 courses, against 9 before. COURSES.md's "Before applying" list follows (open question 3).
- A unit test checks: every `cr` id with a `price` is in an `optional` list. That is the owner's rule, "make the badges which are not free as optional".

**New courses** (appended in this order; ids `cr33` to `cr41`):

| Id | Provider | Title | URL | `length` / `lengthNote` | Cost | `award` | `phase` (topic fit) | In stage |
|---|---|---|---|---|---|---|---|---|
| cr33 | NVIDIA | Building RAG Agents With LLMs | https://courses.nvidia.com/courses/course-v1:DLI+S-FX-15+V1/ | "Self-paced · 8 h" | price "$90" | Certificate | 2 | OpenAI, optional |
| cr34 | Microsoft | Develop an agent with integrated tools | https://learn.microsoft.com/en-us/credentials/applied-skills/develop-an-agent-with-integrated-tools/ | "Study 58 min + 53 min · lab assessment 45 min" | – | Credential | 4 | Msft/Google/MongoDB, core |
| cr35 | Microsoft | Integrate model context protocol tools with agents in Microsoft Foundry | https://learn.microsoft.com/en-us/credentials/applied-skills/integrate-model-context-protocol-tools-with-agents-in-microsoft-foundry/ | "Study 51 min · lab assessment 45 min" | – | Credential | 4 | core |
| cr36 | Microsoft | Develop a Generative AI Chat App Using the Microsoft Foundry SDK | https://learn.microsoft.com/en-us/credentials/applied-skills/build-a-generative-ai-chat-app/ | "Lab assessment 45 min" | – | Credential | 1 | optional |
| cr37 | Google | Engineer AI Agents with Agent Development Kit (ADK) | https://www.skills.google/course_templates/1596 | "1 h 45 min" | costNote "Uses Google Skills credits" | – | 4 | core |
| cr38 | Google | Inspect Rich Documents with Gemini Multimodality and Multimodal RAG | https://www.skills.google/course_templates/981 | "45 min" | costNote | – | 2 | optional |
| cr39 | Google | Deploy an Agent with Agent Development Kit | https://www.skills.google/paths/3802 | lengthNote "Challenge lab in the path “Deploy Production Ready Agents”; see the path page" | costNote | – | 6 | optional |
| cr40 | MongoDB | Building RAG Apps Using MongoDB | https://learn.mongodb.com/courses/rag-with-mongodb | lengthNote "Length: check the course page" | – | – | 2 | core |
| cr41 | MongoDB | Building AI Agents with MongoDB | **not in the brief**: until the lead gives its address, use https://learn.mongodb.com/ (the catalogue), never a guessed slug | lengthNote "Length: check the course page" | – | – | 4 | core |

- `knownHours` today reads only the first "h" or "min" in a length, so "1 h 45 min" would count as 1 h. Make it **add every "N h" and "N min" part** in a length ("Study 58 min + 53 min · lab assessment 45 min" = 2.6 h). A range keeps its low and high. Existing lengths give the same totals (unit test).
- **Not added**: the Hugging Face AI Agents course certificate, Elastic GenAI Associate and Databricks GenAI Fundamentals. They are optional and belong to no phase. Their lengths and prices aren't verified, and each would need a new provider card. Keep the scope small; they are listed under 23.15.

### 23.7 Toolbar filters on the Roadmap
- **Search**: a step row's search text is its id, title, the certification's name and date text and the stage's label ("AIF-C01", "Mock 2 SAA" and "Certification" all find it). A badge row's is its id, title, provider, meta, "Badge", "Optional" when optional, and the stage's label. A match keeps the card shown and opens it while the search is active (22.3, `openSections`). It never opens a resource list unless a resource matches (`r7-5-…` opens step 1's list, as on tasks).
- **"Not done"** filters stage rows like any row. On its own it opens no phase (22.3). A stage card with no row left hides, as any card does. Prep lines and summaries no longer exist.
- **Done, In progress, Starred, With notes**: as 22.3 (they open the cards that have matches).
- **"Labs only"**: stage rows carry no `lab` tag, so every certification and badge phase hides, as Phase 9 does.
- **The filter model**: stage rows go into `filterEntries` as plain rows of their card. Resources go under step 1 with `parent` set to the step's id, as for a task. M21's `extraFor` and `openExtras` are removed.

### 23.8 Interaction with M22 (section 22)
- **Every stage card is collapsible**, built as 22.2. Nothing in 22.2 to 22.7 is special-cased.
- **Storage keys: no new key.** `fde-open-phases` and `fde-open-phases-auto` hold stage keys beside phase keys (`["phase-3","exam-aif-c01"]`). Stored values that aren't a card on the page are ignored (this widens 22.3's "values that aren't a phase"). `fde-open-res` stores `l7-5` for the AIP-C01 resource list, as before. **`fde-open-phase-extras` is retired**: no code reads or writes it, and a stale value on a device does nothing.
- **`members`** passed to `PhaseOpenProvider` are the timeline's 15 keys, in date order. **Expand all** stores all 15. Collapse all stores `[]`. Labels and names are unchanged ("Collapse all phases": every stage is a phase in the UI's words).
- **`pickCurrentPhase`** is unchanged in shape. It is called with the timeline entries instead of `PHASES`, with `isComplete` by kind: a phase when every visible task is done; a certification phase when it is passed (step 7 ticked); a badge phase when every core badge is done.
  - During the timeline: the entry whose dates hold today.
  - Before 24 Nov 2026: Phase 1.
  - After 28 May 2027: the first entry not complete, else `exam-aip-c01`. This replaces 22.3's "else Phase 9".
  - `defaultOpenPhases` returns that entry's key, so on 1 Feb 2027 a first visit opens `exam-aif-c01` only. When a stage becomes current, 22.3's open-once rule opens it once per device.
- **Deep links**: `roadmapPhaseOf(elementId, index)` takes a **stage index** (item id → card key, built by `stageRowIndex(cards)`, which replaces `phaseExtrasIndex`). The index is checked first, so `item-r7-5-1` goes to `exam-aip-c01`, not `phase-7`. Then the regex for `l`, `r`, `xr` and `lb` ids, as now.
  - Order: `revealPhase(key)`, then `revealResources(task)` when the row is a resource, then the frame loop (22.6). `revealPhaseExtras` goes.
  - Mappings: `item-c1-4` → `exam-aif-c01`; `item-cr17` → `badges-claude`; `item-cr33` → `badges-openai`.
  - Null, so the link only scrolls: `item-cr1` (a course in no stage), retired ids (`item-l7-5`, `item-c7-2`; the helper returns null for any id in `retired`), and `item-c5-1` (NCA-GENL has no stage).
- **Sticky toolbar, skeleton, hydration, master scroll anchor**: unchanged (22.4, 22.5, 22.7). Fifteen closed heads take about 1,300 px at 1280 (75 px each with 12 px gaps; about 1.4 windows at 1280×900, against 22.8's "nearly one window" for nine), and about 1,650 to 2,100 px at 390. Collapse all still gives the shortest index. "Jump to phase" (22.13) gains weight; it stays a decision for after a week of use.
- **Numbers in section 22 that M23 changes** (section 22 itself is not edited):
  - "nine keys" (22.5, 22.12 test 3) → 15;
  - "else Phase 9" (22.3, 22.12 test 2) → `exam-aip-c01`;
  - "after 2027-04-30" → after 2027-05-28;
  - the e2e fixture that seeds `fde-open-phases` with nine keys → all 15 timeline keys, read from content, not hard-coded.

### 23.9 Home, Insights, Certifications, Courses, Career
**Home**
- **Eyebrow**: "AI Engineering & FDE · 24 Nov 2026 – 28 May 2027". `JOURNEY` reads the timeline's first start and last end.
- **Phase panel** (the NowPanel): the current timeline entry.
  - Kicker "Roadmap · 27 Jan – 9 Feb 2027"; the title is the entry's label ("Certification · AWS AI Practitioner (AIF-C01)").
  - Chip as on its Roadmap head.
  - The count line names the kind: "2/7 steps done", "2/7 core badges done", "1/5 tasks done".
  - "Up next this phase" lists the first three not-done steps in order, or core badges in order, each linking to `/roadmap#item-c1-4` or `/roadmap#item-cr17`.
  - When nothing is left: "All steps are done." / "All core badges are done." / "All tasks in this phase are done." (unchanged).
- **Tiles**:
  - "Technical learning" and the Roadmap nav count are visible tasks only: 62 (was 64).
  - "Roadmap milestones" counts visible tasks, visible certification steps, project steps and career milestones.
  - "Certifications passed" uses the exam step (23.3).
  - Starred: cert steps still link to `/certs#item-…` and courses to `/courses#item-…` (M21 rule). Retired items drop out.
- **Readiness review**: unchanged until the owner answers open question 1. If moved: `READINESS_REVIEW` "2027-03-12"; career `k4` retitled "Readiness review" (a deliberate retitle, baseline updated); its date text "March 7–12, 2027"; the footer and the fact read 12 Mar; the tracker's countdown (line 812) reads "12 Mar 2027". If not moved: M21's unit test "`READINESS_REVIEW` equals Phase 8's end" must change to compare with the constant, because Phase 8 now ends 12 Mar.

**Insights**
- **Countdowns**: AIF-C01 9 Feb, SAA-C03 9 Apr, AIP-C01 28 May (the new date texts; `targetDateOf` unchanged). Passed by the exam step. Counts are of visible steps ("2 of 7").
- **Current phase card** and pace: over the current timeline entry's `counted` ids. Its sub line is the entry's label.
  - Pace line: "At your pace over the last 4 weeks: 3 steps done." (or "core badges", "roadmap tasks").
  - Not enough activity: "Mark at least 2 steps done within 4 weeks to see a projected finish." (likewise "core badges").
  - Complete: "All steps are done." / "All core badges are done." / "All tasks in this phase are done."
- **Outside the roadmap**: "The roadmap's last phase ended on 28 May 2027." Charts are unchanged (certification steps count as Certifications, badges as Courses).

**Certifications (`/certs`)**
- Steps in `order`, retired hidden, each with its index "1." to "7.". The three AWS cards read "x/7".
- Sub lines take the new date texts.
- A card that has a certification phase gets one line under its description: the link **"See it on the Roadmap (27 Jan – 9 Feb 2027)"** to `/roadmap#item-{its first step in order}` (`c1-1`, `c7-5`, `c3-6`). Same tab; the deep link opens the phase. `CERTS_DESCRIPTION` is unchanged ("passed when its last step is ticked" now means the last step shown).

**Courses & badges (`/courses`)**
- **Four new provider cards** after Anthropic, in `COURSE_GROUPS` order:
  - "Microsoft Applied Skills", sub: "Each credential is a 45-minute interactive lab assessment, with a 72-hour wait before another attempt. Microsoft Learn modules prepare you for it. The credential pages state no price."
  - "Google Skills", sub: "Skill badges from hands-on labs. Labs use credits; the free plan's monthly credits may not cover all four, and per-lab costs aren't published."
  - "MongoDB University", sub: "Free courses with badges on Credly, a service that issues digital badges. Lengths aren't shown here: check each course page."
  - "NVIDIA Deep Learning Institute", sub: "Self-paced paid courses with a certificate."
  - `COURSE_SOURCES` gains the four pages.
  - A third small-print line: "Microsoft, Google, MongoDB and NVIDIA facts from their pages, checked 17 Dec 2026." (the lead confirms the date).
- **Place chip**: a course in a badge phase shows that phase, with its dates, in place of its numbered phase: "Badges · 10–16 Feb", "Badges · 3–6 Mar", "Badges · 10–16 Apr". Short, so no chip wraps at 320 px. The rest keep "Phase 4 · Agents".
- **The page filter's place options** are the numbered phases that still hold a course, then the three badge phases. Labels: "Badges · Claude Academy", "Badges · OpenAI", "Badges · Microsoft, Google and more", the same words as the Roadmap cards (as built: with the dates added, the longest option made the native select about 452 px wide and wrapped the toolbar at 768 and 1024 px; the dates stay on the chips). Tag `stage-{key}`.
- **Chips**: "Before applying" (derived, 23.6) after the Badge, Credential or Certificate chip. Still no "Optional" chip on this page; the price or cost note in the meta says why a course is optional.
- **Facts**: "Done x of 41", "Badges earned x of 31", "Before applying x of 17", "Stated length" recomputed. The Home tile and nav count read "/41".
- `COURSES_DESCRIPTION`: **"44 courses from OpenAI, Anthropic, Microsoft, Google, MongoDB, NVIDIA, AWS and Databricks. A course in a badge phase shows it; the rest show the roadmap phase where they fit. Tracked on their own, apart from task progress."**
- **The page filter's hidden label**: "Filter by badge, top pick, path or phase" (unchanged: badge phases are phases).
- **Leaving the Roadmap**: cr9, cr10, cr11, cr13 to cr16 and cr23 are on no badge phase now, so they leave the Roadmap (M21 showed them as Optional in phases 1, 4 and 5). They stay on Courses.

**Career (`/career`)**
- `k1` "Start job applications" keeps its title. `date` becomes "Wave 1 from mid-April 2027; wave 2 from late May 2027". `desc`: "Wave 1: a short targeted list from mid-April, once AIF-C01 and SAA-C03 are passed and the core badges are earned, during Phase 9. Wave 2: the full push once AIP-C01 is passed, from late May. Target Junior GenAI Engineer, AI Application Engineer, Backend AI Engineer and FDE roles."
- `CAREER_SUB` is unchanged (still true).
- `k4`: see Readiness review above.

### 23.10 Roadmap page copy
- `ROADMAP_DESCRIPTION`: **"Nine numbered phases, three certification phases and three badge phases, from 24 Nov 2026 to 28 May 2027. A phase's count covers its tasks, steps or core badges; learning resources, labs and optional badges are counted on their own."**
- Labels: "Certification · {name}", "Badges · {provider or providers}", "Optional, not counted", the chip "Optional", "The same steps as on Certifications: a tick shows on both pages.", "The same badges as on Courses & badges: a tick shows on both pages."
- Plain English: "Mock" is defined on first use by the note ("Only Mock 1 is official: AWS has one Official Practice Exam…"), and Credly is defined on the MongoDB card's sub line.

### 23.11 Exports and the tracker artifact
- **Claude export** (`/api/export`): each progress entry whose id is retired gets `retired: true`, so a session doesn't read an old `c7-2` tick as current. Nothing else changes: stages are public content in the repo, and ids and records are unchanged.
- **Download my data**: unchanged.
- **The tracker** (single file, data and three small code changes; no redesign; it doesn't show the new phases):
  1. Data: `PHASES` 7 to 9 dates and Phase 9's title; `l9-4`'s description; `CERTS`: appended tasks, `order`, the new step titles, the date texts, `phase` and `prep` removed; `CAREER` `k1` (and `k4` if question 1 says yes); `const RETIRED_IDS = [...]` after `LAB_TASKS`. `scripts/tracker-source.mjs` returns `retired: RETIRED_IDS`.
  2. `reg`: every id still goes into `ITEMS` (so the parity test, which reads `ITEMS`, keeps every id), but only ids not in `RETIRED_IDS` go into `GROUPS`. Certifications register in `order` (then any task not in it). Counts, chips, "Passed" (`list[list.length-1]`, `.at(-1)`) and the Certifications tab then follow the order with no further change.
  3. `renderRoadmap` reads a task's description by its own number (`p.tasks[+id.split("-")[1]-1][2]`), not by its place in `GROUPS`, which skips retired tasks.
  4. Text: the eyebrow (line 116) becomes "24 Nov 2026 → 28 May 2027"; the countdown (line 812) changes only if question 1 says yes.
  - Known limit, accepted: between numbered phases (for example 1 Feb), the tracker's "now" panel falls back to the first phase not complete, as it does today in any gap. `r7-5-1` and `r7-5-2` still count in its "Learning resources studied" tile but are no longer shown there.

### 23.12 What M21 code goes
- `components/PhaseExtras.tsx` and `PhaseExtrasDisclosure.tsx`.
- In `lib/views.ts`: `PhaseExtrasModel`, `PhaseExtrasInput`, `phaseExtras`, `phaseExtrasIndex`, `extrasRows`, `BADGES_LINE`, `BEFORE_APPLYING_SUMMARY_PHASE`, `CardModel.extras`. `OPTIONAL_CHIP` and `certSub` / `certChipOf` stay.
- `extraFor` and `openExtras` in `lib/filter.ts`; `OPEN_PHASE_EXTRAS_KEY` and `revealPhaseExtras`; `Cert.phase` and `Cert.prep`; `Course.beforeApplying`.
- `tests/e2e/phase-extras.spec.ts` (replaced by the stage spec, 23.13) and M21's unit tests for the group.

### 23.13 Tests
Unit (Vitest):
1. **Stages**: keys unique and never `phase-…` or `cert-…`; labels, dates, facts and notes as in 23.4 word for word. The timeline (phases plus stages, sorted) starts 2026-11-24, ends 2027-05-28, and each start is the day after the previous end. Phases 1 to 6 have their old dates.
2. **Certification steps**: for each AWS certification, `order` plus its retired ids cover every task number exactly once; the titles in order equal 23.3's seven. `targetDateOf(cert.date)` equals its stage's `end`. The four other certifications have no `order` and no stage.
3. **Badge stages**: every id exists, is `badge: true`, and is in at most one list of one stage. The lists are exactly 23.4's. Every course with a `price` is in an `optional` list. "Before applying" (derived) is the 17 core ids and equals COURSES.md's list.
4. **Retired**: `retired` is exactly `["l7-5","l9-6","c3-2","c3-4","c7-2"]`, and every one is in `listTrackerItems`.
   - None of them is rendered by `roadmapView` or `certsView`, counted by `learningIds`, `milestoneIds`, `certsPassed` or the Insights projection, or offered by a picker.
   - `task-titles.test.ts`: visible counts `[7, 8, 8, 12, 6, 6, 5, 5, 5]` (62); stored counts `[7, 8, 8, 12, 6, 6, 6, 5, 6]` (64).
5. **Ids and baseline** (`tests/unit/ids.test.ts`, `baseline-ids.json`):
   - Append the 21 new ids with their titles: `c1-4` to `c1-7`, `c3-6` to `c3-9`, `c7-5` to `c7-8`, `cr33` to `cr41`.
   - Update the 9 deliberate retitles: `c1-1`, `c1-2`, `c1-3`, `c3-1`, `c3-3`, `c3-5`, `c7-1`, `c7-3`, `c7-4` (plus `k4` if question 1 says yes).
   - Retired ids keep their baseline titles.
   - Nothing removed or moved; the documented formats are unchanged (no new prefix); the tracker parity test passes after `content:sync`, with `retired` and `order`.
6. **`roadmapView`**:
   - 15 cards in timeline order with the keys in 23.4.
   - Certification cards have 7 rows in `order`, count and chip from them, "Passed" when the exam step is done.
   - Badge cards count core only, with the optional rows after them carrying the Optional chip.
   - AIP-C01's step 1 carries `r7-5-1` and `r7-5-2`.
   - No id appears twice.
   - With Certifications off, no certification card.
7. **The timeline and `pickCurrentPhase`**: 2026-12-17 → `phase-3`; 2027-02-01 → `exam-aif-c01`; 2027-02-12 → `badges-claude`; 2027-03-04 → `badges-openai`; 2027-04-01 → `exam-saa-c03`; 2027-04-12 → `badges-msft-google-mongodb`; 2027-04-20 → `phase-9`; 2027-05-10 → `exam-aip-c01`; 2027-06-01 → the first entry not complete, else `exam-aip-c01`. `defaultOpenPhases` matches Home's panel for the same day.
8. **Home summary**: the panel for each kind (label, count noun, up next in order, links); `certsPassed` with `c1-7` done and `c1-3` not → not passed, and the reverse → passed.
9. **Insights**: three countdowns (9 Feb, 9 Apr, 28 May); the projection over a stage's ids; the pace nouns; `outsideRoadmap` after 28 May.
10. **Deep-link helper**: `item-c1-4` → `exam-aif-c01`; `item-cr17` → `badges-claude`; `item-cr33` → `badges-openai`; `item-r7-5-1` → `exam-aip-c01`; `item-l6-1` → `phase-6`; `item-l7-5`, `item-c7-2`, `item-cr1`, `item-c5-1` → null.
11. **`computeVisibility`**: `openSections` holds stage keys under the 22.3 rules; "Labs only" leaves no stage row; `openExtras` and `extraFor` are gone.
12. **Courses**:
    - Four new groups.
    - Place chips and options for the badge phases.
    - Facts 41, 31 and 17.
    - `knownHours("1 h 45 min")` is 1.75; "Study 58 min + 53 min · lab assessment 45 min" is 2.6; every existing length gives its old value.
    - Meta shows "$90" and the cost note.
    - Award words replace "Badge" on cr33 to cr36.
13. **Claude export**: `retired: true` on exactly the retired ids that have progress, and on nothing else.
14. **Copy**: `ROADMAP_DESCRIPTION` and `COURSES_DESCRIPTION` match the counts and dates; `READINESS_REVIEW` as decided.

End to end (Playwright, 390 and 1280, made-up data). The full suite runs in CI; locally, run only the affected specs: the new `stages.spec.ts`, `phases.spec.ts`, `filter.spec.ts`, `disclosure.spec.ts`, `back-to-hash.spec.ts`, `courses.spec.ts`, `saving.spec.ts`, `responsive.spec.ts`.
1. The Roadmap shows 15 heads in timeline order, with the labels and counts of 23.5; only the current one is open on first visit.
2. **A certification phase**: open `exam-aif-c01` with the keyboard; the steps show "1." to "7." with ids `c1-1`, `c1-4`, `c1-2`, `c1-5`, `c1-6`, `c1-7`, `c1-3`. Tick `c1-4`: the head reads 1/7 at once, and `/certs` shows it ticked. Untick it there, and the Roadmap shows it unticked. Tick `c1-3` alone: the head chip reads "Passed".
3. **A badge phase**: tick `cr17` in `badges-claude`, and `/courses` shows it ticked. Tick `cr12`: the head's Count doesn't move, and the optional block's Count reads 1/2.
4. **A failed save** puts the box back, reverts the head's Count and shows the row's failure line.
5. **Filters**: search "AIF-C01" opens only `exam-aif-c01` and stores nothing; clearing closes it. "Not done" alone opens none. "Labs only" hides all six stages.
6. **Deep links**, on a full load and after a client navigation, also with `/certs` and `/courses` kept in the background:
   - `#item-c1-4` and `#item-cr17` open their stage and land below the sticky bar.
   - `#item-r7-5-1` opens `exam-aip-c01` and step 1's resource list.
   - `#item-l7-5` opens nothing and logs no error.
7. **Master button**: Expand all stores 15 keys; Collapse all stores `[]`. `fde-open-res` and `fde-open-labs` are unchanged.
8. **Retired**: no `l7-5` or `l9-6` row on `/roadmap`; no `c3-2`, `c3-4` or `c7-2` row on `/certs`. Phase 7 and Phase 9 read "x/5"; the AWS certification cards read "x/7".
9. **Courses**: the four new cards; cr33's meta has "$90"; cr25's place chip is "Badges · 10–16 Feb"; that filter option lists exactly the Claude stage's courses and survives a reload; Before applying "0 of 17" for a new user.
10. **Certifications**: "See it on the Roadmap (27 Jan – 9 Feb 2027)" opens `exam-aif-c01` and scrolls to step 1.
11. If the suite can set today (as the Insights seeds set times), check Home's panel and Insights' current-phase card on 2027-02-01: "Certification · AWS AI Practitioner (AIF-C01)" and "steps".
12. Screens at 320, 390 and 1280, light and dark, with no sideways scroll; the longest head ("Certification · AWS Generative AI Developer Professional (AIP-C01)") wraps between words and keeps "(AIP-C01)" whole.

### 23.14 Accessibility and contrast
- **Contrast**: no new pairs. Heads, chips, Count and bar as 22.9. The `tag` chip, `muted` notes, `ink` h3 and `accent` links on `surface` as in 2.2 (all at 4.5:1 or more in both schemes).
- **Headings**: every stage is an `h2` in the card's `section`, so heading navigation lists all 15. The optional block's `h3` reads "Optional, not counted" with a visually hidden " in {label}", and its `<ul>` is labelled by it.
- **Names**:
  - A step's tick box reads "Mark done: Mock 2, from another practice source". The same name appears in all three certification phases and on Certifications, told apart by the list's name (the card's `h2`); making the names unique stays under Later (from M21).
  - The head button's description (22.2) reads e.g. "27 Jan – 9 Feb 2027, This phase, 2 of 7 done".
- **Not colour alone**: kinds are told apart by words (the title's first word, the "Optional" chip, the h3).
- **Targets, keyboard, focus and motion**: as 22.10. Focus never moves on a tick, a filter or a deep link.

### 23.15 Later (from M23)
- The Hugging Face AI Agents course certificate, Elastic GenAI Associate and Databricks GenAI Fundamentals, as optional courses with no stage, once their lengths and prices are checked on their own pages.
- Exam facts (questions, time, pass mark, price) on the Certifications cards too.
- A "Certifications and badges only" option in the Roadmap's page filter.
- Showing the certification and badge phases in the tracker artifact's Roadmap tab, if it's ever redesigned.
- A "Jump to phase" select (22.13), now with 15 cards to jump between.

### 23.16 Owner's decisions (2026-12-17)
The owner accepted every recommendation:
1. **Readiness review** moves to **12 Mar 2027**, the end of Phase 8; `k4` is retitled "Readiness review", date text "March 7–12, 2027". Update the M21 unit test that ties it to Phase 8's end.
2. **Wave 2 (`l9-6`)** is retired from Phase 9; wave 2 is tracked on Career `k1` only.
3. **"Before applying" on Courses** means "a core badge in a badge phase" (17 courses), replacing the hand-picked 9.
4. **Old certification steps**: retitle `c1-1`, `c1-2`, `c1-3`, `c3-1`, `c3-3`, `c3-5`, `c7-1`, `c7-3`, `c7-4` to the closest new step (ticks kept); retire `c7-2` and `c3-2`.
5. **`l7-5`'s two resources** move under step 1 of the AIP-C01 phase.
6. **"Building AI Agents with MongoDB" (cr41)** uses the MongoDB University catalogue link until the owner supplies the course address.
7. **Optional badges are not counted** toward a badge phase's progress.

## 24. Projects follow the roadmap: new dates and phase tags (M24, v0.31)

The plan: the M24 row of `PLAN.md`. Owner's decisions of 2026-12-19: finish one phase before the next; each project is built in its own project phase (3, 5, 7) with what earlier phases taught, and later phases add what they teach (deploy in Phase 6, metrics in Phase 5, load testing and deeper evaluation in Phase 7); "Option B" (Phase 5 two weeks, Phase 7 three weeks). No migration, no new id, no new route. Item ids never change.

### 24.1 New dates
> Since M33 (2026-12-29) Phase 3 ends 2026-12-30 and every later date in this section is 10 days earlier (also Phases 10 and 11 of sections 26 and 27, and `READINESS_REVIEW`: 2027-03-31). The table below keeps the dates of its time.

Phases 1 and 2 keep their dates. Every phase and stage stays contiguous with the next.

| Phase / stage | Was | New |
|---|---|---|
| Phase 3 Project 1 — NexusRAG | 2026-12-16 → 2026-12-22 | 2026-12-16 → **2027-01-09** |
| Phase 4 Agents and harnesses | 2026-12-23 → 2027-01-05 | **2027-01-10 → 2027-01-20** |
| Phase 5 Project 2 — AI SRE Agent | 2027-01-06 → 2027-01-12 | **2027-01-21 → 2027-02-03** |
| Phase 6 AWS cloud and deployment | 2027-01-13 → 2027-01-26 | **2027-02-04 → 2027-02-17** |
| Stage `exam-aif-c01` | 2027-01-27 → 2027-02-09 | **2027-02-18 → 2027-03-03** |
| Stage `badges-claude` | 2027-02-10 → 2027-02-16 | **2027-03-04 → 2027-03-10** |
| Phase 7 Evaluation and Project 3 | 2027-02-17 → 2027-03-02 | **2027-03-11 → 2027-03-31** |
| Stage `badges-openai` | 2027-03-03 → 2027-03-06 | **2027-04-01 → 2027-04-04** |
| Phase 8 Portfolio and career | 2027-03-07 → 2027-03-12 | **2027-04-05 → 2027-04-10** |
| Stage `exam-saa-c03` | 2027-03-13 → 2027-04-09 | **2027-04-11 → 2027-05-08** |
| Stage `badges-msft-google-mongodb` | 2027-04-10 → 2027-04-16 | **2027-05-09 → 2027-05-15** |
| Phase 9 System design and applications | 2027-04-17 → 2027-04-30 | **2027-05-16 → 2027-05-29** |
| Stage `exam-aip-c01` | 2027-05-01 → 2027-05-28 | **2027-05-30 → 2027-06-26** |

- `READINESS_REVIEW` (`content/schedule.ts`) and the tracker countdown: **2027-04-10** ("10 Apr 2027"). The roadmap's last day: **2027-06-26**.
- Texts, word for word:
  - Tracker eyebrow and `page-copy.ts`: "24 Nov 2026 → 26 Jun 2027" / "from 24 Nov 2026 to 26 Jun 2027".
  - Tracker footer: "March 12 is a portfolio …" → "April 10 is a portfolio …".
  - CERTS `date`: AIF-C01 "By 3 March 2027 (end of its certification phase)"; SAA-C03 "By 8 May 2027 (end of its certification phase), then wave 1 of applications"; AIP-C01 "By 26 June 2027 (end of its certification phase), then wave 2 of applications".
  - CAREER `k1` date "Wave 1 from mid-May 2027; wave 2 from late June 2027"; in its desc "from mid-April" → "from mid-May" and "from late May" → "from late June". `k4` date "April 5–10, 2027".
  - `l9-4` desc: "(from mid-April)" → "(from mid-May)".
- Weekly reading weeks (`"week"` on papers and books) don't change.

### 24.2 `l3-7` retired into `l6-5`
> Since M32 (2026-12-27) this retired task is `l3-9` (`r3-9-…`, `lb3-9-…`); `l3-7` and `l3-8` are the old `l3-8` and `l3-9`. The text below keeps the ids of its time.

- `l3-7` "Portfolio v1: public deploy" is Phase 6 work (a public AWS deploy), so it joins `RETIRED_IDS` (section 23.2 rules: kept in every id list, never shown, counted or offered). It is not done in production.
- `l6-5` gets a description (third tuple field): "Portfolio v1 by 10 Feb, in the first week of this phase: public HTTPS deploy of NexusRAG, README, 2-minute demo and real eval numbers". Its title stays.
- `l3-7`'s learning resources (`r3-7-…`) show under `l6-5`, after `l6-5`'s own, as optional (not core: the deploy is on AWS, not Render), the way `l7-5`'s moved to AIP-C01 step 1 in M23; their ids don't change.
- `l3-7`'s labs (`lb3-7-1`, `lb3-7-2`) are hidden with it. `l6-5` appends one lab: `lb6-5-3` "NexusRAG README with a 2-minute demo and real eval numbers" (its first two already cover the image and the HTTPS deploy).
- Phase 3 then has 7 tasks; its count, Home, Insights and exports follow from the retired-id rules.

### 24.3 Phase tags on project tasks
- `Project` gains `phases: number[][]`, one list per task, in the tracker's `PROJECTS` (synced to the app). Values:
  - Project 1: `[[2],[3],[3,7],[3,7],[3,5,7],[3,6]]`
  - Project 2: `[[5],[5],[5],[5],[5,7],[5],[5]]`
  - Project 3: `[[7],[7],[7],[7],[7],[7]]`
- Each project task row's meta line shows them after the id: "Phase 3" for one, "Phases 3 and 7" for two, "Phases 3, 5 and 7" for three. Same text in the tracker artifact (the project rows' meta, today hidden with `meta:false`). Search matches it. No link, no colour, no new chip.
- A test checks that every project task has a non-empty list of phase numbers between 1 and 9 and that the lists' lengths match the tasks.

### 24.4 Tests
Update the tests that pin dates (`stages`, `insights`, `small-helpers`, `insights-view`, `task-titles`, `status` where it uses the real Phase 3, and the `time-zone` e2e constant) to 24.1. New tests: 24.2 (`l3-7` retired, not shown, its resources under `l6-5`, `lb6-5-3` exists), 24.3. Run only affected e2e specs locally; CI runs the full suite.

## 25. Completion date on finished phases (M28, v0.32)

Owner's request, 2026-12-23: see when a phase was actually finished, and whether that was before or after its planned end. App only. No migration, no new id, no new route, no new token.

### 25.1 Wording
A finished Roadmap card (numbered phase, certification phase or badge phase) has a second line directly under its planned dates, which don't change:

| Finished | Line |
|---|---|
| Before the planned end | "Completed 10 Dec 2026 · 5 days early" ("1 day early") |
| On the planned end day | "Completed 15 Dec 2026 · on time" |
| After it | "Completed 17 Dec 2026 · 2 days late" ("1 day late") |
| A certification phase | "Exam ticked 8 Feb 2027 · 1 day early" (same three endings) |

A certification never says "Passed on": the date is when the exam step was ticked, not when the exam was passed (10.2 F).

### 25.2 What the date is
- **Numbered phase:** the latest `doneAt` over its counted tasks, once all are done. Retired tasks don't count.
- **Badge phase:** the same over its core badges. Optional badges never matter.
- **Certification phase:** the exam step's `doneAt` alone (the last step in order), even with other steps open or ticked later, as "Passed" does.
- **The day** is the one in the person's time zone, compared with the inclusive planned end.
- **No line** when the entry isn't finished, counts nothing, or any deciding date is missing, invalid or after the person's today. Nothing explains the gap; the chip still says Complete or Passed.
- **Derived, not stored** (`entryCompletion` and `completionText` in `lib/timeline.ts`). So unticking and re-ticking an item moves the date to the new tick, and a task added to a finished phase removes the line until it is done, then dates the phase by it. Moving a phase's planned end changes early, on time or late, never the day.

### 25.3 Where and how
- **Roadmap card head:** its own line inside the sub line's element, in the same style (`type-num`, `muted`), open and closed alike, so the head doesn't change height on toggle. No colour, icon, chip, toast or animation: late is a fact, not a warning. Wraps at 320 px.
- **Screen readers:** the head button is already described by that element (22.2). A visually hidden ". " separates the two lines: "24 Nov – 1 Dec 2026. Completed 30 Nov 2026 · 1 day early".
- **Ticks:** the browser never predicts a date. On a certification or badge card, a finishing tick moves the chip at once and the line arrives with the saved answer; an untick hides it at once, and ticking again before the save answers doesn't bring the old date back; a failed save puts both back. A numbered phase's head follows the saved answer, as its chip and Count do.
- **Home's phase panel:** the same text, `type-num` `muted`, under the count, when the entry shown is finished.
- **Unchanged:** chip labels, Insights, Certifications, Courses & badges, exports, Admin and the tracker artifact.

### 25.4 Tests
- Unit (`tests/unit/completion.test.ts`): each kind; prep steps open or ticked after the exam; optional badges and retired tasks; missing, invalid and future dates; a re-tick and a task added later; early, on time, late and the singular; midnight in India and across New York's clock change; the Roadmap and Home give the same text for every entry.
- End to end: `phases.spec.ts` (finish, untick, head height, 320 px, Home) and `stages.spec.ts` (saves held and failed on a badge card; the exam step alone). They match the line's pattern, never a fixed date.

## 26. An optional phase (M29, v0.33)

**Since M30 (section 27) this is Phase 11, 25 Jul – 21 Aug 2027, with ids `l11-*`; the text below uses the new number and dates.** It was Phase 10, 27 Jun – 24 Jul 2027.

Phase 11 "Data and ML depth" (25 Jul – 21 Aug 2027) is for after the exams and applications. The rule behind every choice here: **an optional phase never makes the learner look behind or incomplete, and no exam or application date moves.** No migration, no new token, chip style or setting.

### 26.1 The Roadmap card
- Last card, a disclosure like any phase, closed until opened. Its rows, labs, search and `#item-…` links work as on any phase.
- **Chip:** the outlined "Optional" (as on optional badges) before, during and after its dates; "Complete" at 3/3. Never Upcoming, This phase or Behind.
- **Dates:** "Suggested: 25 Jul – 21 Aug 2027".
- **Completion line (section 25):** "Completed 10 Aug 2027", with no early, on time or late.
- **Note,** at the top of the open card: "Optional, not counted in your roadmap progress. Applications and exams come first; do any part, any time, or skip it."
- **Exam line,** at the end: a link, never a row to tick: "Exam: Databricks Certified Generative AI Engineer Associate. Its steps are on Certifications." It goes to `/certs#item-c8-1`, and hides while the Certifications section is off, as certification phases do.

### 26.2 Everywhere else
- **Never counted:** its tasks and learning resources (code or admin-added) are in no total: milestones, Technical learning, Learning resources studied, the Roadmap's navigation count.
- **Never current:** Home's panel, Insights' current phase and the phase opened on a first visit skip it, even inside its dates.
- **Never the end:** the journey ends with the last required phase (24 Jul 2027 since M30) on Home, in Insights ("The roadmap's last phase ended on…") and in the admin form's paper weeks.
- **Home:** once every required phase, certification phase and badge phase is complete, "Optional next: Phase 11 · Data and ML depth" shows under Up next and links to the card. Before that, and once Phase 11 is done, Home doesn't mention it.
- **Unchanged:** optional certifications still count in "Certifications passed". A tick in Phase 11 counts in the weekly numbers and streak, like any tick.
- **The tracker artifact** follows the same rules for its chip, current phase and totals, and shows the note and "Suggested:". It has no exam line and no "Optional next".

### 26.3 Data and code
- `optional: true` on the phase in the tracker's `PHASES`; the timeline entry's flag is `isOptional` (its `optional` already means a badge phase's optional ids).
- One filter, `required()` in `lib/status.ts`, is behind `pickCurrentPhase`, `journeySpan` and `nextOptional`; `inOptionalPhase` (`lib/timeline.ts`) keeps its ids out of totals. New code that asks "which phase", "when does it end" or "how much is left" uses these.
- The note and the phase's certification (`PHASE_EXAM`) are in `content/page-copy.ts`.

### 26.4 Tests
- Unit (`tests/unit/optional-phase.test.ts`): 24 and 25 Jul, 10, 21, 22 and 28 Aug 2027, with required work open and complete; totals, dates, wording, Home's link, and the tracker's own code.
- End to end (`phases.spec.ts`): the card at phone and desktop width, its exam link, a deep link.

## 27. FDE portfolio projects, and the optional phase becomes Phase 11 (M30, v0.34)

Owner's request, 2026-12-24 ("Add as Phase 10"). Content only: no migration, no new token, component, route or id prefix.

### 27.1 The new Phase 10
- **"FDE portfolio projects", 27 Jun – 24 Jul 2027, required.** It starts the day after AIP-C01's certification phase and behaves like any required phase: counted, current inside its dates, Behind after them while a task is open.
- Six tasks (`l10-1` to `l10-6`), all Lab tasks with two labs each: two for Project 4, two for NexusRAG, one for the SRE agent, one for evals.
- **The journey ends on 24 Jul 2027** (was 26 Jun) on Home, in Insights, in the admin form's paper weeks, in the Roadmap page's description and in the tracker's heading. No exam, badge, career or other phase date moves.
- **Description:** "Ten numbered phases, three certification phases and three badge phases, from 24 Nov 2026 to 24 Jul 2027, then an optional Phase 11. …" (replaces the first sentence in 23.10).

### 27.2 The optional phase
"Data and ML depth" keeps its content, its rules (section 26) and its exam line to `/certs#item-c8-1`. It is now Phase 11, "Suggested: 25 Jul – 21 Aug 2027". Home's line is "Optional next: Phase 11 · Data and ML depth".

### 27.3 The one-time id exception
Ids come from positions and are append-only, because saved progress is stored under them. M30 moved `l10-1` to `l10-3`, and their `r10-*` resources and `lb10-*` labs, to `l11-*`, `r11-*` and `lb11-*`, and gave the old ids to new content. That was safe only because the PM checked production on 2026-12-24, the day M29 shipped, and found no saved row for any `l10`, `r10`, `lb10` or `xr10` id (tables `progress`, `progress_event`, `plan_entry`, `learning_topic`, `content_suggestion` and `content_item`, and the tracker artifact's own `progress` collection). **Ids are frozen again from M30:** append only. `baseline-ids.json` pins the new ids.

### 27.4 Projects
- **Project 4 — AI Legacy Migration** (`p4-1` to `p4-6`), every step in Phase 10. The Projects page, Settings, Home's tile and the navigation count four projects.
- Appended: `p1-7` and `p1-8` (NexusRAG), `p2-8` (SRE agent), all Phase 10. A project whose earlier steps are all ticked is no longer complete until these are.
- The tracker's project totals come from `PROJECTS.length`.

### 27.5 Tests
- Unit: `portfolio-phase.test.ts` (required, counted, current from 27 Jun, Behind after 24 Jul, no duplicate links, no hardcoded project total); `optional-phase.test.ts` moved to Phase 11 and its dates.
- End to end: `phases.spec.ts` (17 cards, Phase 11's card), `lab-tag.spec.ts`, `projects-follow-roadmap.spec.ts`.

## 28. A large task's parts (M31, v0.35)

One roadmap task can hold several pieces of work that must be done in order. Its row then shows **"Parts (3, in order)"**. Text only: parts have no ids, ticks, links or counts, so no total, date or saved progress changes. App only; the tracker artifact shows the task's description, resources and nothing of the parts.

### 28.1 Content
- `web/content/parts.ts`, keyed by task id (never a retired task). A part has a title, an optional `why`, an optional `learn` list, and the numbers of its labs and resources (the last part of their ids).
- Every code-defined lab and resource of the task is in exactly one part. Resources an admin adds in the app are not in any part; they show in the resource list only.
- `l3-5` has three parts, a description, four more core resources (`r3-5-3` to `r3-5-6`) and two more labs (`lb3-5-3`, `lb3-5-4`).

### 28.2 The disclosure
- **Place:** after the action cell, above Learning resources and Labs, in the same column. `components/TaskParts.tsx`, a Server Component.
- **Element:** a native `<details>`, as "Show as table" in Insights (10.5): closed on every load, nothing stored, no client code.
- **Button:** caret and "Parts (3, in order)" in `small` semibold `accent`, at least 44 px tall, the global focus ring. The count comes from the content. Its accessible name is "Parts (3, in order) for {task title}".
- **Body:** a `sunk` box with a `line` border, as the resource list. An `<ol>` without numerals (the titles say "Part 1"), a `line` between parts. Each part: title in `body-strong`; "**Why:** …"; "**What to learn**" over a bullet list; "**Labs:**" and "**Resources:**", then one line each, "lb3-5-3 · title". A line with no content is left out. Text stops at 34em and wraps.

### 28.3 Search
The Roadmap search finds the task by its parts' titles, reasons and learning points. The disclosure stays closed. Labs and resources are found through their own rows, as before.

### 28.4 Tests
- Unit: `parts.test.ts`. End to end: `task-parts.spec.ts` (phone and desktop).

## Later (not M1 to M3)

**M8 Job applications:** v0.14, specified in 11.15 (M8a); the earlier sketch here (route `/applications`, seven statuses, a desktop table) is replaced by it.

**From M8a (v0.14), not in M8a:**
- Out of scope in `M8-DESIGN.md`: an Insights card (applications per week, stage conversion, time in stage, from the stage history), reminders when a next step is due, Home showing the next job step due, contacts, interview dates as calendar events, salary, files, importing from LinkedIn or a spreadsheet.
- A gentle, non-blocking line under Contact when it looks like an email address or a phone number ("This looks like an email address. Keep just a name or a profile link."), if people keep typing them despite the hint.
- A warning when leaving `/jobs/{id}` with unsaved changes (as for the Content form).
- Remembering per device whether "Closed (N)" is open.
- Sorting choices on `/jobs` (by company, by date applied).

**Scaler: open the new current module once.** When the course moves on to the next module, add that module to the stored open list once (and remember that it was added), so the new module is open without undoing the owner's other choices. Today, once anything is stored, the new current module stays closed until the owner opens it, as in the tracker.

**From D1 (v0.4), not planned yet:**
- `/login` offline: a warning banner "You're offline. Signing in needs a connection." and the button disabled.
- More items in the account panel when they exist. (v0.5: Settings and Admin went to the sidebar and the More sheet instead, section 3.5; data export and the privacy page are reached from Settings.)
- A right-hand column on Home from 1440 px, once M5 gives it something to show (weekly insights); until then Home stays one 960 px column. v0.8: still Later. M5a gives Home one link line (section 10.7), not a block worth a column, and Insights itself stays one 960 px column (section 10.1).
- A sticky phase index beside `/roadmap` on wide screens. (v0.29: see the "Jump to phase" proposal, 22.13.)
- A favicon that switches colour with the browser theme.

**From M4b (v0.5), not in M4:**
- Settings: the personal time zone (M5c). v0.11: the weekly goal is specified as M5b (10.10). The time zone waits because every date in the app (Home, Roadmap's "This phase" and "This week" chips, the midnight refresh, Insights, Admin) is worked out in IST, so a per-person zone has to change all of them together (`M5-DESIGN.md`, "M5b: weekly goal"). When it comes, it gets its own card or a row under Weekly goal, and the Insights description and week labels follow the zone (10.9, question 4). v0.12: specified in 10.11 (M5c); it leaves Later.
- Google sign-in (after M4, owner decision 2026-11-26): a second full-width secondary button "Continue with Google" under the GitHub button on `/login`, with the fine print rewritten per provider; the delete confirmation would then need something other than the GitHub username (for example typing "delete").
- Email notices (for example "You're in" when someone is let in from the waitlist). Until then the waitlist page says to check back.
- A one-time "You're in" banner on Home for someone just let in from the waitlist.
- Users table: sorting (last active, most done) and an export of the counts.
- Admin: deleting a suspended account on request (today only the person can delete their own account; see open questions).
- Not storing the email address at all (GitHub shares it, but nothing uses it).
- A bot check before taking a place (minimum GitHub account age, or a challenge), only if bots fill places (`M4-DESIGN.md` section 7).

**From Courses & badges (v0.7), not planned:**
- A Courses switch in Settings, if people ask to hide it (`COURSES.md` build notes: needs a `user_settings` column and a migration). Then the 3-tile Home grid returns (section 5, tile grid) and Courses joins the hidden-section banner and the first-visit sentence.
- The Badge tag reading "Badge earned" once the course is ticked (only from the tick: the app can't check the badge itself).
- Grouping the page filter's phase options under an `<optgroup label="Roadmap phase">`.

**From M6a (v0.9), not in M6a:**
- M6b (needs the owner's yes, `M6-DESIGN.md`): browser push, opted into from Settings ("Turn on notifications", with the iPhone Home Screen note), a per-kind on/off, and learners suggesting resources into an Admin queue. v0.10: push is specified in 11.13. Still later: the per-kind on/off and learner suggestions. v0.13: learner suggestions are specified in 11.14 (M6c).
- Search on the Content list (by title or link), once there are enough items to need it.
- A warning when leaving the add or edit page with unsaved changes.
- A notification popover on desktop, if leaving the current page to read notifications turns out to annoy.
- Badge updates without navigation (polling or push).

**From M6b (v0.10), not in M6b:**
- A per-kind on/off ("New reading", "New learning resources"), as `PLAN.md` section 14 lists (11.13, open question 1).
- Renaming a device in "Your devices", and a "last notified" date on each row (`last_success_at` is stored but not shown).
- Tapping a notice marks that notification as seen in the app, so the bell's badge drops too.
- A line on `/notifications` pointing to Settings: "Get these on your phone too: turn on notifications in Settings."
- Keeping the `#item-…` part through sign-in, so a signed-out tap still lands on the row.
- v0.9.1 idea from the build review: lead resource notifications with the item, "New resource: {title}", with "For {task title}" on the date line. A long task title currently pushes the item's title to the end of a two- or three-line link at 390 px. It needs the back end's sentence builder and the Publish dialog to change together, so it waits for the owner.

**From M6c (v0.13), not in M6c:**
- Out of scope in the plan: telling admins about new suggestions (push or in-app), admin replies to learners, voting, undoing a decline, suggestions for anything but papers, books and learning resources.
- A "Suggestions" link in the More sheet and the sidebar, if learners look for their list (11.14.12, question 1).
- Telling a learner when something they suggested is published ("Your suggestion was added"), beyond the notification everyone gets.
- On an admin card, "1 other person suggested this link too", grouping waiting suggestions with the same link.
- A "Suggest something" button on a task with no resource list, if a task ever has none (all 57 have one today).

**From Insights (v0.8), not in M5a:**
- M5c: a personal time zone (above, "From M4b"). The weekly goal (formerly here as M5b) is specified in 10.10. v0.12: the time zone is specified in 10.11.

**From M5c (v0.12), not in M5c:**
- A link from the Insights description to `/settings#time-zone` ("Change it in Settings"), with the arrival behaviour the Weekly goal card has (10.10.2).
- Export key and device times on Settings in the person's zone instead of IST (10.11.9, question 1).
- Scaler's "Next class" saying "Today" and "Tomorrow" by the person's day, while the time stays in IST (10.11.9, question 2).
- Out of scope in the plan: picking a zone on sign-up, class times in the person's zone, a Sunday week start, time zones on Admin pages.
- A goal history, so past weeks are compared with the goal that applied then, not today's (10.10.4, sub line). Needs a table of goal changes.
- Hover or tap details on a heatmap day or a bar (a small popover with the date and counts). Left out because the tables already give every number and a popover needs client code and its own focus rules.
- A phase burn-up line, if the weekly chart isn't enough (`M5-DESIGN.md`, out of scope).
- A key that filters the chart to one kind.

**From stars (v0.15), not in v0.15:**
- A page with every starred item from all sections, if the per-section "See all" links (12.11) aren't enough.
- Ticking, unstarring or marking In progress straight from Home's Starred card or Insights' In progress card.
- A short In progress card on Home, under the NowPanel, if the Insights card is too far away (12.11).
- A history of In progress (today only the latest start is kept, so restarting resets the age).
- A sign that a closed resource list or Scaler module holds starred items (for example "· 2 starred" on the Learning resources button).
- Keeping a changed row in place under a filter it no longer matches (Starred, Not done, Done) until the filter changes, so an accidental tap can be undone on the spot. The owner chose to keep today's behaviour for M9 (12.1).

**From M10 (v0.16), not in M10a:**
- Out of scope in `M10-DESIGN.md`: reminders when a revision is due (push or in-app), a "Revise" chip on the linked item's row and adding a topic from an item's row, an Insights card for revisions (per week, Good rate, topics learned), the Weekly plan, quiz questions and answers, flashcards, the app running a quiz, importing Markdown.
- Editing or deleting a single revision, and editing or deleting a weak area (13.18, question 8).
- Recording a revision from Home's "Revision due" card.
- A searchable item picker (combobox) instead of the two selects, if the Item list is too long to scroll on a phone.
- Remembering per device whether "Learned (N)" and "Resolved (N)" are open.

**From M11 (v0.17), not in M11a:**
- Out of scope in `M11-DESIGN.md`: spotlights that point at real controls, per-page tips ("What's this page?"), a Getting started checklist card on Home, a video or help centre, tours for admins, translating the tour.
- A step that depends on one switchable section (for example a Jobs or learning log step that shows only when that section is on); the step list and counter already allow it (14.14, question 1).
- A "Show me" on step 6 to Notifications or Settings, if people look for one.

**From M12 (v0.18), not in M12a:**
- Out of scope in `M12-DESIGN.md`: Claude adding to the plan (M12b), a "Plan this week" action on every item row, reminders for planned entries or due revisions, calendar sync, time blocks and study hours, reordering entries by dragging, recurring tasks, an Insights card for plan completion over time.
- A "Plan for Wednesday" button in each day card that opens the Plan something Dialog with that day chosen.
- A link on the class row to the Scaler page, and on a "Not shown: section off" row to Settings.
- A "From last week" mark on entries that were moved in.
- A weekly goal line on past weeks, once there is a goal history (15.19, question 17).

**From M14 (v0.19), not in M14:**
- Recheck the path page when it can be opened, then fill in cr30 to cr32's lengths and badges and drop their length notes (a content change, 16.5).
- The path's progress on Home or Insights (a tile, or a line under "Courses done"), if the owner wants it there too.
- "Step 4 of the Claude FDE path" in the provider cards, so a row says where it sits in the path without switching views.

**From M15 (v0.20), not in M15:**
- Let the Weekly plan's Plan something search match description words, with the matching words shown under the result (17.8).
- A shorter description on done task rows (for example, hidden behind "Show the task's description"), if long done rows get in the way.

**From M21 (v0.28), not in M21:**
- A line in Home's phase panel naming what the current phase holds besides tasks ("Also this phase: AIF-C01 exam · 6 badges"), linking to the open group.
- "Before applying x/9" on Insights or as a Home tile, if the Courses fact and the Phase 8 line aren't enough.
- A "Certifications & badges" option in the Roadmap's page filter, to list only the groups' rows.
- Make the step names on Certifications unique for screen readers ("Mark done: Pass exam, SAA-C03"), here and in the groups.
- Show the certifications' exam phases and the badges in the tracker artifact's own Roadmap tab, if the artifact is ever redesigned.

**From M22 (v0.29), not in M22:**
- "Jump to phase" in the Roadmap's sticky bar (proposed in 22.13; the owner decides after a week of use).
- Browser find-in-page reaching closed phases and modules (`hidden="until-found"`), once React renders that value.
- The sticky toolbar on other long pages (Reading, Scaler, Courses & badges), and a "Collapse all" on Scaler.
- Keeping the save-failed and offline banners in view (in or under the sticky bar) while scrolling a long list.
- Sticky phase heads under the bar, so a long open phase can be closed without scrolling back up.

**Other ideas, not planned:** a light, dark or system theme switch; a "Jump to current phase" link on `/roadmap` (v0.29: see 22.13); a sticky toolbar on other long pages (v0.29: planned for `/roadmap`, section 22); search across all sections; the installable phone app from the plan's list; a browser "leave page?" warning while a note change is unsaved, or keeping unsaved note text in the browser until it saves (text typed offline is lost if the page closes first); a "Go to it" action on the save-failed banner that scrolls to the first failed item.
