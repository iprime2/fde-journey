---
name: journey-app-dev
description: Conventions for building the FDE Journey web app in `web/` (Next.js, Postgres, Better Auth). Use whenever you work on files under `web/`, plan or review a milestone of the app, or brief any of the app's role agents.
---

# FDE Journey web app: shared conventions

Every agent working on `web/` follows this page. If it conflicts with `web/docs/PLAN.md`, the plan wins; raise the conflict with the PM.

## Read first
1. `web/docs/PLAN.md`: goal, decisions, milestones, privacy rules.
2. `web/docs/DESIGN-SPEC.md`: look, layout, states and accessibility targets.
3. `tracker/fde-journey-tracker.html`: the current tracker. Until cut-over (M3) it holds the content and the saved-progress ids the app must match.

## Who does what
| Role | Who | Owns |
|---|---|---|
| Project manager (PM) | The main Claude session | Plan, briefs, integration, commits, pull requests, releases |
| Lead engineer | `lead-engineer` agent | Design decisions before a build. Read-only |
| Product engineer | `product-engineer` agent | What the learner sees, acceptance criteria. Read-only |
| UX designer | `ux-designer` agent | Design spec; screen reviews at phone and desktop width |
| Front-end engineer | `frontend-engineer` agent | Pages, components, styling, client interactions |
| Back-end engineer | `backend-engineer` agent | Schema, migrations, sign-in, Server Actions, import and export |
| Reviewer | `code-reviewer` agent | Independent review before every feature's pull request. Read-only |
| Security engineer | `security-engineer` agent | Review of sign-in, input, token, export and personal-data changes. Read-only |
| DevOps engineer | `devops-engineer` agent | Release plan for CI, settings, dependency and database changes. Read-only |

The steps and when each role is needed are in `CLAUDE.md`, "Working mode". Where an agent file says "the lead" about briefs, reports or commits, read "the PM". Agents never commit, push, merge or deploy.

Only one agent at a time may build, run or test the app (`next build`, `next start`, `next dev`, Playwright): they share `web/.next` and ports, and parallel runs break each other. Agents that only write docs or read code can run in parallel.

## Stack
- Next.js 16 (App Router), React 19, TypeScript in strict mode, Tailwind CSS 4.
- Postgres (Neon in production). Drizzle ORM with SQL migrations committed in `web/db/migrations/`.
- Better Auth with GitHub sign-in, limited to the owner's GitHub account.
- Local development and tests use an in-process Postgres (PGlite), so no database server is needed.
- Vitest for logic, Playwright for end-to-end flows.
- Pin exact versions in `web/package.json`. Check npm for current versions before adding a dependency, and say why it is needed.
- Fonts: do not use `next/font/google`, because the cloud sandbox cannot reach Google Fonts. Use `@fontsource` packages from npm or a system font stack.
- Next.js 16 changed many APIs. Before writing Next.js code, read the relevant guide in `web/node_modules/next/dist/docs/` (see `web/AGENTS.md`). The scaffold enables Cache Components.
- With Cache Components, Next keeps recently visited pages mounted but hidden, and can render a page before the URL changes. In a hidden page, `useSearchParams()` and `usePathname()` follow the current URL, so per-page URL state (search, filters) must be tied to the page's own path (see `web/lib/filter.ts`, `syncFromUrl`). Several pages' DOM can coexist: use `useId` for element ids, and role-based locators in tests.

## Folder layout
```
web/
  app/          routes (dashboard, roadmap, reading, scaler, certs, projects, career, login)
  components/   shared UI
  content/      public roadmap content as typed TypeScript files
  db/           schema and migrations
  lib/          ids, progress logic, auth helpers
  tests/        unit (Vitest) and end-to-end (Playwright)
  docs/         plan, design spec, setup guide
```

## Ids and content (do not break saved progress)
- Item ids are exactly those of the tracker: `l{phase}-{task}`, `c{cert}-{task}`, `p{project}-{task}`, `k{n}`, `s{module}-{class}`, `r{phase}-{task}-{n}`, `pp{n}`, `bk{n}`, `journal`. The app adds `cr{n}` (Courses & badges, `web/content/courses.ts`): app-only, never in the tracker, append-only like the rest. It also adds `lb{phase}-{task}-{n}` (M18/M19: the labs of each Lab-tagged task, one per subtopic, listed in `web/content/labs.ts`, append-only per task), app-only; an `lb` id must be matched before any `l` rule, and `listItems` needs the labs passed in. `listTrackerItems` gives the tracker's ids; `listItems` adds the courses and the labs.
- Ids come from positions in lists. Only append items; never reorder or delete them. To hide an item, add a flag.
- A test must fail if any id from the tracker is missing, duplicated or renamed.
- Until cut-over, change roadmap content in the tracker first, then mirror it in `web/content/` in the same pull request.

## Privacy and security (this repo is public)
- No personal data in code, fixtures, tests, screenshots or commits: no progress, notes, quiz answers, CV content, contact details. Test data is made up.
- Nothing from `mentor/`, ever.
- Secrets only in environment variables. `web/.env.example` lists names with empty values.
- Every page except `/login` requires sign-in. Every Server Action checks the session and that the user is the owner.
- Validate all input on the server. Links must be `https`.
- Escape user text when rendering, and never use `dangerouslySetInnerHTML` on it.

## Commands (run in `web/`)
| Command | What it does |
|---|---|
| `npm run dev` | Local server at http://localhost:3000 |
| `npm run lint` / `npm run typecheck` | ESLint; route types plus TypeScript |
| `npm test` | Unit tests, including the id and content-sync checks |
| `npm run build` then `npm run test:e2e` | Production build, then Playwright at phone and desktop width |
| `npm run content:sync` | Regenerate `content/tracker-data.ts` after the tracker changes |

## Quality bar (definition of done)
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass in `web/`.
- New logic has unit tests. Each user flow touched has an end-to-end test.
- Screens checked at 390 px and 1280 px wide, light and dark, with no sideways scrolling.
- Accessibility: text contrast at least 4.5:1, visible focus, full keyboard use, labelled controls, touch targets at least 44 px, reduced motion respected.
- UI text in plain English. Define jargon once.

## Reporting back to the PM
End every task with: what changed (files), how it was checked (commands and results), screenshots taken (paths), open questions, and anything not done. Never claim a check passed unless you ran it.
