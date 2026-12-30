# DESIGN.md

## Overview

Storypointer is a multiplayer planning poker tabletop built for synchronous sprint estimation over screen-share. The interface pairs a bright, lightweight white studio canvas with a tactile card table: natural light oak trim, pale sage felt, warm charcoal and deep pine green accents, and crisp white playing cards. The primary Host View frames an unobstructed oval table at the center of a clean white stage for effortless Zoom/Meet legibility, surrounded by lightweight floating HUD controls and a collapsible right-hand issue queue. Companion mobile controllers mirror the same white-and-emerald card craft in a fast, flat 2D hand.

## High-fidelity references

Use these six screens as the visual and interaction direction for Storypointer. Start with the screenshot for composition and hierarchy, then inspect the matching HTML for component details. The exports live in `tmp/references/design/` and are gitignored, so the links work locally when the reference folder is present. [Product scope](PRODUCT.md) governs behavior and v1 boundaries.

| Screen | HTML | What to carry forward |
| --- | --- | --- |
| [Desktop entry](../tmp/references/design/room_creation_join_entry/screen.png) | [Source](../tmp/references/design/room_creation_join_entry/code.html) | Lead with a preview of the populated table. Place deck setup and joining side by side below it. |
| [Mobile entry](../tmp/references/design/mobile_join_entry/screen.png) | [Source](../tmp/references/design/mobile_join_entry/code.html) | Show the room and deck first, then name, optional password and a Player or Spectator choice. |
| [Host table](../tmp/references/design/host_table_planning_poker/screen.png) | [Source](../tmp/references/design/host_table_planning_poker/code.html) | Arrange seated figures and name tags around the oval. Keep the issue and vote count above the table and the flip controls below it. |
| [Private hand](../tmp/references/design/mobile_controller_2d_card_hand/screen.png) | [Source](../tmp/references/design/mobile_controller_2d_card_hand/code.html) | Show the selected card large on sage, with reactions above a two-row fan of cards within thumb reach. |
| [Reveal](../tmp/references/design/vote_reveal_flip_consensus/screen.png) | [Source](../tmp/references/design/vote_reveal_flip_consensus/code.html) | Keep players in place as cards turn face-up. Ring the high and low votes and group the distribution with the final estimate control. |
| [Session wrap-up](../tmp/references/design/session_summary_history/screen.png) | [Source](../tmp/references/design/session_summary_history/code.html) | Lead with session totals and a copy action, then list expandable rounds with their agreed estimates. |

## Colors

The palette pairs **Crisp White** (`#FFFFFF`) and **Pale Sage Felt** (`#D7E8DD`) with **Light Oak** (`#DFD1BC`), **Forest Emerald** (`#1B4D35`), **Warm Charcoal** (`#2D2B28`), and **Deep Pine Green** (`#0F3523`) highlights. The Host View runs in **light mode** so the entire workspace feels airy, playful, and modern while preserving the physicality of a real card table.

- **Primary & Emerald:** Forest emerald anchors primary status indicators, card backs, and active highlights.
- **Secondary & Warm Charcoal:** Warm charcoal (`#2D2B28`) marks active turns, consensus flourishes, and primary facilitator actions like Flip Cards and Deal the Table.
- **Tertiary & Deep Pine Green:** Deep pine green (`#0F3523`), darker than the primary emerald, highlights playful table props, outliers, and secondary interactive controls.
- **Crisp White Cardstock:** Pure white surfaces (`#FFFFFF`) for floating HUD pills and revealed face-up cards.
- **Status:** Emerald success (`#2E7D4F`) for consensus and voted states; warm amber (`#D97706`) for outliers; crimson (`#BA1A1A`) for destructive or timer-expired states.

