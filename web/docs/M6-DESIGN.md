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
2. M6b: let learners suggest resources into an Admin queue?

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

## Known limit (accepted for M6a)
- **Stale tabs:** if two admins edit the same item in two tabs, the later save wins. The guard only catches saves that land at the same moment. To catch stale tabs, the form would send the `updatedAt` it loaded and `updateContentItem` would compare it. That's a small follow-up, worth doing once there's more than one content admin.
