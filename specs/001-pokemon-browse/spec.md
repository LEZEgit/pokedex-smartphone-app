# Feature Specification: Browse Pokémon

**Feature Branch**: `001-pokemon-browse`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "Browse Pokémon: users can scroll a grid of all Pokémon, where each card shows the sprite, national dex number, name, and type chips, with the card tinted by its primary type. The list loads more as the user scrolls. Users can search by name or number and filter by one or more types and by generation. The screen shows clear loading, empty-result, and error states (with retry). Goal: let a fan find any Pokémon within a few seconds and enjoy browsing."

## Clarifications

### Session 2026-11-28

- Q: Should Pokémon you've already loaded still show up if you close the app and reopen it with no internet connection? → A: Yes. Loaded Pokémon (list data and images) persist on the device across app restarts; only never-loaded Pokémon show an error when offline. (Refined by the Plan-phase amendment below: never-loaded artwork shows a placeholder; no error.)
- Q: Which image should each card in the grid show: the small pixel-art sprite, or the large high-resolution official artwork? → A: Official artwork on every card (classic pixel sprites are not used in the grid).
- Q: Should the app's light/dark theme always follow the phone's system setting, or should users also get an in-app theme switch? → A: Always follow the system setting, switching live when it changes; no in-app theme control in this feature.
- Q: Where should the type and generation filter controls live on the browse screen? → A: In a bottom sheet opened from a Filter button next to the search field; active filters also appear as removable chips above the grid.
- Q: How many card columns should the grid show on a typical phone held upright? → A: 2 columns on phones in portrait; more columns on wider screens (3–4 on tablets), with cards never narrower than about 150 pt.

### Plan-phase amendment 2026-11-28

- Q: Search and filters need an index of all 1,025 Pokémon anyway, so should the grid still load Pokémon page by page from the network? → A: No. The app loads a compact index of all 1,025 Pokémon (number, name, types) in one initial load and stores it on the device. The whole grid is then available; only each card's official artwork loads as it scrolls into view. Mid-scroll network failures affect artwork only (per-card placeholder with retry).

### Device-validation amendment 2026-11-29

- Q: Should the end-of-list marker do anything? → A: Yes. It is an understated button: tapping it scrolls the grid back to the first card (owner request, recorded in contracts/ui-browse.md; task T086).

- Q: After the connection drops mid-scroll and returns, some cards stayed blank (no artwork, no retry) even after reloading. How must artwork recover? → A: A download that neither loads nor fails within 15 seconds counts as failed (placeholder + retry), so no card stays blank indefinitely; and failed artwork retries automatically as soon as the connection returns, without scrolling or tapping.

### Liquid Glass amendment 2026-11-29 (constitution v1.1.0)

- Q: Which parts of FandomDex should be Liquid Glass? → A: The floating controls layer only (header, search bar, filter button, active-filter chips, filter sheet, and buttons such as Retry, Clear and artwork retry). Cards stay solid, type-tinted content and scroll underneath the glass.
- Q: What should glass look like where native Liquid Glass is not available (Android, iOS < 26)? → A: A frosted translucent surface (no blur) with a light highlight border.

### Base-forms amendment 2026-11-30 (owner request after the MVP, User Story 4)

Source: [future-animation-suggestion.md](../future-animation-suggestion.md), parked 2026-11-29 and picked up after US1–US3.

