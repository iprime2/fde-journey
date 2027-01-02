# FDE Journey web app: plan (v0.1, for approval)

Status: approved on 2026-11-25 (decisions in section 11). M0 in progress. Facts marked "checked" were looked up on 2026-11-25 and can change.

## 1. Goal
One private web app, reachable from any device, that tracks the whole AI and FDE journey: roadmap, learning resources, Scaler classes, certifications, projects, career steps and notes. It replaces the current tracker (a single HTML page published as a Claude artifact) and leaves room for sections the artifact cannot hold.

## 2. What exists today
- `tracker/fde-journey-tracker.html`: one file with the content (phases, tasks, resources, Scaler modules, certifications, projects, career) and the UI.
- Progress is saved in the artifact's database, one record per item id (`l1-1`, `r1-1-3`, `s2-4`, `journal` and so on) with `done`, `note`, `link`, `doneAt`, `updatedAt`. Only a handful of records exist so far, so moving them is easy.
- Claude sessions can read that database directly. A self-hosted app loses this unless we rebuild it (see M3).

## 3. Is it worth building?
| | Stay on the artifact | Own Next.js app |
|---|---|---|
| Works today | Yes | No, must be built |
| Sign-in | Through claude.ai | Own sign-in, own address |
| New sections (job applications, learning log, weekly plan, charts) | Awkward in one HTML file | Natural |
| Private mentor notes reachable from cloud sessions | No | Yes, behind sign-in |
| Upkeep | None | Accounts, updates, free-tier changes |
| Claude can read progress | Built in | Needs an export endpoint |

Recommendation: build it, but keep the artifact live until the new app does everything the artifact does (M3).

## 4. Decisions proposed
| Topic | Proposal | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript) | Front end and server code in one project. 16.x is the active long-term-support line (checked). |
| Folder | `web/` in this repo | Keeps the app apart from skills and the old tracker. The hosting project points at this folder. |
| Styling | Tailwind CSS 4, carrying over the tracker's current look (teal accent, light and dark) | Familiar, and already tested on a phone. |
| Database | Postgres on Neon, added through the Vercel Marketplace | Free plan is enough for one user (checked: about 1 GB storage and 100 compute-hours a month, sleeps after 5 idle minutes). Postgres matches Scaler Module 1 and NexusRAG. |
| Database access | Drizzle ORM with SQL migrations kept in the repo | Typed queries, readable SQL. |
| Sign-in | Better Auth with GitHub sign-in, limited to the owner's account | Auth.js (NextAuth) is now maintained by the Better Auth team and its docs point to migration (checked), so a new app should start on Better Auth. |
| Hosting | Vercel Hobby | Free for personal, non-commercial use (checked). One build at a time. |
| Content | Roadmap content stays in typed files in the repo (`web/content/`) | It is not personal, and changes stay reviewable in pull requests, as today. |
| Personal data | Only in the database | This repo is public. No progress, notes or secrets in code. |
| Tests | Vitest for logic, Playwright for the main flows, an in-process Postgres (PGlite) for local runs | No database server needed to develop or test. |
| CI | GitHub Actions on pull requests that touch `web/`: lint, type check, tests, build | The repo has no CI today. |

Item ids do not change. A test will fail the build if any existing id is missing or duplicated.

## 5. Architecture
```
Browser (phone or laptop)
   |  HTTPS
Next.js on Vercel
   |- proxy.ts            before any page: no cookie -> /login; waitlisted -> /waitlist; suspended -> /login (one status query)
   |- Server Components   read content files + progress, render pages
   |- Server Actions      save ticks, notes, links (each one checks the session)
   |- /api/auth/*         Better Auth (GitHub sign-in)
   |- /api/export         read-only JSON for Claude sessions, token-protected (M3)
   |
Postgres (Neon)           progress, sign-in tables, later feature tables
```

Proxy cost: one indexed status query (session token to user status) per page navigation, prefetch and Server Action for signed-in visitors; if that ever matters, the lever is a short-lived signed status cookie that `/waitlist` refreshes.

Folder layout:
```
web/
  app/          pages: dashboard, roadmap, scaler, certs, projects, career, login
  components/   shared UI pieces
  content/      phases, resources, scaler, certs, projects, career (public data)
  db/           schema and migrations
  lib/          ids, progress logic, auth helpers
  tests/        unit and end-to-end tests
  docs/         this plan, design spec, setup guide
```

First tables:
```
progress(item_id text primary key, done boolean, note text, link text,
         done_at timestamptz, updated_at timestamptz)
user, session, account, verification   -- created and managed by Better Auth
```
Later tables arrive with their features (for example `applications`, `log_entries`, `quiz_results`).

## 6. Security and privacy rules
1. Every page and every save sits behind sign-in. Only the owner's account is accepted.
2. Saves are validated on the server. Links must be `https`.
3. Secrets live in the host's environment settings, never in the repo. `web/.env.example` lists the names only.
4. No personal content in the repo: no progress, notes, quiz answers or contact details. Test data is made up.
5. The export endpoint for Claude is read-only and needs its own token.

