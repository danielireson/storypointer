# AGENTS.md

## Stack and boundaries

Proposed starting stack for scaffolding, following Socialquiz's conventions. Use Node.js, pnpm, strict TypeScript and ESM. Build the web client with React, Vite and CSS Modules. Load Three.js and React Three Fiber only where 3D is needed. Serve the production build and Socket.IO with WebSocket transport from one Fastify process. Use Zod for shared contracts, Vitest for rules and integration tests, Playwright for browser flows, Oxlint and Oxfmt for code checks. Confirm versions and document working root commands during scaffolding.

- Keep estimation, permissions and round transitions independent of rendering and transport. Inject time for countdown and expiry tests.
- The server owns membership, roles, deadlines and results. Validate actions against the current room, round and phase. Handle duplicate actions once. Generate separate public and private views before sending data.
- Keep the controller free of the 3D runtime, including indirect imports. Share tokens and accessible UI. Batch repeated meshes and cap rendering resolution as needed. Animation, physics and audio never advance a round.
- Prefer TypeScript for new scripts and follow the established project runtime.

## Autonomous development

- Follow the requested scope and priorities. Check the working tree, recent commits and [roadmap](docs/TASKS.md). Record the start and deadline for timed sessions. Preserve the original deadline across interruptions and context compaction.
- Make routine decisions within the specs. Verify each change and continue through actionable priorities. Check elapsed time between tasks. Before stopping early, review the remaining scope for independent work.
- Record provisional work, failed attempts and what would unblock each task. Leave unverified items unchecked. After interruption reconcile the roadmap with Git history and local edits before resuming.
- Commit coherent, verified work during autonomous sessions or when requested. Review and stage only relevant files. Use concise, lowercase, action-led subjects. Preserve unrelated edits. Obtain authorization before pushing, deploying, changing Dokku configuration, rewriting history, discarding changes or incurring costs.
- At the deadline or when work is exhausted, report commits, uncommitted changes, checks, failures, gaps and the next task. Include reproducible review steps with commands and URLs when available.

## Definition of done

Verify observable behaviour and add focused regression coverage where appropriate. Run relevant available checks and update affected guides. For multiplayer changes compare independent host and controller sessions, including private payloads and recovery. For visual changes inspect rendered screens against the [design checks](docs/DESIGN.md#visual-acceptance). Keep physical-device, human and reference checks open until verified.

## Context map

Load only the guides relevant to the task.

- [README](README.md) owns local setup and the guide index.
- [Product](docs/PRODUCT.md) owns behaviour, permissions, scope and non-goals.
- [Design](docs/DESIGN.md) owns presentation, interaction and visual acceptance. Read for UI planning, implementation and review.
- [Tasks](docs/TASKS.md) owns priorities, progress and blockers. Record verified evidence alongside the relevant task.
- [Deployment](docs/DEPLOYMENT.md) owns runtime, preflight, release and rollback.
- Read `tmp/references/design/` for design and UI work. Read other `tmp/` material only when explicitly named in the prompt. Keep local references private and outside builds.

Product rules take precedence over sample content and prototypes. If a conflict affects product behaviour, record the unresolved decision and continue independent work.
