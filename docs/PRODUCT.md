# PRODUCT.md

## 1. Product Vision & Differentiator

**Storypointer** is a free-forever, browser-based multiplayer planning poker app that turns sprint estimation into a **tactile 3D tabletop card game**. While existing tools feel like flat web forms, Storypointer's core differentiator is **game-grade visual polish and physicality**. It is purpose-built for **synchronous estimation sessions over screen-share (e.g., Zoom/Meet)** using a **Host vs. Controller** architecture: one facilitator shares the rich 3D card table on the main screen, while participants scan a QR code on their phones (or open a link) to vote privately from a fast, 2D controller.

The [six high-fidelity designs](DESIGN.md#high-fidelity-references) show the intended session from entry through wrap-up. Use them to guide the order of actions and what each person sees on their device.

## 2. Visual & Game-Feel Ambition (The 3D Tabletop)

The Host screen should feel like sitting at a stylized, high-craft digital card table rather than a SaaS dashboard:

- **Tactile Environment:** Rich 3D tabletop surface (e.g., felt/wood textures, warm overhead spotlighting, subtle depth-of-field, and ambient shadows).
- **Physical Card Mechanics:** Cards physically fly from a central deck or player seats onto the table face-down when a vote is locked in, with subtle hover/idle motion and crisp sound effects.
- **Dramatic Reveals:** Triggering a reveal initiates a choreographed, simultaneous 3D card flip across the table, with smooth camera framing that pulls back or tilts to showcase the spread.
- **Consensus & Outlier Moments:** Unanimous votes trigger a celebratory visual/audio flourish (e.g., confetti/table glow), while high/low outliers physically elevate or glow on the table to immediately anchor the team's discussion.
- **Physics-Based Toys:** Players can launch 3D throwable emojis and props from their 2D controllers that arc across the table and bounce off targeted players or cards.

## 3. Architecture: Host vs. Controller Split

|                    | **Host View (Full 3D)**                                                                                                                         | **Controller View (2D Mobile-First)**                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Primary Device** | Desktop / Laptop (screen-shared on Zoom)                                                                                                        | Smartphone (via QR scan) or secondary browser tab                                                                   |
| **Purpose**        | Shared visual focal point, room control, and issue queue                                                                                        | Private card selection, quick reactions, zero battery drain                                                         |
| **Key Elements**   | Full 3D card table, persistent/toggleable join QR code, active story banner, issue queue drawer, reveal/reset controls, consensus breakdown HUD | Tactile 2D fanned/grid card hand, active vote state, Spectator toggle, throwable emoji launcher, active story title |

## 4. Detailed Feature Specifications (Competitor Parity)

### 4.1. Room Creation, Joining & Capacity

On the [desktop landing page](../tmp/references/design/room_creation_join_entry/screen.png), show the table in play before inviting visitors to create or join one. A QR scan takes participants straight to [mobile entry](../tmp/references/design/mobile_join_entry/screen.png) with the room already identified.

- **Frictionless Entry:** Facilitator creates a room in one click (no sign-up or account required) and receives a shareable URL + on-screen QR code. Participants join by entering a display name.
- **No Practical Player Cap:** Supports unlimited participants (designed to scale from a 5-person squad to a 50+ person all-hands session). The 3D table dynamically adapts seating layout and camera distance as players join.
- **Room Password:** Optional room password set at creation; joining players are prompted for the password before entering the table.

### 4.2. Voting Decks & Special Cards

- **Built-In Presets:**
- **Fibonacci:** `0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89`
- **Modified Fibonacci:** `0, ½, 1, 2, 3, 5, 8, 13, 20, 40, 100`
- **Powers of 2:** `1, 2, 4, 8, 16, 32, 64`
- **T-Shirt Sizes:** `XS, S, M, L, XL`

- **Custom Decks:** Facilitator can define custom comma-separated card values at room creation (e.g., risk ratings or custom scales).
- **Utility Cards:** Every deck optionally includes `?` (unsure / need more info) and `☕` (need a break).

### 4.3. Core Voting & Reveal Lifecycle

Compare the [private hand](../tmp/references/design/mobile_controller_2d_card_hand/screen.png) with the [shared table](../tmp/references/design/host_table_planning_poker/screen.png) at the same point in a round. A player can see and swap their pick while everyone else sees only who has locked in.

- **Free Voting & Issue-Linked Voting:** Teams can immediately vote on ad-hoc rounds without adding any issues, or link rounds to items in the Issue Queue.
- **Hidden Voting (Anti-Anchoring):** Votes remain face-down until reveal so players cannot see each other's numbers. The 3D table clearly distinguishes between players who have voted (face-down card on table) and players still thinking. Players can freely change their selected card until the round is revealed.
- **Reveal Mechanics:**
- **Manual Reveal with Countdown:** Facilitator clicks **Reveal** to trigger a brief countdown (e.g., `3–2–1`) followed by a simultaneous 3D card flip.
- **Optional Auto-Reveal:** Configurable toggle that automatically triggers the reveal countdown once 100% of active (non-spectator) voters have placed a card.

- **Re-Vote / Reset Round:** If the team fails to reach consensus after discussion, the facilitator can click **Re-vote** to sweep the cards back off the table and start a fresh round on the same issue.

### 4.4. Results, Consensus & Outliers

The [reveal screen](../tmp/references/design/vote_reveal_flip_consensus/screen.png) keeps votes beside their players so the facilitator can invite discussion before locking in an estimate.

- **Average Calculation:** Automatically computes the arithmetic average for numeric decks, strictly excluding `?`, `☕`, and non-numeric votes.
- **Agreement / Consensus Score:** Displays a visual consensus indicator showing how tightly the team aligned (with a celebratory flourish on 100% unanimity).
- **Distribution Breakdown:** Compact post-reveal bar chart showing the count of votes per card value.
- **Outlier Highlighting:** Automatically highlights the highest and lowest votes (edge cases) on the 3D table so the facilitator can immediately invite those players to share their reasoning.
- **Final Estimate Override:** Facilitator can accept the rounded average or manually select/override the final agreed estimate for the active issue before moving on.

### 4.5. Spectator Mode

- **Role Toggle:** Users can join as a Spectator or toggle between Player and Spectator mid-session.
- **Behavior:** Spectators do not occupy a voting seat, cannot submit cards, and are excluded from reveal progress counts and average/consensus math. They can still view the active issue and send reactions/throwable emojis.

### 4.6. Issue Queue Management

- **Creation & Import:** Facilitator can add issues manually (title + optional link/description), bulk-paste a list of titles or issue URLs from the clipboard, or import a `.csv` file.
- **Queue Controls:** Reorder issues in the sidebar, select any issue as the active voting target, view the recorded estimate badge once completed, and re-select previously estimated issues to re-vote if needed.

### 4.7. Engagement & Facilitation Controls

- **Throwable Emojis & Live Reactions:** Players can tap a target player's name on their 2D controller to hurl an emoji/prop at them on the 3D Host table, or trigger non-disruptive room-wide reactions.
- **Optional Discussion Timer:** Lightweight start/pause/reset countdown timer on the Host HUD to keep refinement discussions timeboxed.
- **Facilitator Controls & Reconnection:** Facilitator can kick/remove disruptive players and optionally toggle whether _only the facilitator_ or _anyone_ can reveal cards. A secret `hostToken` is stored in the facilitator's browser `localStorage` so they automatically reclaim admin controls after a page refresh or brief disconnect.

### 4.8. Session wrap-up

The [session summary](../tmp/references/design/session_summary_history/screen.png) shows how a team can review rounds and copy the results before closing the room. Round history belongs to the active room and expires with it.

## 5. Explicit Non-Goals (Out of Scope for v1)

- User accounts, authentication, or sign-ups.
- Database persistence, server-side session history, or velocity tracking.
- Asynchronous voting mode.
- Third-party integrations (Jira, Linear, Slack, Zoom/Teams/Meet native embeds).
- Built-in voice or video chat.
- Native mobile apps.

## 6. Technical & Deployment Constraints

- **Ephemeral In-Memory State:** All active rooms, queues, and votes live strictly in-memory on the server over WebSockets; rooms auto-expire after inactivity.
- **3D Rendering Performance:** To support uncapped player counts smoothly on a screen-sharing laptop, repeated 3D assets (cards, seat markers, thrown props) should use GPU instancing (`InstancedMesh`) to keep draw calls low, with pixel ratio capped (e.g., max `2`) to prevent high-DPI laptops from dropping frames during Zoom encoding.
- **Hosting & Privacy:** Single-instance private deployment on your existing **Dokku** server at `storypointer.apps.danireson.com`. No user or ticket data is persisted on disk.
