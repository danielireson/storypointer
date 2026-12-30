# AGENTS.md

## Stack and boundaries

For v1, use one pnpm workspace with a single root lockfile and one deployable application. Target Node.js 26, strict TypeScript 6 and ESM. Prefer TypeScript for new scripts. Pin Node and pnpm consistently across local development and Docker during scaffolding. Verify package compatibility and root commands before adding setup instructions to the README.

- **Browser** — React 19, Vite 8, CSS Modules and shared CSS custom properties. Use Three.js and React Three Fiber for the host table.
- **Runtime** — One Fastify 5 process in a single Dokku container serves the built client, `GET /api/health` and Socket.IO 4 over WebSocket on the same HTTP server. Proxy API and socket traffic through Vite in development. Follow the [deployment guide](docs/DEPLOYMENT.md) for the production image and public origin.
- **Quality** — Oxlint, Oxfmt, strict typechecking, Vitest for rules and integration tests, Playwright for browser flows.

### Workspace ownership

| Location | Owns | Workspace dependencies |
| --- | --- | --- |
| `packages/contracts` | Zod 4 schemas and inferred types for commands, acknowledgements, errors and recipient views | None |
| `packages/game` | Server-only pure rules for eligibility, permissions, rounds, estimates and history. Project state into safe recipient views here. | Contracts |
| `apps/server` | HTTP, sockets, credentials, in-memory room registry, command ordering and scheduling | Contracts and game |
| `apps/web` | Entry, host, controller, browser session and shared accessible UI | Contracts |

Keep private room state out of contracts. Use package exports across boundaries and colocate tests with their owners. Put cross-browser flows in `e2e/`. Check imports automatically, including indirect paths from the browser to server-only code.

### Room lifecycle and privacy