## 7. Milestones (one pull request each)
| # | Milestone | Done when |
|---|---|---|
| M0 | Plan approved; role agents, a conventions skill and the design spec added | This plan is approved, the agent files and `web/docs/DESIGN-SPEC.md` are merged |
| M1 | App skeleton and read-only parity: dashboard plus the six sections (roadmap, reading, Scaler, certifications, projects, career), rendered from `web/content/` | Runs locally, matches the tracker's content, id test passes, CI is green |
| M2 | Database, sign-in and saving: ticks, notes, links, weekly notes, resource ticks; import script for the existing records | End-to-end tests pass against the local database |
| M3 | Go live: hosting, database and sign-in set up; export endpoint for Claude; cut-over | The owner uses the new app for a week with no gaps; then the artifact is frozen and `CLAUDE.md` is updated |
| D1 | Design refresh (runs alongside M3): logo, modern sign-in page, account menu with the GitHub avatar, then a whole-app visual pass. Phase 1 (logo, sign-in page, account menu, responsive fixes) built and reviewed 2026-11-26; phase 2 is the whole-app visual pass | Screens reviewed at 320, 390, 768, 1024, 1440 and 1920 px wide, phone landscape included, light and dark, with no sideways scroll |
| M4 | Multi-user (section 12) | Two test users can never see or change each other's data (tests prove it); the owner's data is kept; sign-up is invite-only |
| M5 | Insights dashboard (section 13; scope in `docs/M5-DESIGN.md`) | M5a: weekly charts, streaks, active days, phase and cert progress per user, no migration. M5b: weekly goal (approved and built 2026-12-06, migration 0006). M5c: personal time zone (chosen 2026-12-06, migration 0007; scope in `docs/M5-DESIGN.md`) |
| M6 | Admin-added resources and notifications (section 14; scope in `docs/M6-DESIGN.md`: M6a in-app, M6b push) | An admin adds a reading resource or a learning resource from the app; it appears for every user without a deploy; users get an in-app notice, and a browser push if they opted in. M6c: learners suggest items into an Admin queue (chosen 2026-12-06, migration 0008) |
| M7 | Community: share milestones and talk (section 15). Later, after M6 | Opt-in profiles, milestone posts, a forum with replies, reporting and moderation; nothing is shared unless the person chooses to |
| M8+ | New sections, one at a time (job applications first) | Each has its own short design note first. M8a: job applications (chosen 2026-12-09, migration 0009; scope in `docs/M8-DESIGN.md`, approved 2026-12-09) |
| M9 | Stars: mark any item as important (design spec section 12). Scope approved by the owner 2026-12-09: a star and an "In progress" toggle on every item, "Starred" and "In progress" filters on each page, a "Starred" card on Home and an "In progress" card on Insights; migration after 0009 | A user stars and unstars items on every section; the filter and the Home card show them; stars stay private and don't count as Insights activity |
| M10 | Learning log and spaced revision (candidate section 3; scope in `docs/M10-DESIGN.md`, approved by the owner 2026-12-09; migration 0011) | A person keeps topics, revision results and weak areas in a private Log section, sees what is due on Home, and a Claude session reads the log from the export and adds to it through `POST /api/log` with a write-enabled key |
| M11 | Welcome tour (owner's request 2026-12-09; scope in `docs/M11-DESIGN.md`, approved by the owner 2026-12-09; migration 0012) | A new user gets a short, skippable stepped tour on first reaching Home; anyone can replay it from Settings; existing users get a one-time banner instead of an interruption |
| M12 | Weekly plan (candidate section 2; owner chose it 2026-12-10; scope in `docs/M12-DESIGN.md`, approved by the owner 2026-12-10; migration 0013) | A person sees the week's classes, due revisions and job next steps on `/plan`, plans items and short tasks for the week, ticks them, is offered last week's unfinished entries, and sees today's part on Home; a Claude session reads the plan from the export (writing it is M12b) |
| M13 | Cross-device freshness (owner's request 2026-12-11: a tick made on the phone did not show on an open laptop tab until a reload). Owner chose a refresh on return over server-sent events (SSE would hold a Vercel function per open tab and keep the Neon compute awake for LISTEN/NOTIFY). No migration | An open page reloads its data quietly when its tab becomes visible or gets focus, and once a minute while it stays visible; at most once every 30 seconds; never while the person is typing or a dialog is open; the minute check pauses when offline or after 15 minutes without interaction; drafts and unsaved input survive a refresh (tests prove it) |
| M14 | Claude FDE path (owner's request 2026-12-11, plan approved the same day): Anthropic's "Claude Forward Deployed Engineer path" (Partner Academy, 11 courses in Build 9 and Deliver 2) shown on Courses & badges. Three missing courses appended (Claude Platform and Model Foundations, Delivery Methodology, Driving enterprise adoption of Claude); the existing "Choosing a Claude model for work" (cr29) stands in for "Choosing the right Claude model". Details not confirmed from the path page say "see path page", never a guess. No migration | Courses & badges shows a path card with progress out of 11 split into Build and Deliver, linking to the official path page; each of the 11 courses carries a path label; a filter shows only the path's courses in path order; partner-only courses are labelled as such; existing ids and progress are unchanged (tests prove it) |
| M15 | Short roadmap task titles (owner's request 2026-12-14, short titles approved the same day): each roadmap task gets an optional description, and the 14 tasks with titles over 80 characters get a short title, their full current text moving word for word into the description. Short titles: l1-6 "Token counting and cost per call", l1-7 "Structured-extraction test", l2-6 "NexusRAG one-page design doc", l3-7 "Portfolio v1: public deploy", l3-8 "NexusRAG handover doc and demo script", l4-7 "Prompt-injection and permission basics", l4-9 "Agent test suite", l4-10 "Claude SDKs: Messages API and Agent SDK", l4-11 "OpenAI SDKs: Agents SDK and Codex SDK", l4-12 "Run an open-weight model locally", l5-5 "AI SRE agent: design and handover docs", l5-6 "Ticketing or Slack connector", l6-6 "Customer security note for AWS", l7-6 "AI Research Agent: design and handover docs". Ids and order unchanged. No migration | Roadmap rows show the short title with the description beneath in muted text, in the app and in the tracker artifact; search matches words in the description; the Claude export carries the description; no task title is over 80 characters (a test enforces it); existing ids and progress are unchanged (tests prove it) |
| M16 | Lab tag on roadmap tasks (owner's request 2026-12-15, "complete on priority and merge once CI is green"): roadmap tasks where you build, run or deploy something get a "Lab" chip, so it is clear which ones are hands-on work and which are study. Rule: a task is a lab when its result is something that runs (code, an experiment, an eval run, a deployment); study topics, docs (design, handover, security note) and career steps are not. The 27 labs: l1-5, l1-6, l1-7, l2-5, l2-7, l2-8, l3-1, l3-2, l3-3, l3-4, l3-6, l3-7, l4-6, l4-7, l4-9, l4-10, l4-11, l4-12, l5-1, l5-2, l5-3, l5-4, l5-6, l6-5, l7-3, l7-4, l8-3. Data: a `LAB_TASKS` list of task ids in the tracker, next to `RESOURCES` (also keyed by task id). No migration | Each of the 27 tasks shows a "Lab" chip in the app and the tracker artifact; searching "lab" finds them; no other task has the chip; ids and progress unchanged (tests prove it) |
| M16b | "Labs only" filter on the Roadmap (owner's request 2026-12-15): the Roadmap's Toolbar gets the page filter Courses already has, with "All tasks" and "Labs only" (`?tag=lab`). Lab tasks and their learning resources carry the tag `lab`; it combines with search and the status filter. Design spec 18.5. No migration | "Labs only" shows exactly the 27 lab tasks; it combines with "Not done" and search; `?tag=lab` survives reload; "Clear search and filter" resets it; nothing else on the page changes (tests prove it) |
| M17 | Item ids on rows (owner's request 2026-12-15, "add the number on the front end so I can reference it in the chat"): every ItemRow shows its id (`l2-6`, `r1-1-3`, `s3-4`, `cr12`, …) at the start of its meta line, as a button that copies it; search matches ids. Not on weekly notes, Jobs, summaries or the tracker artifact. Design spec section 19. No migration | Every row on every section page shows its own id; tapping it copies the id and says "Copied" without ticking the row; searching an id finds its row; ids, progress and exports unchanged (tests prove it) |
| M18 | Lab row and resource-bar states (owner's requests 2026-12-15: "have an item for a lab so we can track if the user was able to complete the lab", chose a separate Lab row; and different progress-bar colours for partial, core done and all done). Each of the 27 Lab tasks gets a Lab row, id `lb{phase}-{task}`, app only, its own tick, note, star and In progress, link and title from `web/content/labs.ts` (today only l2-5 → ai-engineering-labs lab 01). Labs count in the roadmap done section for activity charts but not in task or phase counts. The learning-resources bar shows empty, in progress, core done or complete. Design spec section 20. No migration | A lab can be ticked without ticking its task and the reverse; existing counts are unchanged (tests prove it); the bar's state shows in colour, text and to screen readers |
| M19 | Several labs per Lab task (owner's request 2026-12-15: "the hands-on lab should be per subtopic … having separate tick box make it more clear"; chose "several labs per task"). Ids become `lb{phase}-{task}-{n}` (the two-part M18 ids are retired; production had none saved). `web/content/labs.ts` lists 55 labs across the 27 Lab tasks, drafted by Claude for the owner to adjust. A "Labs a/b" group under the learning resources. Counting as in M18. Design spec v0.25 section 20. No migration | Each lab ticks on its own and never ticks the task; old ids are rejected; task, phase and resource counts unchanged (tests prove it) |
| M20 | The Labs group becomes a disclosure (owner's request 2026-12-15: "Could you make the labs collapsible?"): "› Labs 1/3" like Learning resources, closed by default, remembered per task on the device under `fde-open-labs`; a search or filter matching a lab opens it (never the resource list); a link to `#item-lb…` opens it and scrolls to the row. Design spec v0.26 section 20. No migration | Closed by default, open state survives a reload, a lab match opens only the Labs group, deep links reveal the row (tests prove it) | Follow-up the same day at the owner's request: "Not done" on its own leaves the Labs groups closed; a search or "Labs only" still opens a matching group (spec v0.27).
| M21 | Certifications, badges and system design in the roadmap (owner's request 2026-12-16, chose "Phases plus Phase 9"; final decisions the same day). Applications come in two waves: wave 1, a short targeted list once AIF-C01 and SAA-C03 are passed (about mid-March 2027); wave 2, the full push once AIP-C01 is passed (about May 2027); this replaces "applications never wait for certifications". New **Phase 9 "Certifications, system design and applications"**, 2027-02-16 to 2027-04-30, tasks l9-1 to l9-6: classic system design, AI system design, timed system design mocks, wave 1 applications, adding each certification and badge to CV, LinkedIn and portfolio, wave 2. `l8-5` is retitled "Prepare the application kit: target list, CV, LinkedIn and cover note"; career `k1` gets the two waves as its date and description. Certifications get an exam phase and prep phases (`phase`, `prep` on CERTS) and new date texts: AIF-C01 exam in Phase 6 by 26 Jan 2027; SAA-C03 exam in Phase 9 by 15 Mar, prepared in 6; AIP-C01 exam in Phase 9 by 30 Apr, prepared in 6 and 7; NCA-GENL after AIP-C01 if time allows (no phase). Each phase card ends with a "Certifications & badges" group, closed by default and remembered per phase under `fde-open-phase-extras`: the certifications whose exam is in that phase (their steps as rows with the same `c{n}-{t}` ids, so one tick shows on both pages), a "Prepare here for …" line per certification prepared there, and the phase's badge courses (same `cr{n}` ids) marked "Before applying" (cr4, cr5, cr17, cr18, cr20, cr25, cr26, cr27, cr28, flag `beforeApplying`) or "Optional"; Phase 8 adds "Badges to earn before applying: x of 9". Courses & badges gets the "Before applying" chip, fact and filter (`?tag=before-applying`). The roadmap now runs 24 Nov 2026 to 30 Apr 2027; the 15 Feb readiness review stays as a checkpoint. Design spec v0.28 section 21. No migration | Phase 9 shows its six tasks; the group shows in every phase that has a certification exam, a prep line or a badge, and nowhere else; ticking a step or badge in it ticks the same item on Certifications or Courses & badges and the other way round; phase counts, Home's phase panel and Insights' phase projection count tasks only; Insights counts down to 26 Jan, 15 Mar and 30 Apr; a search match opens only its group, "Not done" alone opens none; `/roadmap#item-c1-2` and `#item-cr25` open the group and scroll to the row; existing ids and progress are unchanged, `l8-5` keeping its id under its new title (tests prove it) |
| M22 | Collapsible phases and a sticky toolbar on the Roadmap (owner's request 2026-12-17: "make each phase collapsible … a master button … fix the search field and filter section"). Each phase card becomes a disclosure like the Scaler module card: the head (title, dates, status chip, count and a small progress bar) always shows. Open state is remembered per phase on the device under `fde-open-phases`; on first visit only the current phase is open (owner's decision 2026-12-17). A search or filter opens the phases with matches without storing anything; "Not done" alone opens none. A "Collapse all" / "Expand all" button in the toolbar changes the phases only (not the resource lists, Labs or Certifications & badges groups) and is stored. On `/roadmap` the toolbar (search, "Show", "Filter by task type", the button) is sticky at phone and desktop widths (not below 360 px or in phone landscape). Deep links open the phase, then any inner group, then scroll the row under the bar. Counts, Home, Insights and the readiness review unchanged. Design spec v0.29 section 22. No migration, no new ids | Only the current phase is open on first visit; heads open and close with the keyboard and survive a reload; Collapse all / Expand all close and open every phase, are remembered and leave inner groups' storage untouched; a search opens only matching phases without storing; "Not done" alone opens none; `#item-l…`, `#item-r…`, `#item-lb…`, `#item-c…` and `#item-cr…` links open their phase (and group) and land below the sticky bar; a tick inside an open phase neither closes it nor scrolls; the bar stays in view after scrolling at 390 and 1280 px; no hydration warning (tests prove it) |
| M24 | Projects follow the roadmap (owner's decisions 2026-12-19: finish one phase before the next; each project is built in its own project phase with what earlier phases taught, and later phases add deploy, metrics and load testing; chose "Option B": Phase 5 two weeks, Phase 7 three weeks). Phase 3 runs to 9 Jan 2027 and every later phase and stage moves (AIF-C01 by 3 Mar, readiness review 10 Apr, SAA-C03 by 8 May, AIP-C01 by 26 Jun); `l3-7` is retired into `l6-5` (public NexusRAG v1 by 10 Feb, in Phase 6); project tasks show the phases they belong to. Dates and texts only: no migration, no id change. Design spec section 24. | The Roadmap, stages, Home, Insights, Certifications, Career, exports and the tracker artifact show the new dates; `l3-7` is hidden and `l6-5` carries its text, resources and a third lab; each project task shows its phases; saved progress is unchanged (tests prove it) |
| M25 | Phase 3 in build order (owner's request 2026-12-20, "apply the new order and also update the ID"): Phase 3 tasks follow the order NexusRAG is built in, and a new task "Embeddings in production: batching, rate limits and retries" (Lab, two OpenAI resources, two labs) is second. Task ids follow position, so ids moved: l3-2 → l3-6, l3-5 → l3-8, l3-6 → l3-5, l3-8 → l3-9, new l3-2 (their r3-* resources and lb3-* labs move with them); l3-1, l3-3, l3-4 and retired l3-7 keep their ids. Saved progress for the moved ids is renamed in production at the owner's separate yes (rehearsed on a temporary Neon branch first). | The Roadmap and the tracker artifact list Phase 3 in build order with the new task second; saved ticks follow their task to its new id; tests pin the new ids |
| M27 | Missing badges and certifications from the reviewed reel (owner's request 2026-12-21, "add these all the missing badges and the certification"): courses cr42 AWS Agentic AI Demonstrated, cr43 Databricks AI Agent Fundamentals and cr44 Google Prompt Design in Vertex AI, with new AWS and Databricks cards; optional badges added to the badge phases (cr14 in Claude, cr9 to cr11 in OpenAI, cr42 to cr44 in the renamed "Microsoft, Google and more"); certifications c8 to c13, all Optional (Databricks Generative AI Engineer Associate, Databricks Context Engineering Associate, Google Cloud Professional Agentic Architect, CompTIA SecAI+, Salesforce Agentforce Specialist, SnowPro Specialty: Gen AI). No migration. | Courses shows 44 courses on 9 cards; Certifications shows 13; new badges are optional and don't change phase progress |
| M28 | Completion date on finished phases (owner's request 2026-12-23): a finished Roadmap card and Home's phase panel show "Completed 10 Dec 2026 · 5 days early" (or "on time", "2 days late"); certifications say "Exam ticked". Worked out from saved ticks in the person's time zone, nothing stored, no migration. App only. Design spec section 25. | Finishing a phase shows its date and days early or late on the Roadmap and Home; unticking hides it |
| M29 | Databricks-style skills and an optional Phase 10 (owner's request 2026-12-24, "Add both"): Phase 7 gains l7-7 (DSPy) and l7-8 (text-to-SQL); a new optional Phase 10 "Data and ML depth" (27 Jun to 24 Jul 2027) has l10-1 to l10-3. All five are Lab tasks with resources and two labs each; four Databricks articles join l4-4, l5-2, l7-1 and l7-4 as optional reading. Phase 10 is never counted, current or behind, and no date moves. No migration. Design spec section 26. Since M30 the optional phase is Phase 11 (25 Jul to 21 Aug 2027, l11-1 to l11-3). | The Roadmap shows 16 cards, the last marked Optional; Technical learning counts 64 tasks; the journey still ends 26 Jun 2027; Home offers Phase 10 only once everything required is complete |
| M30 | FDE portfolio projects as Phase 10 (owner's request 2026-12-24, "Add as Phase 10", from a reviewed reel): a new required Phase 10 "FDE portfolio projects" (27 Jun to 24 Jul 2027) has l10-1 to l10-6, all Lab tasks with resources and two labs each; new Project 4, AI Legacy Migration (p4-1 to p4-6), and steps p1-7, p1-8 and p2-8. The optional "Data and ML depth" becomes Phase 11 (25 Jul to 21 Aug 2027) and its ids move from l10-* to l11-*, a one-time exception made while production had no saved rows for them; ids are frozen again. The required journey ends 24 Jul 2027; no exam, badge or career date moves. No migration. Design spec section 27. | The Roadmap shows 17 cards, Phase 10 counted and Phase 11 last and Optional; Technical learning counts 70 tasks; Projects shows 0/4; the journey ends 24 Jul 2027; AIP-C01 stays 26 Jun 2027 |
| M31 | Ordered parts on a large roadmap task (owner's request 2026-12-25): `l3-5` gains a description, four core resources (r3-5-3 to r3-5-6) and two labs (lb3-5-3, lb3-5-4), and its row shows "Parts (3, in order)", closed by default: measure, fix what you found, check the score. Parts are text in `web/content/parts.ts`, app only, with no ids, ticks or counts. No migration. Design spec section 28. | Only `l3-5` shows Parts, above its learning resources; it opens from the keyboard and lists three titles in order; every lab and resource of the task is in exactly one part; search finds the task by its parts' words; existing ids and saved progress are unchanged (tests prove it) |
| M32 | Phase 3 ids without a gap (owner's request 2026-12-27): l3-8 → l3-7, l3-9 → l3-8, and the retired l3-7 ("Portfolio v1: public deploy", merged into l6-5 in M24) → l3-9, last in the phase, so the ids on the page run l3-1 to l3-8. Their r3-* resources and lb3-* labs move with them. No saved record used these ids (checked in every production table and in the tracker artifact), so no data moves. Older rows and design sections keep the ids of their time. | The Roadmap shows l3-1 to l3-8 in order; l6-5 still lists the retired task's resources, now r3-9-1 and r3-9-2; tests pin the new ids |
| M33 | Phase 3 in two weeks (owner's request 2026-12-29: "starting from 16 December till 29 or 30"): Phase 3 ends 30 Dec 2026 instead of 9 Jan 2027, and every later phase and stage moves 10 days earlier with its length and order unchanged. AIF-C01 by 21 Feb, readiness review 31 Mar, SAA-C03 by 28 Apr, wave 1 from early May, AIP-C01 by 16 Jun, wave 2 from mid-June, roadmap ends 14 Jul, optional Phase 11 to 11 Aug; NexusRAG's public v1 by 31 Jan. Weekly reading weeks and the career items dated by month don't move. No id, migration or saved progress changes. | The Roadmap, Certifications, Career and the tracker artifact show the new dates with no gap between phases; tests pin them |
| M34 | Collapsible cards with Collapse all / Expand all and a sticky toolbar on Certifications, Courses & badges, Projects, Reading and Scaler; a head colour on every list card; Certifications in one column; small layout fixes (design spec section 29). App only, no migration |
| M35 | A Today card first on Home (today's class, the next tasks, all of today's plan and what to revise), replacing the separate Up next, plan and revision cards; pages 1,200 px wide from 1,536 px; the menu in groups (Learn, Get hired) in the sidebar and the More sheet (design spec section 30). App only, no migration | The next task is on a phone's first screen without scrolling; nothing appears twice on Home; a tick never moves its row; a failed plan or log read shows in its own group; all 15 sidebar links fit at 1280 by 900 |
| M36 | Google Cloud Professional Agentic Architect, free route (owner's request 2027-01-01, "Plan it into roadmap", from a reviewed reel checked against Hack2skill's and Google Cloud's pages): new last Phase 4 task l4-13, "Join Google's Agentic Architect program by 15 January", with four resources; certification c10 moves from Optional to fourth in the list, with Cohort 2's dates: course 18 Jan to 28 Feb, mock exam 1 to 7 Mar (new step c10-5), exam and labs 8 Mar to 1 Apr. c10-2 and c10-4 are reworded, same steps. It runs alongside Phases 5 to 8 and their certification and badge phases, so it has no dated phase of its own; no other date moves. No migration | Phase 4 shows 13 tasks; Technical learning counts 71; the certification counts down to 1 Apr 2027 and passes only on its exam step |
| M37 | OpenAI Academy's Foundations courses as optional badges (owner's request 2027-01-02, "Add as optional", from a reviewed reel checked against OpenAI's course pages): cr45 AI Foundations, cr46 Applied AI Foundations, cr47 Agents and Workflows, in the OpenAI badge phase's optional list. App only, no migration | Courses shows 47 courses; the OpenAI badge phase still counts five core badges, with 7 optional |
| M38 | Google and Kaggle's free 5-Day AI Evaluation Intensive (owner's request 2027-01-02, checked against Google's blog and the Kaggle course page): new last Phase 6 task l6-7 with two resources. The course runs 25 to 29 January, the first week of Phase 6 and the week of the public v1 deadline (31 January). No date moves, no migration | The task and its resources show on Roadmap under Phase 6; every other id, title and date is unchanged |
| M39 | Two optional portfolio projects and two small extras (approved by the owner 2027-01-02): Project 5, AI Software Factory (p5-1 to p5-6), and Project 6, Voice Interview Coach (p6-1 to p6-6), in a new optional Phase 12 "Extra portfolio projects" (12 Aug to 8 Sep 2027, l12-1 and l12-2, both Lab tasks with resources and two labs each). Extras: step p3-7 (memory for the Research Agent, counted) and distillation in l11-2 (longer description, one resource, a third lab). Optional projects are never counted, like optional phases. No required date moves. No migration. Design spec section 31. | The Roadmap shows 18 cards, the last two Optional; Technical learning stays at 72 tasks and Projects at 0/4; roadmap milestones grow by one (p3-7); ticking anything in Projects 5 and 6 or Phase 12 moves no total in the app or the tracker; the roadmap still ends 14 Jul 2027 |
| M40 | In progress that follows the work, then an activity timeline (owner's request 2027-01-02), in three pull requests. **PR 1 of 3:** a roadmap task is In progress once one of its resources or labs is started or done, worked out when read (`lib/started.ts`), never stored and never ticking the task; a hint says when it can be ticked; filters, Home, the plan picker, Insights, certification chips and the Claude export (`inProgress`) use the same rule. No migration, no new events. Later pull requests: the history of starts, and the timeline. Design spec section 32. | Starting or ticking a resource or lab puts its task In progress at once and after a reload; undoing the last one takes it off; a failed save puts both rows back; every resource ticked leaves the task unticked; no total, count or activity figure moves |

Carried into M2 from the M1 code review:
- Make tick boxes and the weekly-notes field controlled components once they save (today they use default values).
- Wrap `getProgress()` in React `cache()` before it reads the database (about seven calls per request).
- Refresh the date-based chips ("This phase", "This week") when a tab stays open past midnight IST.

Carried into M3 from the M2 code review:
- Rate-limit sign-in (Vercel firewall or Better Auth's limiter). The sign-in Server Action calls `auth.api.signInSocial`, which skips Better Auth's limiter: it only runs inside the `/api/auth/*` HTTP router, is not exported for `auth.api` calls, and by default keeps its counts in each server instance's memory. Until then, expired sign-in attempts are deleted before each new one, so the `verification` table cannot grow without bound.
- Import of tracker records: a record dated in the future (a device clock running ahead) is capped and inserted once, but once real time passes that date, a re-run would treat it as newer than an app edit made in between. Run the import once at cut-over; before any re-run after the app is live, add an import log (item id plus source time already applied) or make re-runs insert-only.

Candidate new sections, in suggested order:
1. Job applications tracker (companies, roles, status, next step).
2. Weekly plan (classes, tasks due, revision due).
3. Learning log, quiz results and spaced revision, so the private mentor notes are reachable from cloud sessions.
4. Progress charts and study-hours log.
5. Installable phone app (PWA).

## 8. What only the owner can do (M3, about 30 to 45 minutes)
Claude cannot create accounts or enter secrets. With click-by-click steps provided at the time:
1. Create a Vercel account and import this repo with root directory `web`.
2. Add the Neon database from the Vercel Marketplace.
3. Create a GitHub OAuth app and paste its two values into Vercel.
4. Sign in once to confirm.

## 9. Who builds it: role agents
A job title does not make an agent better. A separate context, a narrow brief and an independent review do. So the proposal is four agents and one shared skill, not a full org chart.

| Role asked for | Proposal |
|---|---|
| Lead engineer | The main Claude session: owns this plan, splits the work, integrates, makes the final call. Not a separate agent. |
| Project manager | This plan and one pull request per milestone. Not an agent. |
| UI/UX designer | Agent `ux-designer`: writes the design spec (colours, type, layouts, empty and error states) and reviews screens at phone and desktop width, including accessibility. |
| Front-end engineer | Agent `frontend-engineer`: pages and components, following the design spec. |
| Senior engineer | Split in two: agent `backend-engineer` (schema, sign-in, saving, import, export) and agent `code-reviewer` (independent review for bugs, security and privacy, plus tests). |

Plus one skill, `journey-app-dev`: the shared conventions every agent reads (stack, folder layout, id rules, privacy rules, how to run tests).

The agent files live in `.claude/agents/` and the skill in `.claude/skills/`. A running session may not pick up a newly created agents folder (checked), so they take full effect from the next session after merge. Until then the same briefs can be handed to general-purpose agents.

## 10. Risks
- **Scope creep.** New sections wait until M3 is done.
- **Free plans change.** Limits were checked on the date above; check again at setup.
- **First load after idle is slow.** The free database sleeps after 5 idle minutes.
- **Ownership.** Claude builds this, so it is a personal tool, not a portfolio piece. It should not be presented as the owner's own work unless they can explain it. Scaler Module 4 (front end) is a good time to take over parts of it.
- **Two copies of the content during the move.** From M1 the content lives in both the old tracker and `web/content/`. Roadmap edits pause or are made in both until cut-over.

## 11. Decisions (2026-11-25)
The owner approved the plan with the proposed answers:
1. Sign-in: GitHub, limited to the owner's account.
2. First new section after go-live: job applications tracker.
3. Team: four agents (`ux-designer`, `frontend-engineer`, `backend-engineer`, `code-reviewer`) plus the `journey-app-dev` conventions skill, with the main session as lead.

Changes since v0.1: the tracker gained a Reading tab (papers and books, ids `pp{n}` and `bk{n}`), so M1 covers six sections.

## 11a. Decisions (2026-11-26)
The owner decided:
1. Hosting as set up: Vercel project `fde-journey` (functions in Singapore, `sin1`; preview deployments off so open pull requests can't reach the real database) and a Neon project in the owner's own Neon account, Singapore region, instead of a Marketplace database. Migrations are applied with `npm run db:migrate`, or with the same statements and the same `drizzle.__drizzle_migrations` records.
2. The app will later be open to other people tracking their own AI-engineer or FDE journey. Multi-user is M4 and comes before any new section; this replaces decision 2 of 2026-11-25 (job applications move to M6; renumbered M8 on 2026-12-04, after admin-added resources and community).
3. A design refresh (D1) runs now: logo, a modern sign-in page, the GitHub avatar in an account menu, and responsive layouts for every common screen size.
4. An insights dashboard with weekly progress is M5.

## 12. M4: multi-user (plan, for approval before building)
**Data.**
- `progress` gets a `user_id` (primary key `user_id, item_id`); the weekly notes become one row per user. One migration assigns every existing row to the owner's user.
- Every read and every Server Action takes the user from the session, never from the request. No query runs without a user filter; a test fails if one does.
**Sign-up.**
- Invite-only first: the owner adds GitHub accounts (and later emails) to an allowlist on an admin page. `OWNER_GITHUB_ID` becomes the first admin. Open sign-up is a later switch.
- GitHub first; Google as a second provider once invites work.
**Content.** The roadmap content is the owner's plan (Scaler, his certification order). For other users: the shared roadmap, papers, books and certifications act as a default template; the Scaler and career sections are hidden unless a user turns them on. A short design note settles this before building.
**Privacy and safety.**
- A plain privacy page: what is stored (GitHub name, avatar, email, progress, notes), where (Neon, Singapore), and that nothing is sold or shared.
- Each user can export their data as JSON and delete their account and data.
- Rate limits on sign-in and saves (carried from M3); Vercel firewall rules.
- Tests: user A can never read, list, export or change user B's data, through pages, Server Actions or the export endpoint.
**Cost.** Check the Neon and Vercel free plan limits again before opening invites; the free database sleeps when idle, so the first load can be slow.
**Claude export.** The export endpoint gets one token per user, so a Claude session only ever sees its own user's data. The mentor notes and `CLAUDE.md` integration stay owner-only.

## 13. M5: insights dashboard (plan)
**Record events first.** `done_at` keeps only the latest completion, so unticks and history are lost. M4's migration adds a `progress_event` table (user, item, event type: done, undone, note saved; time) and every save writes one row. History then builds up from the M4 release onwards; earlier weeks use `done_at` as a best effort.
**Dashboard ideas** (a new "Insights" page, per user):
- Items completed per week (bar chart, last 12 weeks), split by kind: roadmap tasks, learning resources, papers, books, Scaler classes.
- Current and longest weekly streak (weeks with at least one completion).
- Phase progress over time (burn-up line) and a projected finish date for the current phase at the recent pace.
- A calendar heatmap of active days.
- This week versus last week, and the weekly target if the owner sets one.
- Certification countdowns and how many of their prep tasks are done.
- Notes written and resources finished this month.
**Usage telemetry (optional).** Vercel Web Analytics for page views and Speed Insights for page speed: free on Hobby within limits, no cookies. Only after the privacy page exists (M4).
**Charts.** Accessible and colour-blind safe, with the same numbers available as a table.

## 14. M6: admin-added resources and notifications (plan, added 2026-12-04)
**Why.** Today every new paper or resource goes through a code change and a deploy (for example pp16 and the Phase 3 lists). An admin should be able to add one from the app when a learner or the owner finds something worth reading, and everyone should hear about it.

**What an admin can add**
- A paper or book on the Reading page: title, https link, author and year, why it's worth reading, week, and core or optional.
- A learning resource under a roadmap task: the same fields, plus the task it belongs to.

**How it fits the app**
- **Storage:** content written in code stays as it is. Admin-added items live in a new `content_item` table and are merged into the page at read time.
- **Ids:**
  - They get their own prefix and are never reused, so they can't collide with code ids or move saved progress: `xp{n}` for papers and books, `xr{task}-{n}` for resources.
  - Deleting an item hides it (`hidden_at`); it never frees its id.
- **Saving:** ticks, notes and links reuse the `progress` table. Validation accepts code ids and published `content_item` ids.
- **Who can do it:** a new permission, `content.manage`, which the super admin can grant. Every add, edit and hide writes an audit row.
- **Checks on save:**
  - https only;
  - no tracking parameters (strip `utm_*` and the like);
  - title and why lengths capped;
  - a duplicate-link warning;
  - a "draft / published" status, so an admin can preview before everyone sees it.
- **Elsewhere:** exports (Download my data, Claude export) and Insights include the new items like any other.

**Notifications**
1. **In-app first:**
   - A `notification` table and a per-user "seen" marker.
   - A bell in the sidebar and the More sheet, with an unread count.
   - A short list: "New reading: … (added by an admin)".
   - No email; that matches the M4 decision.
2. **Browser push, opt-in:**
   - Web Push with a service worker and VAPID keys, which are environment secrets.
   - A `push_subscription` table, one row per browser.
   - Asked only after the person clicks "Turn on notifications" in Settings, never on first visit.
   - On iPhone it works only when the app is added to the Home Screen, so Settings says so.
   - Sending is done from the server after publish, with failed or expired subscriptions removed.
3. **Limits:**
   - One notice per published item.
   - Admins can't send free-text broadcasts in M6.
   - A user can turn each kind off.

**Learner suggestions:** the owner chose them as the next item on 2026-12-06 (M6c, migration 0008; scope in `docs/M6-DESIGN.md`).

## 15. M7: community (plan, later; added 2026-12-04)
**Goal.** Learners can share milestones ("Finished Phase 2", "Passed AIF-C01") and talk in a small forum.

**Principles, because the app holds people's learning notes:**
- Nothing is shared by default.
- A profile is opt-in, with a display name and avatar only.
- A milestone is posted only when the person presses "Share".
- Notes, links and Weekly notes are never shown to others.

**Scope sketch:**
- A feed of shared milestones, with reactions.
- A forum: topics and replies, per phase or free.
- Report a post; admins with a new `community.moderate` permission can hide posts or suspend posting.
- Rate limits, and a short code of conduct on the page.
- No direct messages in the first version.

**Before building:**
- A design note, a privacy page update, and a moderation plan.
- A decision on whether posts are visible to all signed-in users or only within a cohort.

## Sources (checked 2026-11-25)
- Next.js releases and support policy: https://nextjs.org/blog/next-16-4 , https://nextjs.org/support-policy
- Vercel plans, terms and monorepo settings: https://vercel.com/pricing , https://vercel.com/legal/terms , https://vercel.com/docs/monorepos/monorepo-faq
- Neon free plan: https://neon.com/docs/introduction/plans , https://neon.com/faqs/free-plan-limits-and-quotas
- Auth.js and Better Auth: https://better-auth.com/blog/authjs-joins-better-auth , https://authjs.dev/getting-started/installation?framework=next.js
- Claude Code subagents: https://code.claude.com/docs/en/sub-agents
