# Storypointer roadmap

**V1 is implemented and deployed.** The [first public release](VERIFICATION.md#first-public-release) at [storypointer.apps.danireson.com](https://storypointer.apps.danireson.com/) passed automated browser checks. Physical device, hardware performance and team validation remain open.

**Next development session** — Build **Reveal the reasons**, an optional second reveal that lets everyone shape the discussion before the first person speaks. This is a proposal for local development. The deployed game and [outstanding device checks](#remaining-checks) remain unchanged.

## The bigger idea

Storypointer already protects independent estimates. Extend that principle to the conversation that follows. Let the team discover what it disagrees about, test an assumption and see whether the estimates changed. Keep the familiar one-click table and fast path for teams that already agree.

**Demo to aim for.** Five people estimate “Add team invites” at 3, 5, 5, 8 and ?. The host chooses **Ask the table**. Each phone asks “What should we clarify first?” Nobody sees the leading answer. The host reveals three Scope cards and two Dependencies cards. The shared table asks “What work are we including?” The group agrees that email delivery already exists and bulk invitations are separate. A fresh vote comes back 5, 5, 5, 5, 5. The host accepts 5. If the comparison feature is ready, the team can see both distributions together.

**Success criterion.** A player who never speaks can put an overlooked dependency on the shared screen without having to attach their name to it. Rehearse this with one minority response. No automatic recommendation to accept an estimate, no individual change tracking and no reward for conformity.

## Six-hour development plan

Build a thin working flow across server, host and phone first. P19 and P20 form one releasable feature. P21 is a stretch goal. Protect the final hour for P22 and run focused checks as each piece lands. If time runs short, cut comparison and animation first. If privacy or recovery is unverified, keep the feature provisional and do not ship it.

### P19 · Give the room a second private choice

- [ ] **Write the rules and a failing example.** Start with [results](PRODUCT.md#results-and-agreement) and [privacy](PRODUCT.md#privacy-recovery-and-expiry). Add a test for the five-player demo. Treat discussion as optional state within an already revealed round. Keep the original votes, agreement, suggestion, attempt count, timer and acceptance semantics intact.
- [ ] **Define the protocol.** Add strict Zod commands in `packages/contracts` for host open, publish and cancel, and player set or clear. Bind to the current round and use existing action IDs and retry handling. Allow one discussion per reveal, including cancellation. Only the facilitator can open it, before acceptance, even when players may reveal estimates.
- [ ] **Implement private choices.** In `packages/game`, keep one replaceable choice per eligible seat in temporary room state, separate from stored results. Choices are Scope, Dependencies, Technical risk, Testing and Missing context. No free text. Allow players in the revealed roster, including abstainers. Exclude late arrivals, spectators, removed seats and the host identity. Apply deferred roles on the next round as usual.
- [ ] **Enforce publication rules.** Require at least three eligible seats to open and three distinct responses to publish. Allow skipping, swapping and clearing until publication. While collecting, expose only the total response count, eligibility and the recipient’s own choice. No individual completion indicators. Publish only aggregate counts in fixed category order. Erase individual choices immediately. Do not claim anonymity, especially in small groups.
- [ ] **Handle interruptions.** A disconnect retains the choice. Leaving or removal deletes it before publication. Keep published totals fixed. Let the host cancel at any count. Cancel if too few eligible seats remain. Discard unpublished choices on acceptance, re-vote, navigation, summary, closure or expiry. Clear published results when leaving the round. Keep host recovery and normal voting usable. Never copy choices into logs, history, storage, exports or errors.
- [ ] **Prove isolation over real sockets.** Inspect snapshots, acknowledgements, broadcasts and reconnects for two host tabs, two tabs sharing a seat, other players and a spectator. Test invalid labels, early publish, simultaneous publish and swap, repeated commands, stale rounds, removal and a reused room code. Confirm failed commands cannot extend room life. A discussion must never add an estimate attempt.

### P20 · Make the second reveal feel like part of the table

- [ ] **Complete the simplest working flow first.** Add **Ask the table** beside the host’s revealed result in `host/Host.tsx`. Explain the three-person minimum. In `controller/Hand.tsx`, show five optional choices, private selection feedback and a clear action. Explain that only totals will be shared. Show spectators a read-only waiting state. Make selection, replacement and recovery work before adding effects.
- [ ] **Give the host a clear stopping point.** Show “3 responses” with **Reveal reasons** and **Cancel**. Explain why publishing is disabled below the minimum. Never wait for every participant or auto-publish. Preserve the regular re-vote and estimate controls. Make clear when an action will discard unpublished choices.
- [ ] **Stage the reveal.** On publication, group labelled cards by theme on the shared screen with exact counts. Use a single brief flip and a static reduced-motion version. Never animate a reason from a named seat. Render accessible HTML over the existing table, including the 2D fallback. Give phones the same compact result without loading 3D assets.
- [ ] **Turn a result into a question.** Pair each visible theme with one concrete prompt. Scope asks what work is included. Dependencies asks what needs to happen first. Technical risk asks what could invalidate the approach. Testing asks how the team will know it works. Missing context asks what information is missing. Keep minority concerns visible. Leave speaking order, timer and re-vote to the facilitator.
- [ ] **Pass the demo twice.** Add a Playwright flow with isolated controllers. Run the scripted split and a minority case with four responses for Scope and one for Dependencies. Refresh during collection and after publication. Verify the second reveal, normal re-vote, acceptance, summary copy and closure. Repeat a standard round without opening discussion. Small teams must retain their existing flow.

### P21 · Stretch goal · Show what changed

- [ ] **Compare two reveals of the same item.** Start inside the existing host summary using `summary.items[].attempts` in `host/Wrap.tsx`. Show the last two distributions side by side with one scale, deck order, exact counts, utilities, abstentions and each attempt’s sample size. Use stable item IDs, including freehand. Do not expand live payloads or store reasons.
- [ ] **Keep the interpretation honest.** Label the attempts by round. Avoid scoring people or implying a change of mind when the roster may have changed. Test one attempt, identical results, wider disagreement, size decks, different turnouts and 500 reveals. Preserve first-flip consensus, totals and copied text.

### P22 · Verify and hand off

- [ ] **Exercise failure paths.** Test a host disappearing mid-discussion, a third response being withdrawn, stale tabs after a re-vote, a timer expiring and a host abandoning the issue. Ensure no earlier reason or vote appears in a fresh hand. Verify no collection of reasons in ordinary play.
- [ ] **Review presentation.** Check the [visual acceptance criteria](DESIGN.md#visual-acceptance) at 1280 × 720 with the drawer open and closed, 5 and 50 seats, narrow phones, fallback, zoom, keyboard and reduced motion. Keep names, votes and actions legible. Record physical-device checks separately.
- [ ] **Run the checks.** Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Run the new browser test plus `pnpm test:e2e round.spec issues.spec history.spec accessibility.spec recovery.spec`, then the full built suite if feasible. Prioritise privacy and the end-to-end demo over stretch work.
- [ ] **Record the result.** Update product and design rules for verified behaviour and link [verification evidence](VERIFICATION.md). Commit coherent verified changes. Report failures, skipped checks, provisional work and next steps. Keep the current release distinct from local work. No deployment, external services, participant outreach or persistent data.

## P23 · Make the whole app work better on mobile

**User-reported issue** — The current app is difficult to use on mobile. Prioritise improvements across the actual product after P22, ahead of the experimental backlog. The existing device checks below are evidence for this work. Passing those checks alone does not address the usability concern.

- [ ] **Find and reproduce friction.** Walk through entry, creating a room, joining by link or code, private voting, reveal, discussion, queue editing, summary and recovery on phones. Record concrete failures and before/after views using synthetic rooms. Check widths of 320, 375, 390 and 430 CSS pixels, short landscape, zoom, browser chrome and the on-screen keyboard.
- [ ] **Make entry and joining phone-first.** Keep the main action, room code, name, password and validation messages easy to reach. Avoid clipped controls or fields obscured by the keyboard. Test pasted codes, returning from another app and opening an invite in a new tab.
- [ ] **Improve the private hand.** Prioritise the current issue, selected card and vote status. Keep swap, withdrawal, reasons and clear actions reachable with one hand. Test long decks, long titles, larger text, screen rotation and safe areas. Preserve the accepted vote across backgrounding and reconnects.
- [ ] **Make hosting practical on a phone.** Adapt the table, invitation, queue, issue editor, results and summary for narrow screens. Preserve access to reveal, timer, re-vote and acceptance without overlapping the roster. Ensure drawers can be dismissed by touch and keyboard. Keep the host and private hand separate.
- [ ] **Prove the fixes.** Add Playwright regressions for the failures found. Check for horizontal overflow, clipped text, unreachable controls, accidental taps and touch targets of at least 44 × 44 CSS pixels for primary actions. Check desktop layouts too. Record real iOS Safari and Android Chrome results separately from emulation. Keep unsupported device claims open.

## Bigger bets after this session

| Direction              | First playable version                                                                                                                                      | Question to test                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Workshop in a box      | Start an isolated practice table with scripted colleagues, a disputed issue, a late arrival and a second reveal. Let the host take over at any point.       | Can a first-time facilitator learn the whole game alone?                          |
| Estimate by comparison | Privately place an issue below, between or above two agreed reference stories. Reveal the placements together on a shared scale, then play a normal hand.   | Can a team calibrate unfamiliar work without one person proposing a number?       |
| Split the story        | After a scope disagreement, draft smaller issues together, confirm the split and estimate each child while keeping the parent out of double-counted totals. | Can a blocked discussion end with smaller, actionable work?                       |
| Build a sprint         | Arrange the session’s accepted issues on a shared capacity board. Let the host try different combinations without changing estimates.                       | Can a team leave with a realistic shortlist and a clear cut line?                 |
| Shared presentation    | Pair a read-only presentation screen with private facilitator controls. Keep invites, queue editing and moderation off the shared screen.                   | Can a host run the whole meeting from a phone while the table fills a TV or call? |

These are separate product decisions. Keep each experiment room-local and preserve the original express round. Review permissions, privacy and summary semantics before implementation.

## Smaller improvements worth keeping

- **Reveal readability.** Replace distribution pills with labelled bars in deck order. Preserve utilities, abstentions, ties and exact counts. Offer a neutral prompt about the two extremes when the team skips the second reveal.
- **Queue flow.** Show accepted progress. After acceptance offer the next unresolved title in queue order, wrapping once and skipping decided items. Reuse the existing guarded navigation. Test two host tabs and an accepted zero.
- **Wrap-up.** Filter unresolved items and distinguish never-revealed work from undecided attempts. Keep the full summary export unchanged.
- **Backlog and presentation.** Explore queue search, import duplicate previews, optional table themes and a graphics check before screen sharing.

## Remaining checks

### Phone and accessibility · P8, P16, P18

Record the phone model, OS, browser version and connection for each run. Keep public and LAN results separate. Browser emulation and decoded QR images cannot confirm physical behaviour.

- [ ] **Public walkthrough.** Confirm the serving revision and secure WebSocket connection. Scan the host QR code with a phone and run the full [release smoke test](DEPLOYMENT.md#smoke-test). Check private votes, reveal, re-vote, refresh, issue estimation, summary copy and closure. Confirm the old invitation no longer works. Record the verified revision and any failures.
- [ ] **Trusted LAN.** Follow the [physical device setup](DEPLOYMENT.md#verification-environments). Repeat an unprotected join and vote. Measure from scan to usable hand against the [15-second target](PRODUCT.md#quality-targets). Check immediate tap feedback and server confirmation.
- [ ] **Touch and layout.** Join, vote, swap cards, rotate and reload. Check thumb reach, safe areas, zoom and whether the on-screen keyboard obscures inputs or actions. Repeat on a short screen where available.
- [ ] **Assistive technology.** Follow the [visual acceptance checks](DESIGN.md#visual-acceptance) with a keyboard and a screen reader. Record the assistive software, focus order, announcements and any actions that cannot be completed.

### Screen sharing and performance · P11, P16, P17

- [ ] **Hardware rendering.** Run the [attended measurement](VERIFICATION.md#repeat-with-shared-card-resources) on a named laptop. Record browser, GPU and renderer, resolution, display scale, effects and call conditions. Measure dealing, revealing, resizing and reactions with 5–12 players. Compare normal motion with the 60 FPS target and reduced effects with 30 FPS. Record missed targets and follow-up work.
- [ ] **Shared-screen readability.** With an authorised group, share the host window through a compressed call. Check names, voting status, estimates and reactions with the queue open and closed. Include long issue content and the 2D fallback. Record what viewers could read and where they struggled.

### Team feedback · P17

- [ ] **Large rooms.** With an authorised group, check roster scrolling, vote progress and compact seating. Record participant and spectator counts and anonymised feedback. Automated coverage at 50 and 51 seats does not establish performance beyond 50.
- [ ] **Idle warning.** Observe whether teams notice the warning and have enough time to resume or save results. Record feedback separately from simulated expiry tests. Keep current defaults until a change is agreed.

## Delivered scope

| Priority | Implemented and verified in automated checks                                                       |
| -------- | -------------------------------------------------------------------------------------------------- |
| P1–P3    | Production shell, room identity, live connections and private freehand voting                      |
| P4–P6    | Host invitations, mobile joining, accessible voting, recovery, removal and expiry                  |
| P7–P8    | Procedural 3D table, responsive seating, motion controls and 2D fallback                           |
| P9–P10   | Configurable decks, protected rooms, spectators, role changes and automatic reveal                 |
| P11–P13  | Issue queue, CSV import, estimates, history and summary export                                     |
| P14–P15  | Timer, sound, agreement, reactions, targeted throws and celebrations                               |
| P16–P18  | Browser accessibility, privacy, load and recovery checks, container preflight and first deployment |

See [product checks by priority](VERIFICATION.md#product-checks-by-priority) for regression coverage. The detailed implementation checklist and earlier progress log are available with `git show a86ad96:docs/TASKS.md`.

## Local release handoff

- **Local baseline.** The [release candidate](VERIFICATION.md#release-candidate) at `8a3aa88` passed 54 unit and integration tests, 33 Chrome tests in each of development and production, ten each in Firefox and WebKit, and three Docker smoke tests. Use the [local setup guide](../README.md#local-setup) to reproduce the flow.
- **Known limitation.** Normal motion missed its target under software rendering. The [browser measurements](VERIFICATION.md#browser-performance) used emulated controllers without screen sharing. Real GPU and phone results are still needed.
- **First deployment.** On 30 December 2026, `2d2a846` passed fresh preflight and deployed to Dokku from `master`. HTTPS, certificate renewal settings, health, revision, cache headers, WSS and the automated voting walkthrough passed. The test ended with zero rooms and connections. Commit `a86ad96` recorded the outcome in documentation only.
- **Future releases.** The first release had no predecessor. Before any authorised replacement, verify the live revision and [active room counts](DEPLOYMENT.md#release-identity-and-active-rooms) again. Restarting loses in-memory sessions. Wait for rooms to close and follow the [release and rollback procedure](DEPLOYMENT.md#later-releases-and-rollback).

## Updating this list

Follow the [autonomous development rules](../AGENTS.md#autonomous-development). Reconcile the working tree, recent commits and open checks before resuming. Verify against the [definition of done](../AGENTS.md#definition-of-done). Record results and environments in [Verification](VERIFICATION.md), link the evidence beside each completed task and leave blocked checks open with the prerequisite needed to resume. Keep private data out of the record.
