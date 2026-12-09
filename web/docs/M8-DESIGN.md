# M8a: Job applications (design and scope)

Status: v0.2, 2026-12-09. **Approved by the owner on 2026-12-09** with their answers to the open questions (at the end). Scope set by the lead from `PLAN.md` section 7 (M8+: "New sections, one at a time (job applications first)") and candidate section 1, "Job applications tracker (companies, roles, status, next step)". The decisions below are defaults the owner can change; anything that needs their call is under "Open for the owner".

## Goal
A private **Jobs** section where each person keeps track of the roles they are applying for: the company, the role, where it stands, and the next thing to do and by when. It should make "what do I need to do this week for my job search?" answerable at a glance, on a phone as well as a laptop.

It is a working list, not a CRM: no contacts database, no email sync, no scraping of job sites.

## Scope: M8a (this milestone, migration 0009)

### 1. A new section, "Jobs"
- A new switchable section `jobs` with its own page `/jobs`, in the menu after Career. Settings' Sections card gets a "Jobs" switch.
- **Off for new users** (like Projects and Career), **on for the owner** (migration 0009 sets it for the owner's row, as 0003 did for Scaler).
- Hidden: the page shows the existing "hidden section" banner, as the other switchable sections do; the data stays saved.

### 2. An application
| Field | Rules |
|---|---|
| Company | Required, one line, 1 to 120 characters |
| Role | Required, one line, 1 to 120 characters |
| Link to the posting | Optional, https only, cleaned like content links (tracking parameters removed, no user name or password), up to 2,000 characters |
| Where it came from | Optional, one of: Company site, Job board, LinkedIn, Referral, Recruiter, Other |
| Status | One of the stages below; starts at **Interested** |
| Applied on | Optional date; filled in with today (in the person's time zone) the first time the status moves to Applied or a later stage other than Withdrawn, and editable |
| Contact | Optional, one line, up to 200 characters: a name or a profile link, nothing more (owner's choice, 2026-12-09). Hint: "A name or a profile link. Don't keep phone numbers or email addresses here." |
| Next step | Optional, one line, up to 200 characters ("Send take-home", "Prep system design round") |
| Next step due | Optional date; only with a next step |
| Notes | Optional, up to 4,000 characters, plain text |

**Stages**, in order: Interested → Applied → Screening → Interviewing → Offer, then the closed ones: Accepted, Rejected, Withdrawn, No reply. Any stage can move to any other (people skip and go back); the order is only for sorting and counts.

**Applied on and Withdrawn** (gap found while writing the design spec, confirmed by the lead 2026-12-09): Withdrawn never fills Applied on, because people often withdraw before applying. See decision 7 below.

### 3. The page `/jobs`
- **At the top:** counts by stage for open applications, and "N next steps due this week" (Monday to Sunday in the person's time zone, as on Insights).
- **"Add application"** opens a short form (company, role, link, status); the rest can be filled in later.
- **The list:** open applications first, sorted by next step due (soonest first, then those without a date), then closed ones, collapsed under "Closed (N)". Each row shows company and role, the stage as a chip, the next step and its due date ("Due today", "Overdue by 2 days" in the danger colour, never by colour alone), and the posting link.
- **Search and filter** use the existing toolbar: text search over company, role and next step, and a stage filter.
- **Editing:** each application opens its own page `/jobs/{id}` with the full form, the stage history (below), and **Delete**.
- **Changing the stage** is one select on the row and on the edit page; it saves at once, like ticks do elsewhere.
- **Delete** asks first (the destructive Dialog) and removes the application and its history for good. There is no undo.
- Phone first: one column at 320 px, no sideways scroll from 320 to 1920, light and dark, keyboard and screen-reader use as in the rest of the app.

### 4. Stage history
Every stage change writes a row (from, to, when). The edit page lists it ("Applied, 2 Dec · Screening, 6 Dec"). It is what a later Insights card would read (how long each stage takes, how many reach interview); M8a only shows it.

### 5. Limits
- At most **300 applications** per person; past that, adding says so.
- Saves follow the existing rules: signed in and active, read-only mode refuses, the stale-tab guard (`updatedAt`) applies to the edit form, and every write records activity.

## Rules
- **Private to the person.** Every query is scoped to the session user, and the static isolation guard covers both new tables. **Admins never see applications**: not on the Users list, not in counts, not in the audit log. Nothing here is ever shared.
- **Dates** (applied on, next step due, "this week", "overdue") are dates in the person's time zone (M5c), never times.
- **As little third-party personal data as possible:** one optional Contact line (a name or a profile link), no other contact fields. Its hint and the Notes hint ask people not to keep phone numbers or email addresses. The privacy page says the Contact line may hold someone else's name, that only the person can see it, and that it's deleted with the application.
- **Text** is one-line cleaned like content titles (control and direction-override characters dropped), and shown as text only.
- **Links** open in a new tab with `rel="noopener noreferrer"`.

## Data (migration 0009, additive)
- `user_settings.show_jobs boolean not null default false`; the owner's row set to true.
- `job_application`: `id uuid`, `user_id` (→ user, on delete cascade), `company`, `role`, `url`, `source`, `contact`, `status`, `applied_on date`, `next_step`, `next_step_due date`, `notes`, `created_at`, `updated_at`. Checks for every length, the https link, the stage and source lists, and "a due date needs a next step". Index on (`user_id`, `status`).
- `job_application_event`: `id`, `application_id` (→ job_application, on delete cascade), `user_id`, `from_status`, `to_status`, `at`. Index on `application_id`.
- Code from before the migration keeps working (it never reads the new column or tables), so the usual release order holds: rehearse on a Neon branch, migrate production, then merge.

## Exports and account
- **Download my data** includes the person's applications and their stage history (no ids).
- **The Claude export** (`/api/export`) includes them too (owner's choice, 2026-12-09), so a mentor session can help with what's next. It's the person's own key and their own data.
- **Deleting the account** deletes them (cascade), and the privacy page says what is kept and why.

## Out of scope for M8a (later, M8b or never)
- An Insights card (applications per week, stage conversion, time in stage).
- Reminders: an in-app notice or a push when a next step is due.
- Home showing the next job step due.
- Contacts, interview dates as calendar events, salary, files (CV versions, offer letters), importing from LinkedIn or a spreadsheet.

## Tests
- Unit (PGlite): every check and limit, the stage history, scoping (another user's id answers not-found), read-only and inactive refusals, the 300 limit, export contents, account deletion, the isolation guard probes for both tables, and migration 0009 (data kept, owner switched on, constraints).
- e2e (desktop and phone): turn the section on, add, change stage, set a next step and see it in "due this week", edit, search and filter, delete with the Dialog, the hidden-section banner, no sideways scroll from 320 to 1280.

## Decided by the owner (2026-12-09)
1. ~~Approve M8a as scoped?~~ Yes, build it.
2. ~~Contacts?~~ One optional Contact line per application (a name or a profile link), as in the field table.
3. ~~Claude export?~~ Include applications.
4. ~~Stages?~~ Keep the nine as listed.
5. The privacy page's owner bullet adds job applications: "… and they don't read your notes, links, Weekly notes or job applications." (asked after the UI spec, 2026-12-09).
6. The Claude export leaves out each application's Contact line (a third party's name or link); everything else is included.
7. (Lead, from the UI spec's question) Withdrawn never fills "Applied on": only Applied, Screening, Interviewing, Offer, Accepted, Rejected and No reply do.
