# AGENTS.md

## Stack

- TODO: Define tech stack

## Autonomous development

When asked to work autonomously, follow the requested scope, priorities and time budget. Make routine implementation decisions from the project docs without waiting for confirmation.

- Start with the working tree, recent commits and `docs/TASKS.md`. Identify the next actionable task. If the session has a deadline, record it and preserve it across interruptions.
- After each task, verify the result and continue to the next priority. Treat a working build or passing check as a checkpoint, not the end of the session.
- If blocked, record what was tried and what would unblock the task. Leave unverified work unchecked, advance independent tasks and revisit the blocker if circumstances change.
- After an interruption, reconcile the task list with Git history and uncommitted changes. Continue from the last verified point.
- Commit completed, verified work in coherent changes when the session calls for commits. Preserve unrelated changes, stage only relevant files and use concise, lowercase, action-led subjects. Do not push, deploy, rewrite history or discard changes without authorization.
- At the deadline, or when meaningful work in scope is complete or blocked, report completed work, commits, checks and failures, provisional work, blockers and the next task.

## Context map (read on demand)

Do NOT read all docs by default. Load only when relevant to the current prompt.

- `README.md` — Start here for local setup and the guide index.
- `docs/PRODUCT.md` — Read when designing a new feature, changing the data model, or checking v1 non-goals.
- `docs/TASKS.md` — Read when asked to pick up the next task, plan work, or update progress after shipping.
- `docs/DESIGN.md` — Read ONLY when creating or modifying UI components, styles, or layouts.
- `docs/DEPLOYMENT.md` — Read for production configuration, preflight and rollback.
- `tmp/` — Gitignored references; read ONLY when explicitly named in the prompt.