- Keep rooms in a process-local Map. Give each room instance a unique identity independent of its reusable invite code. Keep socket and timer handles outside game state. A restart ends all rooms. No database, Redis, external session service or second room owner in v1.
- Clients request actions. The server decides eligibility, accepted votes, deadlines, transitions and results. Validate incoming commands against the shared schemas. For members, derive identity from the authenticated session and check membership, permissions, round and phase on every action. Process commands in server receipt order per room. Deduplicate retries by room instance, actor, applicable round and action ID with bounded retention.
- Pass server time into the rules. Apply due transitions before processing a command, even if a timer callback ran late. Use the same transitions for scheduled wake-ups. Only deliberate activity extends room life. The discussion timer and visual effects cannot trigger reveal.
- Construct outgoing views from explicitly allowed fields. Before reveal the host and spectators see voting status only. A player may also see their own accepted pick. Apply this to acknowledgements, errors, broadcasts and reconnects. Never broadcast raw state or hide private fields in the UI.
- On reconnect, revalidate credentials and send a fresh snapshot with the room instance, revision and applicable deadlines. Ignore superseded updates. Keep facilitator and controller credentials in separate local storage keys so both roles work in one browser. Keep credentials out of invites and follow the [privacy rules](docs/PRODUCT.md#privacy-recovery-and-expiry) for revocation, storage and logging.

### Protocol and resource limits

- Define creation, join, authentication and resume exchanges in `packages/contracts`. Include command IDs, typed acknowledgements, stable error codes, role-specific permissions and server timestamps. Scope round commands to the room instance and round. Follow [reveal precedence](docs/PRODUCT.md#reveal-precedence) when processing deadlines and presence changes.
- Start with complete, recipient-specific snapshots on join, resume and meaningful changes. Include revision, phase, round ID and deadlines. Synchronise tabs belonging to the same identity. Keep one-shot cosmetic events separate and skip replay on recovery. Introduce incremental updates only if profiling justifies them.
- Set shared length limits for names, session titles, card labels, issue titles, links and descriptions. Bound custom deck size, CSV bytes and rows, and socket payload sizes. Enforce limits on the server, preview errors in the UI and test values at and beyond each boundary. Budget for outgoing snapshots as history grows. Preserve accepted history.
- Rate-limit room creation and join attempts in memory. Document and test the chosen limits during implementation, including normal bursts from teams on one network. Avoid an arbitrary participant cap.

### Browser boundaries

- In `apps/web/src`, separate `entry/`, `host/`, `controller/`, `session/` and `shared/`. Let the session layer own Socket.IO, recovery and pending commands. Render accepted state from server snapshots. A pending swap must preserve the last accepted card.
- Start with React state, context and reducers. Use one session layer per browser experience. Keep forms, pending feedback and presentation local. Derive room data from snapshots without duplicating the rules. Add a state or data-fetching library only for a demonstrated need.
- Lazy-load `host/table3d/` only on the host. Use a lightweight preview with fictional data for desktop entry. Keep the controller entirely 2D with no continuous render loop. Check the production join and controller paths for accidental 3D downloads.
- Feed the scene and the 2D fallback the same public table view. Keep controls, roster, progress and results in accessible HTML. Batch repeated meshes and reduce pixel density and effects before sacrificing legibility. Respect reduced motion and host mute. Never gate a transition on animation, physics or sound.
- Generate the table, cards and simple figures procedurally first. Share seat positions between the scene and fallback. Use HTML overlays for names and controls. Serve fonts and runtime assets locally. No Blender pipeline is required for scaffolding.
- Keep rendering inside the web app. Defer a separate studio package, physics engine, animation framework or post-processing stack until a specific tabletop requirement justifies it.

## Git commits

- Automatically make an atomic commit as soon as each coherent change is complete and verified, unless the user asks otherwise. Apply this to every task, including autonomous sessions.
- Review and stage only relevant files or hunks. Include related tests and documentation. Preserve unrelated edits and leave exploratory work uncommitted. Use concise, lowercase, action-led subjects.
- Obtain authorization before pushing, deploying, changing Dokku configuration, rewriting history, discarding changes or incurring costs.

## Autonomous development

- Follow the requested scope and priorities. Check the working tree, recent commits and [roadmap](docs/TASKS.md). Record the start and deadline for timed sessions. Preserve the original deadline across interruptions and context compaction.
- Make routine decisions within the specs. Verify each change and continue through actionable priorities. Check elapsed time between tasks. Before stopping early, review the remaining scope for independent work.
- Record provisional work, failed attempts and what would unblock each task. Leave unverified items unchecked. After interruption reconcile the roadmap with Git history and local edits before resuming.
- At the deadline or when work is exhausted, report commits, uncommitted changes, checks, failures, gaps and the next task. Include reproducible review steps with commands and URLs when available.

## Definition of done

Verify observable behaviour, run relevant available checks and update affected guides. Add focused regression coverage for changed boundaries.

- Use a controlled clock for countdown cutoffs, host absence and expiry. Exercise duplicate commands, stale rounds, removal and code reuse through the server.
- Inspect actual socket payloads before reveal, including reconnects. In Playwright run one host and two isolated controllers through a quick vote, reveal, re-vote and refresh. Also verify a facilitator playing in a separate tab in the same browser context.
- For visual changes compare rendered screens against the [design checks](docs/DESIGN.md#visual-acceptance). Keep physical-device, human and reference checks open until verified.

## Context map

Load only the guides relevant to the task.

- [README](README.md) owns local setup and the guide index.
- [Product](docs/PRODUCT.md) owns behaviour, permissions, scope and non-goals.
- [Design](docs/DESIGN.md) owns presentation, interaction and visual acceptance. Read for UI planning, implementation and review.
- [Tasks](docs/TASKS.md) owns priorities, progress and blockers. Record verified evidence alongside the relevant task.
- [Deployment](docs/DEPLOYMENT.md) owns runtime, preflight, release and rollback.
- Read `tmp/references/design/` for design and UI work. Read other `tmp/` material only when explicitly named in the prompt. Keep local references private and outside builds.

Product rules take precedence over sample content and prototypes. If a conflict affects product behaviour, record the unresolved decision and continue independent work.
