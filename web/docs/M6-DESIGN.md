# M6: Admin-added resources and notifications (design and scope)

Status: v0.1, 2026-12-05. Scope set by the lead from `PLAN.md` section 14. The owner asked to start M6. The decisions below are defaults they can change; anything that needs their call is under "Open for the owner".

## Goal
An admin can add a paper, a book or a learning resource from the app, and it appears for every user **without a code change or deploy**. Users see a notice when something new is published.

## Scope: M6a (this milestone)
1. **Admin "Content" tab** (`/admin/content`), behind a new permission, `content.manage`:
   - **List:** title, kind, where it belongs (Reading week or roadmap task), status, added and published dates, who added it.
   - **Add or edit form:**
     - **Kind:** paper, book, or learning resource. A learning resource also needs its roadmap task.
     - **Fields:** title, https link, by (author and year, or publisher), type (video, article, docs, course, interactive), length, level, core or optional, and a "why it's worth it" text.
     - **Week:** papers need a week (a Monday date).
   - **Actions:** save as draft, publish, edit, hide. Hiding never deletes and never frees an id.
2. **Where published items appear:**
   - Papers and books on Reading.
   - Resources under their roadmap task, after the code-defined resources. They count towards the task's progress bar and core count, so the soft lock includes them.
   - In exports (Download my data, Claude export) and in Insights, the same way as code items.
3. **In-app notifications:**
   - Publishing creates one notification: "New reading: {title}" or "New resource for {task}: {title}".
   - A bell in the sidebar and in the More sheet shows an unread count.
   - The list shows the latest 20, each linking to the item.
   - Opening the list marks everything as seen.
   - No email, and no browser push in M6a.
4. **Audit:** every add, edit, publish and hide writes an audit row.

## Rules
- **Ids (never reused, never collide with code ids):**
  - papers `xp{n}`, books `xb{n}`;
  - resources `xr{phase}-{task}-{n}`, where `n` counts per task, starting at 1.
  - The next number is chosen under the existing advisory lock (`runLocked`), so two admins can't take the same id. A hidden item keeps its id forever.
- **Storage:** a `content_item` table holds the id, kind, task id (resources only), week (papers only), the fields above, status (`draft` | `published` | `hidden`), `created_by`, `created_at`, `updated_at` and `published_at`. Code content in `web/content/` is unchanged.
- **Saving progress:**
  - Ticks, notes and links on admin items use the existing `progress` table.
  - Server-side validation accepts code ids **or** ids of published `content_item` rows; drafts and hidden items are refused.
  - The isolation guard covers the new reads.
- **Hidden items:** saved progress on an item that's later hidden stays in the database but no longer shows or counts.
- **Validation on save:**
  - https only; tracking parameters (`utm_*`, `fbclid`, `gclid`, `ref`) are stripped.
  - Title up to 200 characters, "why" up to 600, "by" up to 120.
  - The task id must exist in the roadmap.
  - The week must be a Monday.
  - A duplicate link (in code content or another live item) shows a warning but can still be saved.
- **Notifications:**
  - A `notification` table: id, `content_item_id`, title, `created_at`.
  - Each user has a `notifications_seen_at` timestamp. Unread means created after that time.
  - Items that are later hidden drop out of the list.
  - Notifications are the same for every user, so no per-user rows are needed.
