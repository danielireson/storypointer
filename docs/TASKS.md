# Storypointer roadmap

**V1 is implemented and deployed.** The [current release](VERIFICATION.md#discussion-and-mobile-release) (`5aa6469`) at [storypointer.apps.danireson.com](https://storypointer.apps.danireson.com/) passed automated browser checks. Physical device, hardware performance and team validation remain open.

**Deployed features** — P19–P21 implement [Reveal the reasons](PRODUCT.md#reveal-the-reasons) and the last-two-reveals comparison. P22 passed locally with 65 unit and integration tests and 37 Chrome checks. [P23](#p23--make-the-whole-app-work-better-on-mobile) tracks the reported phone usability issues. The release includes the initial mobile fixes.

**Next task** — Scan the public QR code and repeat the [smoke test](DEPLOYMENT.md#smoke-test) on physical iPhone and Android devices. Repeat on a trusted LAN. Start with a protected invite, a pasted code, the on-screen keyboard and a private vote across app switching. Use the [mobile checklist](#p23--make-the-whole-app-work-better-on-mobile) and record device-specific failures before moving on to the experimental backlog.

## The bigger idea

Storypointer already protects independent estimates. Extend that principle to the conversation that follows. Let the team discover what it disagrees about, test an assumption and see whether the estimates changed. Keep the familiar one-click table and fast path for teams that already agree.

**Walkthrough.** Five people estimate “Add team invites” at 3, 5, 5, 8 and ?. The host chooses **Ask the table**. Each phone asks “What should we clarify first?” Nobody sees the leading answer. The host reveals three Scope cards and two Dependencies cards. The shared table asks “What work are we including?” The group agrees that email delivery already exists and bulk invitations are separate. A fresh vote comes back 5, 5, 5, 5, 5. The host accepts 5. The team can see both distributions together in the summary.

**Success criterion.** A player who never speaks can put an overlooked dependency on the shared screen without attaching a name. The host sees category totals. Other players may still infer choices in a small group. No automatic recommendation to accept an estimate, no individual change tracking and no reward for conformity.

## Development progress

**P19–P21 evidence** — `f9db455` added the server rules and socket tests, `c12ad2e` tested interrupted collection, `3a757cb` added host and phone controls and `350f0a7` added comparison. See [discussion verification](VERIFICATION.md#discussion-and-comparison).

### P19 · Give the room a second private choice

- [x] **Write the rules and a failing example.** Start with [results](PRODUCT.md#results-and-agreement) and [privacy](PRODUCT.md#privacy-recovery-and-expiry). Add a test for the five-player demo. Treat discussion as optional state within an already revealed round. Keep the original votes, agreement, suggestion, attempt count, timer and acceptance semantics intact.
- [x] **Define the protocol.** Add strict Zod commands in `packages/contracts` for host open, publish and cancel, and player set or clear. Bind to the current round and use existing action IDs and retry handling. Allow one discussion per reveal, including cancellation. Only the facilitator can open it, before acceptance, even when players may reveal estimates.
- [x] **Implement private choices.** In `packages/game`, keep one replaceable choice per eligible seat in temporary room state, separate from stored results. Choices are Scope, Dependencies, Technical risk, Testing and Missing context. No free text. Allow players in the revealed roster, including abstainers. Exclude late arrivals, spectators, removed seats and the host identity. Apply deferred roles on the next round as usual.
- [x] **Enforce publication rules.** Require at least three eligible seats to open and three distinct responses to publish. Allow skipping, swapping and clearing until publication. While collecting, expose only the total response count, eligibility and the recipient’s own choice. No individual completion indicators. Publish only aggregate counts in fixed category order. Erase individual choices immediately. Do not claim anonymity, especially in small groups.
- [x] **Handle interruptions.** A disconnect retains the choice. Leaving or removal deletes it before publication. Keep published totals fixed. Let the host cancel at any count. Cancel if too few eligible seats remain. Discard unpublished choices on acceptance, re-vote, navigation, summary, closure or expiry. Clear published results when leaving the round. Keep host recovery and normal voting usable. Never copy choices into logs, history, storage, exports or errors.
- [x] **Prove isolation over real sockets.** Inspect snapshots, acknowledgements, broadcasts and reconnects for two host tabs, two tabs sharing a seat, other players and a spectator. Test invalid labels, early publish, simultaneous publish and swap, repeated commands, stale rounds, removal and a reused room code. Confirm failed commands cannot extend room life. A discussion must never add an estimate attempt.

### P20 · Make the second reveal feel like part of the table

- [x] **Complete the simplest working flow first.** Add **Ask the table** beside the host’s revealed result in `host/Host.tsx`. Explain the three-person minimum. In `controller/Hand.tsx`, show five optional choices, private selection feedback and a clear action. Explain that only totals will be shared. Show spectators a read-only waiting state. Make selection, replacement and recovery work before adding effects.
- [x] **Give the host a clear stopping point.** Show “3 responses” with **Reveal reasons** and **Cancel**. Explain why publishing is disabled below the minimum. Never wait for every participant or auto-publish. Preserve the regular re-vote and estimate controls. Make clear when an action will discard unpublished choices.
- [x] **Stage the reveal.** On publication, group labelled cards by theme on the shared screen with exact counts. Use a single brief flip and a static reduced-motion version. Never animate a reason from a named seat. Render accessible HTML over the existing table, including the 2D fallback. Give phones the same compact result without loading 3D assets.
- [x] **Turn a result into a question.** Pair each visible theme with one concrete prompt. Scope asks what work is included. Dependencies asks what needs to happen first. Technical risk asks what could invalidate the approach. Testing asks how the team will know it works. Missing context asks what information is missing. Keep minority concerns visible. Leave speaking order, timer and re-vote to the facilitator.
- [x] **Pass the demo twice.** Add a Playwright flow with isolated controllers. Run the scripted split and a minority case with four responses for Scope and one for Dependencies. Refresh during collection and after publication. Verify the second reveal, normal re-vote, acceptance, summary copy and closure. Repeat a standard round without opening discussion. Small teams must retain their existing flow.

### P21 · Show what changed

- [x] **Compare two reveals of the same item.** Start inside the existing host summary using `summary.items[].attempts` in `host/Wrap.tsx`. Show the last two distributions side by side with one scale, deck order, exact counts, utilities, abstentions and each attempt’s sample size. Use stable item IDs, including freehand. Do not expand live payloads or store reasons.
- [x] **Keep the interpretation honest.** Label the attempts by round. Avoid scoring people or implying a change of mind when the roster may have changed. Test one attempt, identical results, wider disagreement, size decks, different turnouts and 500 reveals. Preserve first-flip consensus, totals and copied text.

### P22 · Verify and hand off

- [x] **Exercise failure paths.** Test a host disappearing mid-discussion, a third response being withdrawn, stale tabs after a re-vote, a timer expiring and a host abandoning the issue. Ensure no earlier reason or vote appears in a fresh hand. Verify no collection of reasons in ordinary play.
- [x] **Review presentation.** Check the [visual acceptance criteria](DESIGN.md#visual-acceptance) at 1280 × 720 with the drawer open and closed, 5 and 50 seats, narrow phones, fallback, zoom, keyboard and reduced motion. Keep names, votes and actions legible. Record physical-device checks separately.
- [x] **Run the checks.** Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Run the new browser test plus `pnpm test:e2e round.spec issues.spec history.spec accessibility.spec recovery.spec`, then the full built suite if feasible. Prioritise privacy and the end-to-end demo over stretch work.
- [x] **Record the result.** Update product and design rules for verified behaviour and link [verification evidence](VERIFICATION.md). Commit coherent verified changes. Report failures, skipped checks, provisional work and next steps. Keep the current release distinct from local work. No deployment, external services, participant outreach or persistent data.

## P23 · Make the whole app work better on mobile

**User-reported issue** — The app was difficult to use on phones. The first local improvements are in `613ee93` and `2893f66`. Prioritise hands-on validation and fixes before new features. See [mobile verification](VERIFICATION.md#mobile-verification).

- [x] **Reproduce and address layout problems.** At 320 × 568 the original home screen pushed the main actions below the fold. A host card overlapped a name, and in short landscape the private hand placed the deck below the viewport. Verify the new entry layout, compact roster, action order and touch targets in Playwright.
- [x] **Exercise joining and recovery.** Cover link and code entry, whitespace in pasted codes, a wrong password, a short keyboard viewport, a 64-card deck, portrait and landscape, a connection break, restoring the seat, issue editing, accepting an estimate and summary review.
- [ ] **Confirm on real phones.** Record iOS Safari and Android Chrome separately. Include device model, OS, browser version, text size and browser chrome. Try scanning, pasting from another app, a protected invite in a new tab, password correction and a keyboard obscuring the input. Verify the primary action remains reachable.
- [ ] **Test one-handed play.** Reach every card, swap and withdraw, clear a reason, rotate and background the browser. Confirm the accepted vote survives the return. Check large text, cutouts, bottom insets, long titles, long decks, screen reader navigation and accidental taps.
- [ ] **Facilitate from a phone.** Use a second device as a player. Show the invite, open and dismiss the queue, edit an issue, operate the timer, reveal, re-vote, accept and review the summary. Keep the private hand separate. Record before and after evidence for remaining failures and add regression coverage. Repeat the [device checks](#remaining-checks) as applicable.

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
