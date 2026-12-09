# M11: Welcome tour (design and scope)

Status: v0.2, 2026-12-09. **Approved by the owner on 2026-12-09**, with every proposed default (see "Decided by the owner" at the end). The owner asked for "a first-time tour which explains everything" on 2026-12-09. The decisions below are defaults the owner can change. Anything that needs the owner's call is under "Open for the owner" at the end.

## Why
A new learner signs in to a Home full of zeros and a menu of sections. Today the only guidance is the first-visit banner on Home ("Nothing ticked yet …", plus a Settings link for sections that are off). Since M4 the app has gained many features a newcomer can't guess:
- notes and links on any item;
- stars and In progress;
- Insights and the weekly goal;
- notifications;
- suggestions to admins;
- Jobs;
- the learning log;
- the Claude export.

People who don't find these features don't use them.

## Goal
On a person's first visit, a short, skippable tour explains what the app is for and where everything is, in under a minute. Anyone can replay it later. It must work as well on a phone as on a laptop, with a keyboard and with a screen reader.

It is an introduction, not a manual: each step is two or three short sentences. It never blocks the app, never changes anything, and never comes back by itself once it has been closed.

## Approach: a stepped dialog, not spotlights
Two common ways to build a tour:
1. **Spotlights (coach marks):** the page dims and a bubble points at each real control.
2. **A stepped dialog:** one centred card (a bottom sheet on phones) with steps and Back and Next.

**Proposed: the stepped dialog, with a "Show me" link on some steps.** The reasons:
- **It works the same on every width.** The menu is a sidebar on desktop and a bottom bar plus the More sheet on phones. Which sections show also differs per person. Spotlights would need a different target, position and scroll for each case, and they break when a section is hidden or the layout changes.
- **Accessibility.** The app already has an accessible modal (`components/Dialog.tsx`, a native `<dialog>` with focus handling). Spotlights that point into a page a screen-reader user can't see are hard to make usable. A dialog reads in order.
- **No new dependency.** Tour libraries are large and bring their own styling and focus handling.
- **Robust with Cache Components.** Hidden, kept-mounted pages and streamed content make "find this element and point at it" unreliable.

A step can still link to the real place ("Show me" → `/insights`). Following it closes the tour and marks it seen. The tour is not resumed afterwards: the person can replay it from Settings.

## Scope: M11a (this milestone, migration 0012)

### 1. When it shows
- The **first time an active person opens Home** after M11 ships. Only on Home: someone arriving at a deep link (an email, a shared link) isn't interrupted, and gets the tour when they first reach Home.
- Never while the read-only banner shows, never on `/waitlist` or `/login`, and never in admin pages.
- **Existing users** (everyone who signed up before the release, the owner included) are marked as having seen it, so nobody is interrupted. Instead, they see a one-line info banner on Home once: "New: a short tour of the app. Take the tour". It's dismissible, and dismissing it or opening the tour both count as seen.
- It never shows again after it's closed in any way: Done, Skip, Escape, the close button, or a "Show me" link.

### 2. Replay
- **Settings**, in a new "Help" card: "Take the welcome tour again" (a button).
- **Home's first-visit banner** gains a "Take the tour" link, for people who skipped it on the first screen.
- Replaying never changes the "seen" mark. It only opens the dialog.

### 3. The steps
There are 6 steps at most. A step about a section is left out when that section is off for the person, and the counter ("Step 2 of 5") counts only the steps shown. The wording is a first draft; the UI spec settles the final text.

1. **Welcome to FDE Journey.** "This is your study plan for becoming an AI engineer and forward deployed engineer, and the place to track it. Everything you save here is private to you. This tour takes about a minute."
2. **Home shows where you are.** "The current phase and its next tasks, your progress tiles, and anything you've starred. Come back here each time you sit down to study."
3. **Tick, note, star.** "Tick an item when you finish it. Every item can hold a note and a link, such as your write-up or repo. Star the ones that matter most, and mark what you're working on as In progress."
4. **Your sections.** "Roadmap, Reading, Certifications and Courses hold the plan. On a phone, More has the rest." This step also lists the person's sections that are off ("Projects, Career, Jobs and the learning log are off. You can turn them on in Settings."), with a "Show me" link to `/settings#sections`.
5. **See your progress.** "Insights shows your week, your streak and how far each phase has got. Set a weekly goal to keep a steady pace." It has a "Show me" link to `/insights`.
6. **Stay in touch, stay in control.** "Notifications tell you when new reading or resources are added. Settings is where you choose your sections, your time zone and notifications, download your data or delete your account."
   - When the learning log is on, one more sentence: "The learning log tells you what to revise each day."
   - When the person is the owner, or has an export key, one more sentence about the Claude export.

