---
name: learn-and-handoff
description: Wrap up a long session so a new one can continue without losing anything. Saves durable learnings to Claude Code memory and writes a paste-ready handoff note built from the real state (git, open PRs, CI, deploys, scheduled check-ins). Use when the user says "learn and handoff", "hand off", "handoff note", "wrap up this session", "I want to start a new session", or when a session has grown long and been summarised.
---

# Learn and hand off

Two outputs: **learnings saved to memory** (so every future session knows them) and **a handoff note** the user pastes as the first message of the new session. Build both from the real state, checked now, not from what you remember.

## 1. Check the real state (read-only)

- Git: current branch, uncommitted or unpushed work (`git status`, `git log origin/<branch>..HEAD`). Push or flag anything unpushed: a cloud session's container is discarded.
- Open PRs: `gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100"`, and for each one its head branch, CI result and mergeable state. Include PRs other sessions opened.
- Deploys, if the session shipped something: the latest production deploy for the merge commit and its state.
- This session's scheduled check-ins (`list_triggers`) and PR subscriptions, and any child sessions (`list_sessions` with `children: true`).
- The tracker: read it only if the handoff is about progress or planning. Never write to it.

## 2. Learn: save to memory

Save only what a future session can't get from the repo, git history or CLAUDE.md, following the memory rules in your system prompt:

- **feedback**: how the user wants you to work (corrections and confirmed approaches), with **Why:** and **How to apply:**.
- **project**: decisions made, work waiting on the user, environment facts (network hosts, tags, which machine runs what), with absolute dates.
- **reference**: links to dashboards, artifacts and external resources.

Update an existing note rather than adding a duplicate. Never save keys, tokens, passwords or anything that looks like one. Personal learning progress belongs in the private `mentor/` notes, not in memory notes about this public repo.

## 3. Write the handoff note

One block the user can paste, in this order, with no secrets and no personal details (point to the private notes instead):

1. **Context**: one or two lines on what this work is and where it lives (repo, app URL, tracker URL).
2. **Done this session**: shipped items with PR links and whether each is merged and deployed.
3. **Open PRs**: each with its link, what it does, CI state, and what it waits on (review, "merge it", a migration).
4. **Waiting on the user**: decisions and answers you asked for and didn't get.
5. **Next steps**: in order, each one small enough to start on.
6. **Rules that matter for this work**: only the ones a new session would likely miss (for example: merge only on the user's "merge it"; republish the tracker after content merges; rehearse migrations on a Neon branch first).
7. **Don't redo**: things already checked or decided, so the new session doesn't repeat them.

Show the note in your reply. Don't commit it: this repo is public.

## 4. Tidy up

- Cancel this session's scheduled check-ins that the new session will take over, and say which ones.
- PR events reach one session at a time. Tell the user which PRs the new session should subscribe to, and unsubscribe this session from them only when the user confirms they're moving.
- Don't archive this session yourself. Offer it, and let the user decide.