```yaml
colors:
  felt-baize: "#D7E8DD"
  felt-highlight: "#EBF4EE"
  walnut-rim: "#DFD1BC"
  brass-gold: "#2D2B28"
  ivory-card: "#FFFFFF"
  ivory-ink: "#1A1D1B"
  status-success: "#2E7D4F"
  status-warning: "#D97706"
  light:
    primary: "#1B4D35"
    on-primary: "#FFFFFF"
    primary-container: "#E3F1E8"
    on-primary-container: "#143B28"
    secondary: "#2D2B28"
    on-secondary: "#FFFFFF"
    secondary-container: "#EDEBE6"
    on-secondary-container: "#1F1D1B"
    tertiary: "#0F3523"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#D3EBE0"
    on-tertiary-container: "#092417"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFFFFF"
    on-background: "#1A1D1B"
    surface: "#FFFFFF"
    surface-dim: "#F3F2EE"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAF9F6"
    surface-container: "#F3F1EC"
    surface-container-high: "#EAE7E0"
    surface-container-highest: "#E0DDD4"
    on-surface: "#1A1D1B"
    surface-variant: "#E3E7E3"
    on-surface-variant: "#4B544F"
    outline: "#6E756F"
    outline-variant: "#DCD8CF"
    inverse-surface: "#262B28"
    inverse-on-surface: "#F5F7F5"
    inverse-primary: "#A9CFB7"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#A9CFB7"
    on-primary: "#143726"
    primary-container: "#123524"
    on-primary-container: "#7A9F88"
    secondary: "#D6D2CB"
    on-secondary: "#1F1D1B"
    secondary-container: "#44413C"
    on-secondary-container: "#EDEBE6"
    tertiary: "#7AC79F"
    on-tertiary: "#072115"
    tertiary-container: "#123D29"
    on-tertiary-container: "#D3EBE0"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1D1108"
    on-background: "#F8DDCF"
    surface: "#1D1108"
    surface-dim: "#1D1108"
    surface-bright: "#46362C"
    surface-container-lowest: "#170B05"
    surface-container-low: "#261910"
    surface-container: "#2A1D14"
    surface-container-high: "#36271D"
    surface-container-highest: "#413127"
    on-surface: "#F8DDCF"
    surface-variant: "#414843"
    on-surface-variant: "#C1C8C1"
    outline: "#8B928C"
    outline-variant: "#414843"
    inverse-surface: "#F8DDCF"
    inverse-on-surface: "#3D2D23"
    inverse-primary: "#436652"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Bricolage Grotesque** brings warm, crafted personality to card values, story banners, and display headings. **Inter** handles all HUD labels, player names, and issue queue rows with crisp legibility over screen-share. **IBM Plex Mono** formats room codes, timers, and tabular vote counts.

```yaml
typography:
  display-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.02em
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.02em
```

## Layout & Spacing

The Host View uses a full-bleed stage layout (`100vw` / `min-h-screen`) centered on the card table, with floating HUD clusters anchored to a `16px` outer safe margin and a collapsible `320px` right-hand Issue Queue drawer. All spacing follows a strict `4px` / `8px` grid so HUD pills, card trays, and queue items align cleanly.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

Depth comes from warm overhead spotlighting on the center of the felt table, paired with soft ambient shadows beneath floating HUD panels and physical cardstock. HUD panels sit at `surface-container-low` / `surface-container` with subtle `1px` borders (`outline-variant`) to separate controls from the table without heavy drop shadows or visual clutter.

## Shapes

Crisp Casino Bevel geometry balances tactile card corners (`16px`) with compact, structured HUD panels (`8px` and `12px`) and pill-shaped status badges (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion feels physical and responsive: HUD toggles land in `120ms`, cards deal onto the felt with a crisp `240ms` deceleration, and the simultaneous reveal flip unfolds over `420ms`. Respect `prefers-reduced-motion` and animate only `transform` and `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-deal:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  card-flip:
    duration: 420ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  drawer-slide:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is **warm, concise, and action-oriented**. Use sentence case for all labels, headings, and queue items. Lead buttons with clear verbs (`Reveal Cards`, `Re-vote Round`, `Add Issue`, `Copy Join Link`). Refer consistently to **Players**, **Spectators**, **Issues**, and **Table**. Empty states stay encouraging and direct (e.g., `"No issues queued yet — voting freehand"`).

## Components

Use the [screen exports](#high-fidelity-references) to compare shared components in context. The room badge and issue status should be recognizable on both devices. Give the selected card a clear raised edge in the private hand and show only the emerald back on the shared table until reveal.