Each step has a small icon taken from the menu's own icons, so the step matches what the person will look for. There are no screenshots, which would go stale and weigh on phones.

### 4. The dialog
- **Desktop:** a centred card, at most 32rem wide. **Phone:** a bottom sheet the full width of the screen. There is no sideways scroll from 320 to 1920 px, in light and dark.
- **Controls:** "Back" (hidden on step 1), "Next" ("Done" on the last step), and "Skip tour" as a quiet text button. The close button and Escape count as Skip.
- **Progress:** "Step 2 of 6" as text. Optional dots are decoration only (`aria-hidden`).
- **Focus:** each step's heading gets focus when it appears, and the dialog is labelled by that heading. Closing returns focus to the button that opened the tour (Settings, or the first-visit banner's "Take the tour"), and otherwise to Home's main heading.
- **Motion:** no animation between steps. A fade happens only when the dialog opens, and only with `motion-safe`.
- **Touch targets** are at least 44 px. Text meets the 4.5:1 contrast rule.
- **Never blocks saving:** the tour only appears on Home, and while it is open nothing behind it is reachable (it's modal). When it closes, the page is exactly as it was.

### 5. Data and privacy
- No step-by-step tracking: the app doesn't record which steps were read or how long they took. It only records that the tour has been seen.
- Download my data adds `tourSeenAt` and `tourBannerDismissedAt`. The Claude export leaves both out: they aren't learning data.

## Data (migration 0012, additive)
- `user_settings.tour_seen_at timestamptz` (null means not seen) and `user_settings.tour_banner_dismissed_at timestamptz` (for the one-time "New: a short tour" banner).
- The migration sets `tour_seen_at = now()` for every existing `user_settings` row. A person without a settings row yet (it's created on first save) also counts as seen if their account was created before the release. A `created_at` cut-off written into the migration handles this, so a row created later can't wrongly start the tour. As built: the migration stores its own time once as `app_setting` key `tour_cutoff` (the key check is widened to allow it), and `lib/tour.ts` `effectiveTourSeenAt` treats an account created before it with no stored date as seen at the cut-off. No settings rows are inserted, because a row freezes a person's section choices (`lib/sections.ts`).
- Read: `getMyTour()` in `lib/settings.ts` (pure part: `tourView` in `lib/tour.ts`). Writes: `markTourSeen()` and `dismissTourBanner()` in `app/actions/tour.ts`.
- Old code never reads the new columns, so the usual release order holds: rehearse on a Neon branch, migrate production with the owner's separate yes, then merge.

## Out of scope for M11a (later or never)
- Spotlights that point at real controls.
- Per-page tips ("What's this page?" on each section).
- A "Getting started" checklist card on Home (first tick, first note, first star, weekly goal set).
- A video, or a help centre.
- Tours for admins: the admin pages have their own help text.
- Translating the tour.

## Tests
- **Unit:**
  - which steps show for each combination of sections, owner, export key and learning log;
  - the step counter;
  - the existing-user rules (the migration cut-off, the banner shown once);
  - read-only mode and inactive users never get it;
  - migration 0012 (data kept, existing users marked seen, new users not).
- **e2e (desktop and phone):**
  - a new user sees the tour on Home and walks it with Next and Back to Done; it doesn't come back after a reload;
  - Skip, Escape and the close button each close it for good;
  - "Show me" opens the right page and the tour doesn't come back;
  - replay from Settings, and from the Home banner link;
  - an existing user sees the one-time banner, opens the tour from it, and the banner is gone;
  - a deep link to `/roadmap` on the first visit shows no tour, and Home shows it afterwards;
  - keyboard only and focus order;
  - no sideways scroll from 320 to 1280 px.

## Decided by the owner (2026-12-09)
1. ~~Approve M11a as scoped?~~ Yes, build it.
2. ~~Stepped dialog or spotlights?~~ The stepped dialog, with "Show me" links.
3. ~~Existing users?~~ The one-time "New: a short tour" banner on Home; no interruption.
4. ~~How many steps?~~ Six at most, as listed.
5. ~~Getting started checklist?~~ No proposal was made; it stays under "Out of scope" until the owner asks for it.
