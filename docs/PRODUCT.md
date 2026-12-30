# PRODUCT.md

Storypointer is a free-forever browser game for teams estimating work together over Zoom, Meet or another call. Hearing the first estimate can anchor everyone else. Give each person a private hand and let the whole team see where opinions differ at the same moment. The shared screen should feel like a real card table, even through a compressed video call.

## The first complete round

1. The facilitator creates a table in one click and shares the host window with the call.
2. Two colleagues scan the QR code or open the join link, enter their names and join without accounts. The facilitator can play too, using a separate private controller.
3. Start freehand or select an issue. Each player picks a card on a phone or in another browser tab. A card lands face down beside their seat. They can change it privately.
4. The facilitator reveals. After a shared countdown the cards flip together. The team sees each estimate beside its player and can invite the highest and lowest voters to explain their thinking.
5. Discuss, vote again if needed, then agree an estimate. Move on to another issue or copy the summary before closing the room.

Prove this experience with one polished, replayable freehand round first. Follow the [six designs](DESIGN.md#high-fidelity-references) for composition and interaction.

## V1 priorities

1. **Core experience.** Room creation, joining, private hands, the 3D table, reveal, results, re-voting and recovery.
2. **Estimation workflow.** Room options, decks, spectators, issue queue, imports, final estimates and summary.
3. **Facilitation and polish.** Timer, targeted throws, room reactions and celebrations.

All three are in scope. Protect voting privacy, legibility and uninterrupted discussion when visual effects compete with them.

## Rooms and roles

- **Host view.** The desktop window shows only shareable information and facilitator controls. Include a toggleable QR code, room code, copyable join link, active issue, queue, voting progress and results. Hosting alone never adds a vote.
- **Facilitator.** Creates the room, manages issues, removes participants, controls the timer, records estimates and closes the room. Only the facilitator can reveal by default. The optional wider permission lets any connected player reveal from a controller. It grants no other controls.
- **Player.** Join via QR code, link or manual code. A scan preselects the room. Enter a display name unique in the room after trimming and ignoring case. Prompt for the room password when set. Keep the private hand lightweight and entirely 2D. Show the active issue, progress, own pick, role and reactions.
- **Spectator.** May join directly or switch roles. Show the issue, progress and public results. Allow reactions. Exclude spectators from seating, voting, reveal controls and calculations.
- **Defaults.** Start with an optional session name, no password, Fibonacci, utility cards enabled and manual reveal. Allow configuration before creation. Keep the deck fixed for the room.

## Decks

| Preset | Cards in order |
| --- | --- |
| Fibonacci | 0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89 |
| Modified Fibonacci | 0, ½, 1, 2, 3, 5, 8, 13, 20, 40, 100 |
| Powers of two | 1, 2, 4, 8, 16, 32, 64 |
| T-shirt sizes | XS, S, M, L, XL |

Custom decks use comma-separated labels in facilitator order. Trim whitespace and reject empty or duplicate values. Reserve `?` (unsure) and `☕` (break) for the optional utility pair on any deck. Treat ½ as 0.5. A deck is numeric when every ordinary card represents a finite decimal number or ½. Reject equivalent numeric duplicates. Rank numeric cards by value and other decks by listed order.

## Round lifecycle

The server decides every transition. Use the same rules for freehand and issue rounds. The host and controllers follow the same round even if a client misses an animation.

| Phase | Rules |
| --- | --- |
| Voting | Open immediately. Connected players can join, select or replace a card. Acknowledge the accepted pick privately. Show everyone else only voting status. Switching to spectator withdraws the vote. |
| Countdown | Require at least one accepted vote. Freeze the eligible roster for three seconds. Those players can still vote or swap until the server deadline. New arrivals wait for the next round. Defer role changes until then. |
| Revealed | Publish the last accepted pick per voter together. Mark missing votes as abstentions. Reject further votes and stale actions. Keep the result visible during discussion. |
| Next round | Re-vote clears picks on the same issue. Accepting an estimate saves it. Starting another issue or freehand round clears the table and applies pending roles. |
| Summary | Review the room history, copy results, resume with a fresh round or close the room. Closing is final. |

Manual reveal can proceed with missing votes. Auto-reveal starts the same countdown when every eligible voter has voted and at least one vote exists. During voting, count connected players plus disconnected players with accepted votes. Re-evaluate after joins, departures and role changes. Once started, the countdown survives disconnects. Removal revokes the seat and any unrevealed vote. Cancel the countdown if no votes remain. Never rewrite revealed results.

Changing the target or opening the summary during voting requires confirmation to discard any hidden votes. Disable these actions during countdown. After reveal, confirm before leaving an undecided result without an estimate. Keep the revealed attempt in history.

## Results and agreement

- Show a distribution of all submitted labels, including utility cards. List abstentions separately. For numeric decks average only ordinary votes using full precision and display up to two decimal places.
- Agreement is the largest ordinary card count divided by all submitted votes, including utilities. Show the nearest whole percent, reserving 100% for exact unanimity. Celebrate only when at least two voters submitted the same ordinary card with no other submissions. A lone estimate needs no celebration.
- Highlight everyone tied at either extreme when at least two distinct ordinary values occur. Use deck ranking. Exclude utilities. With only utilities, show the distribution and invite discussion. Omit average, agreement, extremes and suggested estimate.
- Suggest the nearest available numeric card to the mean, breaking ties upwards. Allow the facilitator to choose any ordinary deck card instead. For non-numeric decks omit the mean and require an explicit choice. A final estimate always needs facilitator confirmation.

For example, Fibonacci votes `3, 5, 5, 8, ?` give a mean of 5.25, agreement of 40%, highlights on 3 and 8, and a suggested estimate of 5. With `S, M, M, L`, agreement is 50% and the facilitator chooses the size.

## Issues and summary

Add a title with an optional link and description, paste one title or URL per line, or import CSV with a required `title` column and optional `url` and `description`. Preview errors before adding rows. Treat pasted URLs as links without fetching ticket content. Allow reordering, selecting any issue and revisiting an estimated issue. Keep its badge until a new estimate is accepted.

Keep every reveal as an attempt, grouped by issue or freehand item. A re-vote adds an attempt to the same item. Show expandable distributions, agreed estimates and the number of reveals. Sum only the latest accepted estimate per item for numeric decks. First-flip consensus is the fraction of items with a unanimous celebration on their first reveal. Omit unavailable metrics. Copy a plain-text list of item titles and agreed estimates, marking unresolved items. Never copy credentials or voter names.

## Table feel and facilitation

Deal physical cards onto the lit felt, flip them together with a subtle camera adjustment and lift or ring extremes. Celebrate agreement briefly with light, confetti and sound. Follow [motion and audio guidance](DESIGN.md#motion--micro-interaction).

Players and spectators can select a seated player or the whole table for reactions. Targeted props arc and bounce off seats or cards. Keep effects cosmetic and limit overlapping throws. The facilitator can start, pause and reset a discussion timer. Expiry signals the group and never triggers a reveal.

## Privacy, recovery and expiry

- Before reveal, exclude other people's values from every message, including host and reconnect snapshots. Never send facilitator credentials in a QR code, invite or shared view. Check membership and permissions on every action.
- Keep opaque room credentials in the respective browser's local storage, separating facilitator and controller identities. Restore the same seat, accepted pick or facilitator controls on refresh. A reused room code confers no previous rights. Invalidate credentials on removal, closure or expiry and clear stale local entries on return.
- A disconnected voter keeps their seat and accepted vote. An offline non-voter cannot hold up auto-reveal. If the host disconnects, preserve the room and allow voting. Finish an existing countdown but defer new reveals until the host returns. Never promote a participant automatically.
- Expire rooms after 30 minutes without deliberate user activity. Heartbeats do not count. Warn connected users five minutes beforehand and offer to keep the room open. After expiry or restart, explain that the room ended and offer a fresh start.
- Hold rooms, issues, votes and history in one server process in memory. Keep ticket content, names, votes, passwords and credentials out of persistent application storage and logs. Browser credentials and an explicit user copy of the summary are the intended exceptions.

## Quality targets

Validate these initial targets on named hardware and record actual results. Check the [visual acceptance criteria](DESIGN.md#visual-acceptance) alongside them.

- Aim for joining within 15 seconds of scanning an unprotected room code. Give immediate local tap feedback and distinguish pending from accepted votes.
- Optimise for 5–12 players and support 50 participants per room. Beyond 50, use a compact layout and treat performance as unverified. Avoid an arbitrary product cap.
- Target 60 FPS on a typical screen-sharing laptop and 30 FPS with reduced effects on lower-powered hardware. Keep the controller free of continuous rendering and 3D dependencies.
- Serve the browser app and live WebSocket sessions from the [single Dokku instance](DEPLOYMENT.md).

## Outside v1

- Accounts, sign-up and identity providers. Room passwords and temporary session credentials are supported.
- Database persistence, history across rooms, velocity tracking and asynchronous voting.
- Jira, Linear, Slack and native meeting integrations, built-in voice or video chat and native mobile apps.

## Open decisions

Select reference hardware and browsers for performance checks. Validate the large-room layout and the 30-minute idle window with teams. Use the defaults above until the product rules are revised.