- **Speed:** one extra query per page that shows content: the published items, cached per request.
- **Privacy:** admin items are public learning content. No user data is involved beyond `created_by` (the admin's user id) in the audit.

## Out of scope (M6b, later)
- Browser push (Web Push with a service worker and VAPID keys). This needs secrets in Vercel and the owner's yes.
- Learners suggesting a resource for admins to approve.
- Free-text announcements.

## Open for the owner
1. M6b: turn on browser push, opt-in from Settings?
2. ~~M6b: let learners suggest resources into an Admin queue?~~ The owner chose it as the next item on 2026-12-06: see "M6c: learner suggestions" below.

## Release
- Migration `0004`: new tables, `content.manage` added to the permission check constraint, and new audit actions added to the audit check constraint.
- The same release process as M4: rehearse on a Neon branch copied from production, compare the data fingerprint, then (with the owner's OK) migrate production, then merge.

## Decisions on the design questions (lead, 2026-12-05)
1. **Type, length and level** apply to learning resources only, matching the schema. Papers and books keep their own fields.
2. **Levels** stay Beginner and Intermediate, as in all existing content. Adding Advanced would need a schema change later.
3. **To publish,** "By" and "Why it's worth it" are required, and so is length for learning resources. Drafts may be incomplete, within the table's own checks.
4. **What a draft needs:** kind, week or task, title, an https link, plus type and level for resources.
5. **Unhide** returns the item to Draft. Re-publishing reuses the first notification and never sends a second one.
6. **The "New" chip** shows for 14 days after the first publish, or until the person ticks the item, whichever comes first.
7. **Seven Admin tabs** wrapping onto three rows at 390 px is acceptable, because only the owner sees all seven.
8. **"Live" for duplicate links** means a draft or published item. Hidden items are excluded.

## Stale tabs (was a known limit in M6a; guarded since 2026-12-05)
- **Stale tabs:** the form sends the `updatedAt` it loaded (or that its last save returned) as `updateContentItem`'s third argument; if the item changed since, at millisecond grain, nothing is written and the answer is `{ code: "conflict" }`, also for an edit with no changes and for a save that lands between the read and the write. Without that argument the later save still wins, as before.
- **Accepted edge cases:** a hide between the read and the write answers the hidden not-found, not conflict. If a save is written but its answer is lost on the way back, the retry answers conflict (the tab's own save is the newer one); nothing is lost, and "Load their version" shows it. Two saves in the same millisecond aren't told apart, which can't happen with people saving by hand. Publish, Hide and Unhide aren't guarded.

## M6b: browser push notifications (plan, 2026-12-05)
The owner asked to start M6b push. Learner suggestions stay out of this milestone.

**What the person sees**
- **Settings card "Notifications on this device":**
  - a "Turn on" button that asks the browser for permission only when pressed, never on first visit;
  - "Turn off" removes this device;
  - the line "On iPhone and iPad, add FDE Journey to your Home Screen first (Share → Add to Home Screen)", shown where push needs it.
- **When something is published:** every subscribed device gets "New reading: {title}" or "New resource for {task}: {title}". Tapping it opens the item, the same link as the in-app notification.
- **Fallbacks:** the in-app bell and the Notifications page stay as they are. Push is extra, and nothing is lost without it.

**How**
- **Service worker:** `public/sw.js`, plain JavaScript with no build step. It handles `push` (shows the notification) and `notificationclick` (opens or focuses the app at the item's path). It is scoped to `/` and registered only after the person turns notifications on.
- **Table:** `push_subscription`, one row per device:
  - id, `user_id` (cascades on account delete), endpoint (unique), keys (`p256dh` and `auth`);
  - a user agent label for the Settings list ("Chrome on Mac"), `created_at` and `last_success_at`.
- **Sending:**
  - Publishing (`publishItem`, first publish only) sends to all subscriptions after the response, using `after()`, so the admin isn't kept waiting.
  - The VAPID keys come from environment secrets: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`.
  - A 404 or 410 from the push service deletes that subscription. Other errors are logged as names and codes only, never endpoints or keys.
  - With the keys missing, push is switched off quietly: the Settings card says notifications on this device aren't available yet, and publishing still works.
- **Library:** `web-push`, pinned exactly.
- **Privacy:**
  - The endpoint and keys are personal device data. They are stored only to send these notices, deleted on Turn off or account deletion, and never shown to admins.
  - The privacy page gets one paragraph about it.
  - Download my data lists each device's label and creation date, never the keys.
- **Proxy:** `/sw.js` must be served without the sign-in gate. It's a static `.js` file, so the matcher already skips it; this needs checking.

**Owner action before push works in production:** generate a VAPID key pair on their own computer and add the three variables in Vercel. Secrets never go in chat; the lead gives the exact steps.

### M6b decisions on the design questions (lead, 2026-12-05)
1. **Per-kind switches:** later, not in M6b.
2. **Web app manifest:** added in M6b (`app/manifest.ts`, `display: "standalone"`). The iPhone Home Screen app needs it to receive push.
3. **GitHub sign-in inside the iPhone Home Screen app:** a known risk. The owner checks it on a real iPhone after release, and the copy stays as specified.
4. **Signing out removes this device:** the browser unsubscribes and the server row is deleted, so a shared computer stops getting notices after sign-out. This replaces the spec's "keep on sign-out".
5. **Icons:** reuse `/apple-icon.png` for the notification icon, with no separate Android badge in M6b.
6. **Device limit:** 10 per person, with an error the card can recognise.
7. **Server-side request safety:** the server only sends to endpoints on known push services: `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`, `web.push.apple.com` and `*.push.apple.com`, over https only. Any other endpoint is refused on save.
8. **Delivery:** publish sends to active users' devices only, including the publishing admin's. Time to live is 3 days.

## M6c: learner suggestions (scope, lead, 2026-12-06)
The owner chose learner suggestions as the next item on 2026-12-06. Any active user can suggest a paper, a book or a learning resource. It goes into a queue that admins with `content.manage` look at. An admin can turn a suggestion into a draft, then edit and publish it with the M6a tools, or decline it. Nothing a learner writes is ever shown to other learners.

**What the learner sees**
- **A "Suggest" page** (`/suggest`), linked from the Reading page ("Suggest a paper or book") and from each roadmap task's resource list ("Suggest a resource for this task", which preselects the task).
- **The form:**
  - Kind: paper, book or learning resource. A learning resource also needs its roadmap task.
  - Title (required).
  - https link (required).
  - By (optional): author and year, or publisher.
  - Why it's worth it (required).
  - No week, type, length, level or core flag: an admin decides those.
- **After sending:** "Thanks. An admin will look at it."
- **"Your suggestions" on the same page:** each with its status:
  - Waiting;
  - Accepted (once published, it links to the item);
  - Not added;
  - Withdrawn.
  - A waiting suggestion can be withdrawn.
  - No free-text reply from admins.

**What the admin sees** (the Content tab, `content.manage`)
- **A "Suggestions" view** (`/admin/content/suggestions`):
  - The Content tab shows how many are waiting.
  - Each row: kind, title, link, by, why, task (for resources), who suggested it (name and username, as on the Users tab) and when.
  - Waiting first, oldest first; decided ones below.
- **"Use as draft"** opens the add form (`/admin/content/new?suggestion={id}`) prefilled with kind, task, title, link, by and why.
  - Saving that draft marks the suggestion accepted, in the same transaction, and links it to the new item.
  - The admin still sets the week, type, level and so on, and publishes as usual.
- **"Decline"** marks it not added. It can't be undone in M6c.

**Rules**
- **Who:** active users only, the same session and status checks as every action. Admins can suggest too.
- **Limits:**
  - At most 5 waiting suggestions per person at a time. A sixth is refused with a message saying so.
  - At most 20 sent per person in any 24 hours, whatever became of them (added after review: withdrawn suggestions are kept, so sending and withdrawing could otherwise loop without end). Counted under the same per-person lock. The person's own list always includes every waiting suggestion.
  - A learner never sees an unpublished item's id, kind or task, even one made from their own suggestion: their list carries only its status, and a link once it is published.
  - The same link can't be suggested twice by the same person while one is waiting.
- **Checks on the server:** the same as M6a for the fields a learner fills:
  - https only, tracking parameters stripped (`cleanUrl`);
  - title 1 to 200 characters, by up to 120, why 1 to 600;
  - the task must exist.
- **Duplicates:** a link already in the app (code content, or a draft or published item) is refused, with a message naming where it is ("Already on Reading, week of 30 Nov"). A link another learner is waiting on is allowed: the admin sees both.
- **Escaping:** everything a learner writes is shown as plain text, never as HTML. The link is shown as text plus a link with `rel="noopener noreferrer nofollow"`.

**Storage and checks**
- **Migration `0008`:** a `content_suggestion` table:
  - id (uuid), `user_id` (cascades on account delete), kind, `task_id` (resources only), title, url, by, why;
  - status (`waiting` | `accepted` | `declined` | `withdrawn`), `content_item_id` (set null if ever deleted; set when accepted), `created_at`, `decided_at`, `decided_by` (set null).
  - Check constraints mirror `content_item`'s for the shared fields, plus: `content_item_id` is set exactly when the status is accepted; `decided_at` is set exactly when the status is accepted or declined.
- **New audit actions:** `suggestion_accepted` and `suggestion_declined`. Details hold the suggestion's id and, when accepted, the content item's id: never the text, the link or the learner's name. Withdrawing writes no audit row: it is the person's own action.
- **Isolation:** a learner reads and changes only their own suggestions; the isolation guard covers the new table. Admin reads go through `content.manage`.
- **Account deletion:** the person's suggestions are deleted with the account. A published item that came from one stays: it is public content, and it doesn't record who suggested it.
- **Exports:** Download my data includes the person's own suggestions (kind, title, link, by, why, status, dates). The Claude export doesn't.
- **Privacy page:** "What you add" names suggestions, and the admin bullet says admins see your suggestions with your name.
- **Speed:** the Content tab's waiting count is one indexed count query, only for admins with `content.manage`.

**Release:** an additive migration (a new table, two values added to the audit check constraint). The same steps as before: rehearse on a Neon branch, compare the fingerprint, migrate production, then merge. Merge after M5c (migration 0007).

**Out of scope:** notifying admins (push or in-app) about new suggestions, admin replies to learners, voting on suggestions, undoing a decline, and suggestions for anything other than papers, books and learning resources.