- Q: Where does the "Base forms only" collapse belong? → A: A new User Story 4 (P4) in this feature, built after US3; the Polish phase runs after it so its gates cover it.
- Q: Tapping an evolved card in the evolution stack should open the detail page, but the detail screen is feature 002. What happens here? → A: Press feedback only, like grid cards (FR-006); feature 002 adds navigation from both the grid and the stack.
- Q: Where does evolution data come from? → A: A static map bundled with the app, generated once at development time from PokéAPI evolution chains. No runtime requests, works offline.
- Q: The collapse animation "blurs" the non-base cards. Real blur or an equivalent? → A: Dim and shrink (no blur library, consistent with the constitution's glass constraint and the 120fps target).
- Q: What counts as a base form? → A: The first stage of an evolution line, including baby Pokémon (Pichu is the base of Pikachu and Raichu). Pokémon that do not evolve are their own base form and stay in the collapsed grid without a stack.
- Q: Which gesture brings the next evolved card to the front of the stack? → A: Swiping up, like scrolling down a list: the next card rises from beneath into the front slot; swiping down goes back.
- Approval: the owner approved the US4 spec, plan and tasks on 2026-11-30, together with the `/speckit-analyze` remediations (constitution "Human review").

### US4 device-validation amendment 2026-11-30 (iPhone)

- Q: Turning on "Base forms only" makes the cards flicker. → A: Defect. The transition must hand over between the grid and its animation without a blank or doubled frame, and artwork must not reload or fade in during it (T117).
- Q: How big should the cards in the evolution stack be? → A: Bigger than grid cards: the front card is centred and about half of the screen's height (50–60%), limited so it never gets wider than most of the screen and the stack still fits.
- Q: How does the stack close? → A: By tapping anywhere outside the cards (or Android back). There is no Close button. Screen readers get a "Close evolution line" action on the stack, and VoiceOver's escape gesture also closes it.
- Q: While swiping through the stack, the cards already passed fade away and disappear. → A: They must stay in sight: cards before the front card stack above it, mirroring the evolutions stacked below it.
- Q (second iPhone pass): The cards behind the front card show a large slice of their footer with the type chips, which looks unaesthetic. → A: Cards behind show only a thin tinted edge, like a stacked deck: their content fades out as they move back and fades in as they come to the front, and deeper edges are dimmer. A thin edge is too small to tap, so tap zones at least 44 pt tall above and below the front card bring the neighbouring card forward (T121).
- Q: A hard swipe skips several cards. → A: One card per swipe, however fast the gesture (T122).
- Q: The cards look too rounded. → A: Less rounded corners on every card (grid, stack, loading placeholders), from one card-radius token (T123).
- Q (third iPhone pass): The stacked edges are too thin, and the cards behind do not read as "under" the front card. → A: Slightly thicker edges, and cards behind are shaded darker the further back they are (T124).
- Q: With a non-base card in front, tapping the empty area needs two or more taps to close; with the base in front, one tap. → A: Defect: one tap anywhere outside the cards closes the stack, whichever card is in front (T125). Cause: after a swipe, React Native's scroll view can still consider itself "animating" and swallow the first tap; the stack now classifies taps from raw touches instead.
- Q (fourth iPhone pass): Closing from an evolved card (e.g. Charizard) flies Charizard back to the grid, where it suddenly turns into Charmander. → A: Defect: the stack must first visibly reshuffle back to the base card, then fly the base card back (US4-7) (T126).
- Q: In the grid, the stacked-cards hint under a base card has the same colour as the base card itself. → A: The hint's edges are shaded darker per step, like the cards behind in the evolution stack (T127).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the Pokédex grid (Priority: P1)

A fan opens the app and immediately sees a grid of Pokémon cards in National Pokédex order.
Each card shows the Pokémon's official artwork, its national dex number, its name, and chips for each of
its types, with the card's background tinted by the Pokémon's primary type. After a single
initial load, the fan can scroll smoothly through the entire Pokédex, with each Pokémon's
artwork appearing as its card comes into view. While content is loading, or if loading fails,
the screen clearly says so and offers a way to try again.

**Why this priority**: This is the core of the app and the first impression. Without the grid,
search and filters have nothing to act on. On its own it already delivers a usable, enjoyable
Pokédex.

**Independent Test**: Launch the app with no search or filters applied, scroll from the first
Pokémon to the last, and confirm every card renders correctly and loading/error states appear
when expected.

**Acceptance Scenarios**:

1. **Given** the app is opened for the first time with a working connection, **When** the
   browse screen appears, **Then** placeholder cards are shown while loading and are replaced
   by real Pokémon cards starting with #0001 Bulbasaur.
2. **Given** the grid is showing, **When** the user looks at any card, **Then** it shows the
   official artwork, the dex number formatted as `#` plus four digits (e.g. `#0025`), the name, and one
   chip per type in the Pokémon's own type order, and the card is tinted with its primary
   type's color.
3. **Given** the initial load has finished, **When** the user scrolls quickly through the grid,
   **Then** every card's number, name, and type chips are visible immediately, and each card's
   artwork fades in (or appears instantly with reduced motion) as it loads, without the list
   jumping or the user losing their place.
4. **Given** the user has reached #1025, the last Pokémon in the Pokédex, **When** they keep
   scrolling, **Then** an end-of-list marker is shown, and tapping it scrolls the grid back to
   #0001 (instantly when reduced motion is on).
5. **Given** there is no connection and nothing has been loaded before, **When** the browse
   screen opens, **Then** a full-screen error explains the problem and offers a Retry action
   that, once the connection is back, loads the grid.
6. **Given** the grid is showing and the connection drops, **When** the user scrolls to cards
   whose artwork has never been loaded, **Then** those cards show a neutral placeholder while
   their number, name, and types stay visible; as soon as the connection returns, the artwork of
   every card on screen loads automatically without scrolling or tapping (tapping the
   placeholder or scrolling the card back into view also retries).
7. **Given** a Pokémon's official artwork is missing or fails to load, **When** its card is shown,
   **Then** a neutral placeholder image is displayed instead and the rest of the card is
   unaffected.

---

### User Story 2 - Search by name or number (Priority: P2)

A fan who knows which Pokémon they want types part of its name or its dex number into a search
field at the top of the screen. The grid narrows to matching Pokémon as they type, searching the
entire Pokédex rather than only what has been scrolled into view.

**Why this priority**: Search is the fastest path to the stated goal of finding any Pokémon
within a few seconds. It builds directly on the grid from Story 1.

**Independent Test**: Type a variety of names, partial names, and numbers into the search field
and confirm the grid shows exactly the expected matches, including Pokémon far beyond the
initially loaded set.

**Acceptance Scenarios**:

1. **Given** the grid is showing, **When** the user types `char`, **Then** the grid shows
   Charmander, Charmeleon, Charizard, and every other Pokémon whose name contains "char"
   (case-insensitive), in dex order.
2. **Given** the grid is showing, **When** the user types `25`, `025`, or `#25`, **Then** the
   grid shows #0025 Pikachu.
3. **Given** only the first few dozen Pokémon have been scrolled into view, **When** the user
   searches for `pecharunt`, **Then** #1025 Pecharunt is found.
4. **Given** the user types a name containing punctuation or symbols differently from the
   official spelling (e.g. `mr mime`, `farfetchd`, `nidoran`), **When** results update,
   **Then** the matching Pokémon (Mr. Mime, Farfetch'd, Nidoran♀ and Nidoran♂) are shown.
5. **Given** a search returns no matches, **When** results update, **Then** an empty state
   explains that nothing matched the search and offers a one-tap action to clear it.
6. **Given** a search is active, **When** the user clears the search field, **Then** the full
   grid returns, scrolled to the top.

---

### User Story 3 - Filter by type and generation (Priority: P3)

A fan exploring the Pokédex narrows the grid by choosing one or two types (e.g. Fire, Dragon)
and/or a generation (e.g. Generation III). Active filters are always visible and easy to remove,
and they combine with any search text.

**Why this priority**: Filters support exploration ("show me all Ghost types from Gen IV")
rather than direct lookup. Valuable, but the app is already useful without them.

**Independent Test**: Apply each type and generation individually and in combination, with and
without search text, and confirm the grid shows exactly the expected Pokémon.

**Acceptance Scenarios**:

1. **Given** no filters are active, **When** the user selects the Fire type, **Then** only
   Pokémon that have Fire as one of their types are shown.
2. **Given** the Fire type is selected, **When** the user also selects the Flying type,
   **Then** the grid shows only Pokémon that have both Fire AND Flying types (e.g. Charizard,
   Moltres, Talonflame), in either type order.
3. **Given** two types are already selected, **When** the user looks at the remaining type
   options, **Then** they are disabled with an explanation that at most two types can be
   combined, until one of the selected types is removed.
4. **Given** no filters are active, **When** the user selects Generation I, **Then** only
   #0001–#0151 are shown.
5. **Given** a type filter and a generation filter are both active, **When** the user also
   types search text, **Then** only Pokémon matching all three conditions are shown.
6. **Given** one or more filters are active, **When** the user looks at the screen, **Then**
   each active filter is visible as a removable chip above the grid, a "Clear all" action is
   available, and the Filter button shows how many filters are active.
7. **Given** the user taps the Filter button, **When** the filter sheet opens, **Then** all 18
   types and all generation options are visible, each tap updates the grid and a live count of
   matching Pokémon immediately, and "Show results", swiping down, or tapping outside closes it.
8. **Given** a filter combination matches nothing, **When** results update, **Then** an empty
   state explains that no Pokémon match the current filters and offers a one-tap action to
   clear them.

---

### User Story 4 - Collapse to base forms and explore evolution lines (Priority: P4)

A fan who wants a tidier overview turns on "Base forms only". The grid collapses so that only the
first stage of each evolution line remains (Bulbasaur, Charmander, Squirtle, Pichu…). As it
collapses, the evolved Pokémon on screen visibly slide beneath their base card, so the fan sees
where they went, and each base card that has evolutions shows cards stacked under it. Tapping a
stacked base card lifts its evolution line into a vertical stack in the middle of the screen with
the base card in front and the evolved forms peeking out beneath it; swiping up brings each evolved
form to the front. Going back reshuffles the stack with the base card on top and returns it to its
place in the grid.

**Why this priority**: It adds delight and a new way to explore (evolution lines) on top of a grid
that is already complete. The app is fully useful without it.

**Independent Test**: Turn the switch on and off at several scroll positions (top, middle, near
Pikachu #0025, the end), then open and close stacks for a three-stage line (Bulbasaur), a branching
line (Eevee), a line with a baby form (Pichu) and a Pokémon that does not evolve (Tauros), and
confirm grid contents, animations and back behaviour, with reduced motion off and on.

**Acceptance Scenarios**:

1. **Given** the full grid is showing, **When** the user turns on "Base forms only", **Then** only
   base forms remain, in dex order (e.g. #0001 Bulbasaur, #0004 Charmander, #0007 Squirtle), and
   Pokémon that do not evolve (e.g. #0128 Tauros, #0132 Ditto) stay in the grid.
2. **Given** cards are on screen, **When** the switch is turned on, **Then** the visible base cards
   float up slightly, the visible evolved cards dim and shrink and slide beneath their base card
   (or fade out where their base is not on screen, e.g. Pikachu, whose base is Pichu #0172), and
   the base cards then settle into the collapsed grid, with the first visible base card staying in
   place so the user does not lose their position. Cards off screen are not animated.
3. **Given** "Base forms only" is on, **When** the user looks at a base card that has evolutions,
   **Then** a sliver of stacked cards shows beneath it, and the screen reader announces how many
   evolutions it holds.
4. **Given** "Base forms only" is on, **When** the user taps a stacked base card, **Then** the card
   moves from its place in the grid to the centre of the screen above a dimmed grid, growing to a
   large card about half the screen's height, and its evolved forms appear stacked beneath it,
   each showing only a small portion, in evolution order.
5. **Given** the evolution stack is open, **When** the user swipes up, **Then** the next evolved
   form rises to the front as a full card while the cards already passed stay in sight, stacked
   above it; swiping down returns to the previous one, and tapping a partly shown card (above or
   below) brings it to the front.
6. **Given** the evolution stack is open, **When** the user taps the front card, **Then** it shows
   press feedback (opening that Pokémon's detail screen is added by feature 002).
7. **Given** the evolution stack is open, **When** the user goes back (tapping anywhere outside the
   cards, or the Android back action), **Then** the cards reshuffle so the base card is
   in front, the evolved cards tuck beneath it, and the base card travels back to its original place
   in the grid.
8. **Given** "Base forms only" is on, **When** the user turns it off, **Then** the evolved cards on
   screen slide out from beneath their base cards to their places in the full grid, keeping the
   user's position.
9. **Given** "Base forms only" is on together with search text or filters, **When** results update,
   **Then** only base forms that match every condition are shown; if none match, the empty state
   says that "Base forms only" is on, and its action clears the search, the filters and the switch.
10. **Given** the OS reduced-motion setting is on, **When** the switch is toggled or a stack is
    opened or closed, **Then** the change happens with a simple fade instead of the motion above.

---

### Edge Cases

- **Search plus filters with zero results**: the empty state names what is active (search
  and/or filters) and clears all of them with one action.
- **Rapid typing**: results reflect the latest text only; intermediate results never flash in
  after newer ones.
- **Whitespace-only search**: treated as no search.
- **Number outside the Pokédex range** (e.g. `0` or `9999`): treated as a normal no-match.
- **Connection lost mid-session**: everything already loaded remains browsable, searchable, and
  filterable; only artwork that was never loaded shows the placeholder.
- **Relaunch while offline**: if the index was stored in an earlier session, the full grid of
  1,025 Pokémon appears without any error; artwork seen before is shown, and artwork never
  seen shows the placeholder.
- **Stalled download**: an artwork download that hangs (e.g. on a dropped connection) is treated as
  failed after 15 seconds, so a card never stays blank indefinitely.
- **Slow connection**: placeholder cards keep their final size so the layout does not shift
  when real content arrives.
- **Long names** (e.g. Fletchinder, Crabominable): name stays readable without overlapping the
  number or type chips (truncated with an ellipsis only if it cannot fit).
- **Navigating away and back**: search text, active filters, and scroll position are kept for
  the rest of the session.
- **Theme change while open**: the screen switches between light and dark immediately and all
  tints and text remain legible.
- **Reduced motion enabled**: loading shimmer and list animations are replaced with static or
  simple fade alternatives.
- **Reduce Transparency enabled** (iOS): every glass surface renders as an opaque surface; layout and
  labels are unchanged.
- **Scrolling under the header**: cards scroll underneath the glass header and stay legible through
  it; the first card is never hidden behind the header at rest.
- **Base form far away in the dex** (e.g. Pikachu #0025 → Pichu #0172): when collapsing, an evolved
  card whose base is not on screen fades out in place instead of sliding; when expanding, it fades in.
- **Branching evolution lines** (e.g. Eevee's 9 members, Tyrogue, Wurmple): every member is in the
  stack, ordered by evolution stage, then dex number.
- **Pokémon that do not evolve**: no stacked-cards hint and no stack; tapping gives press feedback only.
- **Switch tapped again mid-animation**: the switch is disabled until the transition finishes, so
  the grid never shows a half-collapsed state.
- **Toggling keeps the place**: unlike search and filter changes (which return to the top), toggling
  "Base forms only" keeps the user's position (FR-030).
- **Screen rotated or resized while a stack is open**: closing the stack fades it out instead of
  flying to a grid position that no longer exists.
- **Stack opened before the Pokédex has loaded** (e.g. Android restores the app on the stack after
  a restart): the stack closes straight back to the grid, which shows its normal loading or error
  state (FR-015, FR-017).
- **No base form on screen when collapsing** (e.g. a screen of evolved Pokémon whose bases are far
  away): the base of the first visible card becomes the anchor and is placed at the top of the
  visible area (FR-030).

## Requirements *(mandatory)*

### Functional Requirements

#### Grid & cards

- **FR-001**: The browse screen MUST present all 1,025 base species (#0001–#1025, one card
  per national dex number, no alternate forms) as a grid of cards in National Pokédex order.
- **FR-002**: Each card MUST show the official artwork, the national dex number formatted as `#` plus
  four digits, the display name, and one chip per type in the Pokémon's own type order.
- **FR-003**: Each card's background MUST be tinted by its primary type's color, and each type
  chip MUST show the type's name as text (color is never the only indicator).
- **FR-004**: The grid MUST show 2 columns on phones in portrait and add columns as the screen
  widens (3–4 on tablets, more on larger screens), keeping every card at least ~150 pt wide.
- **FR-005**: The number, name, and types of all 1,025 Pokémon MUST be obtained in a single
  initial load. Each card's artwork MUST be loaded only when the card is about to come into
  view, and an end-of-list marker MUST follow the last card. Tapping the marker MUST scroll the
  grid back to the first card (animated, or instantly when reduced motion is on).
- **FR-006**: Cards MUST be tappable with visible press feedback. (Where a tap navigates is
  defined by the Pokémon detail feature.)

#### Search

- **FR-007**: Users MUST be able to search by name; matching MUST be case-insensitive,
  substring-based, and ignore spaces, punctuation, and gender symbols.
- **FR-008**: Users MUST be able to search by dex number; leading `#` and leading zeros MUST
  be ignored, and a numeric query MUST match the Pokémon with exactly that number.
- **FR-009**: Search MUST cover the entire Pokédex, not only Pokémon already scrolled into
  view.
- **FR-010**: Results MUST update while the user types, reflecting only the most recent input.

#### Filters

- **FR-011**: Users MUST be able to select one or two of the 18 types as a filter. When two
  are selected, only Pokémon having both types MUST be shown (AND), and further type
  selection MUST be disabled until one is removed.
- **FR-012**: Users MUST be able to select one generation (Generation I through IX) as a
  filter, or "All generations".
- **FR-013**: Search text, type filters, and the generation filter MUST combine so that only
  Pokémon satisfying all active conditions are shown.
- **FR-014**: Active filters MUST be shown above the grid as individually removable chips, with a single
  action to clear all filters.
- **FR-014a**: Type and generation filters MUST be chosen in a bottom sheet opened from a Filter
  button beside the search field. The button MUST show the number of active filters. The sheet
  MUST show all 18 types at once (each with its type color and name) and all generation options,
  MUST apply selections immediately, MUST show the live number of matching Pokémon, and MUST be
  dismissible by a "Show results" action, by swiping down, or by tapping outside it.

#### Base forms & evolution lines (User Story 4)

- **FR-028**: The browse screen MUST offer a "Base forms only" switch in the floating controls
  layer, off by default and kept for the session like search and filters (FR-021).
- **FR-029**: When the switch is on, the grid MUST show only base forms (the first stage of each
  evolution line, including baby Pokémon and Pokémon that do not evolve) in dex order, combined with
  search and filters: an entry is shown only if it is a base form and matches every other condition.
- **FR-030**: Turning the switch on or off MUST animate the cards currently on screen as described
  in US4-2 and US4-8, finishing with the first visible base card at the same on-screen position
  (if no base form is on screen, the base of the first visible card is placed at the top of the
  visible area). Off-screen cards are not animated. The switch MUST be disabled while the
  transition runs.
- **FR-031**: While the switch is on, each base card that has evolutions MUST show a stacked-cards
  hint, and tapping it MUST open its evolution stack. Base cards without evolutions keep FR-006
  behaviour.
- **FR-032**: The evolution stack MUST show every member of the line (all branches), ordered by
  evolution stage, then dex number, with the base card in front and the others partly visible
  beneath it. The front card MUST be centred and about half the screen's height (50–60%), never
  wider than most of the screen. Swiping up MUST bring the next card to the front and swiping down
  the previous one, one card per swipe however fast the gesture; cards before the front card MUST
  stay partly visible, stacked above it. Cards behind the front card MUST show only a thin tinted
  edge (no content), shaded darker the further back they are, so they read as under the front card. Tapping just above or below the front card MUST bring the neighbouring card
  on that side to the front, with a tap target at least 44 pt tall (FR-024). Screen readers MUST be able to move
  between cards (next/previous actions), hear the position ("2 of 3"), and close the stack.
- **FR-033**: Closing the stack (tapping anywhere outside the cards, or Android back; for screen
  readers, the stack's "Close evolution line" action or VoiceOver's escape gesture; there is no
  Close button; a single tap is always enough, whichever card is in front) MUST
  play the return animation in US4-7 within SC-008's 0.6 seconds from any front card: the
  reshuffle takes the same time however far down the stack the user is, and when the base is more
  than two cards away the front card cross-fades to the base instead of scrolling back. If the base
  card's grid position is no longer available, the stack MUST fade out instead.
- **FR-034**: Evolution data MUST be bundled with the app, so FR-029 to FR-033 work offline and add
  no network requests.

#### States & feedback

- **FR-015**: During the initial load, the screen MUST show placeholder cards matching the
  size of real cards.
- **FR-016**: While a card's artwork is loading, the card MUST show a lightweight placeholder
  in the artwork area, without changing the card's size.
- **FR-017**: When the initial load fails, a full-screen error MUST explain the problem in
  plain language and offer a Retry action.
- **FR-018**: When a card's artwork fails to load, or has neither loaded nor failed within 15
  seconds, the card MUST show a neutral placeholder while keeping its number, name, and types
  visible. It MUST retry automatically when the device's connection returns, and also when the
  card is shown again or the user taps the placeholder.
- **FR-019**: When search and/or filters match nothing, an empty state MUST say so and offer a
  one-tap action to clear the search and filters (and to turn off "Base forms only" when it is on,
  US4-9).
- **FR-020**: Once loaded, the index of all 1,025 Pokémon and every artwork image already shown
  MUST be stored on the device, so the full grid stays browsable, searchable, and filterable
  offline, including after the app is closed and reopened. Artwork never loaded before shows
  the placeholder while offline.
- **FR-021**: Search text, active filters, and scroll position MUST persist for the session
  when the user navigates away from and back to the browse screen.

#### Experience quality (from the project constitution)

- **FR-022**: Scrolling and all screen animations MUST run at the device's native refresh rate
  (up to 120fps) without visible stutter.
- **FR-023**: The screen MUST follow the device's light/dark system setting (switching live when it changes, with no in-app theme control), with all text, including text on
  type-tinted cards and chips, meeting a 4.5:1 contrast ratio.
- **FR-024**: Every interactive element (cards, search field, filter controls, retry and
  clear actions) MUST have an accessible label, and touch targets MUST be at least 44×44 pt.
- **FR-025**: When the device's reduced-motion setting is on, non-essential animations MUST be
  disabled or replaced with simple fades.
- **FR-026**: The floating controls layer (the screen header, the search bar, the filter button,
  active-filter chips, the filter sheet, and buttons such as Retry, Clear and artwork retry) MUST
  use the app's glass surface: native Liquid Glass on iOS 26+ and a frosted translucent surface
  elsewhere. Cards and the grid MUST stay opaque, and the grid MUST scroll underneath the glass
  header.
- **FR-027**: Text and icons on glass MUST meet 4.5:1 contrast against the frosted surface over
  both the lightest and the darkest possible backdrop, and when the OS Reduce Transparency
  setting is on, every glass surface MUST render opaque.

### Key Entities *(include if feature involves data)*

- **Pokémon (summary)**: one entry in the browse grid. Attributes: national dex number,
  display name, official artwork image, one or two types in order (the first is the primary type),
  and the generation it was introduced in.
- **Type**: one of the 18 elemental types (e.g. Fire, Water, Grass). Attributes: name and a
  signature color used for card tints and chips.
- **Generation**: a numbered era of the Pokédex (I–IX), each covering a known range of dex
  numbers and associated with a region (e.g. Generation I — Kanto).
- **Browse query**: the user's current view settings. Attributes: search text, selected
  types, selected generation, and whether "Base forms only" is on. Lives for the session only.
- **Evolution line**: the Pokémon connected by evolution, e.g. Pichu → Pikachu → Raichu. Attributes:
  its members in evolution order; the first member is the base form. Every Pokémon belongs to exactly
  one line (a Pokémon that does not evolve forms a line of one).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user who knows a Pokémon's name or number can bring it on screen within
  5 seconds of starting to type.
- **SC-002**: On first launch over a typical mobile connection (4G: ~10 Mbps down, ~50 ms
  latency), the first screen of real cards appears within 2 seconds; on later launches, within
  1 second.
- **SC-003**: Search and filter results update within 0.5 seconds of the user pausing typing
  or changing a filter.
- **SC-004**: Scrolling from the first to the last Pokémon shows no visible stutter or dropped
  frames at the device's native refresh rate (up to 120fps).
- **SC-005**: 100% of interactive elements are announced correctly by the platform screen
  reader, and 100% of text meets the 4.5:1 contrast ratio in both themes.
- **SC-006**: Every error and empty state offers a recovery action reachable with a single tap.
- **SC-007**: In informal testing, at least 4 out of 5 testers find a requested Pokémon on
  their first attempt without guidance, and describe browsing as smooth.
- **SC-008**: Toggling "Base forms only", opening an evolution stack and closing it each finish
  within 0.6 seconds, with no visible stutter at the device's native refresh rate.

## Assumptions

- **Data source**: Pokémon data and official artwork come from the public PokéAPI dataset; no account
  or sign-in is needed.
- **Card width**: the ≥ 150 pt card width in FR-004 applies to screens at least 340 pt wide; on
  rarer, narrower screens the 2-column minimum takes precedence.
- **Ordering**: the grid is always in National Pokédex order; user-selectable sorting is out of
  scope for this feature.
- **Generation filter**: one generation at a time (or all). Multi-generation selection is out
  of scope.
- **Persistence**: search text and filters are kept for the session only and reset when the
  app is restarted.
- **Offline**: the compact index of all 1,025 Pokémon is kept on the device after the first
  successful load; artwork is kept only for cards the user has actually seen (there is no
  "download all artwork" mode) (FR-020). Since Pokédex data rarely changes, stored data
  is treated as long-lived and is not proactively expired during normal use.
- **Detail view**: tapping a card is in scope only as press feedback. Navigation to a detail
  screen is delivered by the separate Pokémon detail feature (002).
- **Forms**: only base species appear in the grid. Alternate forms (Mega Evolutions, regional
  variants, Gigantamax, cosmetic forms) are out of scope here and may be shown on the detail
  screen (feature 002).
- **"Base form" vs "base species"**: "base species" above means a species without its alternate
  forms (one card per dex number). "Base form" in User Story 4 means the first stage of an evolution
  line. Evolution lines are species-level, as in PokéAPI's evolution chains.
- **Evolution data**: generated once from PokéAPI evolution chains at development time and bundled
  (FR-034). The dex is fixed at #0001–#1025 for this feature, so the data does not change at runtime.
- **Evolution stack navigation**: tapping cards in the stack gives press feedback only; navigation
  to the detail screen is delivered by feature 002.
- **Out of scope**: favorites, teams, sorting, pull-to-refresh, sharing, and an in-app theme switch (the theme follows the system setting).
- **Display names**: English names only.
