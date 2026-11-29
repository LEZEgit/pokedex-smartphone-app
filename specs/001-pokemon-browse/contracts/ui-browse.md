# Contract: Browse screen UI (feature 001)

The user-facing contract that component tests and manual acceptance checks rely on. Labels are
English (spec Assumptions). `testID`s are stable identifiers for tests and are never shown to users.

## Routes

| Route | File | Presentation |
|-------|------|--------------|
| `/` | `src/app/index.tsx` (re-exports `src/features/browse/BrowseScreen.tsx`) | Browse screen (stack root) |
| `/filters` | `src/app/filters.tsx` | Native form sheet over the browse screen |
| `/line/[base]` | `src/app/line/[base].tsx` (re-exports `src/features/browse/line/EvolutionLineScreen.tsx`) | Transparent modal over the browse screen, `animation: 'none'` (motion is ours, research R17) |

## Elements

| Element | testID | Accessibility label / role | Spec |
|---------|--------|----------------------------|------|
| Search field | `browse-search` | "Search Pokémon by name or number", role `search` | FR-007–010 |
| Clear search (×) | `browse-search-clear` | "Clear search", role `button` | US2-6 |
| Filter button | `browse-filter-button` | "Filters, {n} active" (or "Filters"), role `button` | FR-014a |
| Active filter chip | `active-filter-{type\|gen}-{value}` | "Remove {Fire \| Generation III} filter", role `button` | FR-014 |
| Clear all filters | `active-filters-clear` | "Clear all filters", role `button` | FR-014 |
| Grid | `browse-grid` | — | FR-001, FR-004 |
| Card | `pokemon-card-{number}` | "{Name}, number {n}, {Type1}[ and {Type2}] type", role `button` | FR-002, FR-003, FR-006 |
| Artwork placeholder (failed) | `pokemon-card-{number}-retry` | "Artwork unavailable, tap to retry", role `button` | FR-018 |
| End-of-list marker | `browse-end` | "End of Pokédex", role `button`, hint "Scrolls back to the top"; tapping scrolls the grid to the first card (understated: styled as plain secondary text); instant jump under reduced motion | US1-4, FR-005, T086 |
| Base forms switch | `browse-base-toggle` | "Base forms only", role `switch`, checked state; disabled while the grid transition runs. Glass pill, first item of the row under the search field (before the active-filter chips) | FR-028, FR-030 |
| Stacked base card (base-only mode) | `pokemon-card-{number}` (+ hint `pokemon-card-{number}-stack`) | Card label + ", {k} evolutions", hint "Shows its evolution line", role `button` | FR-031 |
| Skeleton grid | `browse-skeleton` | "Loading Pokémon", busy | FR-015 |
| Full-screen error | `browse-error` | Message text + Retry button `browse-error-retry` ("Retry") | FR-017 |
| Empty state | `browse-empty` | Message naming active search/filters (and "Base forms only" when on) + button `browse-empty-clear` ("Clear search and filters"; "Clear all" when "Base forms only" is on, since the action also turns it off) | FR-019, US4-9 |

### Evolution stack (`/line/[base]`)

| Element | testID | Accessibility | Spec |
|---------|--------|---------------|------|
| Stack | `line-carousel` | role `adjustable`, label = the front card's label + "{Base} evolution line" (an adjustable control groups its children), value "{k} of {n}", increment/decrement move the front card, custom action "Close evolution line" closes the stack; VoiceOver escape also closes it | FR-032, FR-033 |
| Stack card | `line-card-{number}` | Card label + ", {k} of {n} in the {Base} evolution line", role `button` | FR-032, US4-6 |
| Stack screen (tap classifier) | `line-screen` | A short, still touch is classified by where it lands: the front card → its own press feedback; the zone just above / below it → previous / next card; anywhere else → close. Classified from raw touches, so one tap always works even right after a swipe. Not focusable; screen readers use the stack's actions. No Close button (owner decisions 2026-11-30) | FR-032, FR-033 |

### Filter sheet (`/filters`)

| Element | testID | Accessibility | Spec |
|---------|--------|---------------|------|
| Type chip | `filter-type-{type}` | "{Type}", role `checkbox`, checked state; disabled state when 2 are selected and this one is not | FR-011 |
| Max-types hint | `filter-type-limit` | "Up to two types can be combined" (visible when 2 selected) | US3-3 |
| Generation option | `filter-gen-{all\|1..9}` | "All generations" / "Generation {I} – {Region}", role `radio` | FR-012 |
| Result count | `filter-result-count` | "{n} Pokémon match", live region | FR-014a |
| Show results | `filter-show-results` | "Show {n} results", role `button` | FR-014a |

## Visual rules

- **Liquid Glass (FR-026)**: header, search bar, filter button, active-filter chips, filter sheet,
  and the Retry / Clear / artwork-retry buttons are drawn with `GlassSurface` (native glass on iOS
  26+, frosted elsewhere, opaque with Reduce Transparency). Cards and the grid are opaque and scroll
  underneath the glass header.

- Card: fixed height; artwork area square; dex number `#0000` format; name single line with
  ellipsis; up to 2 type chips; background = primary type tint for the current theme; corner radius
  `tokens.radius.card` (also used by loading placeholders and stack hints; scaled with the card in
  the evolution stack).
- Text and chip contrast ≥ 4.5:1 in both themes (enforced by unit test, see research R11).
- Touch targets ≥ 44×44 pt (cards, chips, buttons).
- Motion: card press scale (UI thread), artwork fade-in 150 ms, skeleton shimmer. With reduced
  motion on: no shimmer (static skeleton), no scale, instant image appearance.
- Base-forms transition (research R16): base cards lift by `tokens.motion.collapseLift`; evolved
  cards dim to `tokens.motion.collapsedDim` and scale to `tokens.motion.collapsedScale` while sliding
  beneath their base; total `tokens.motion.collapseDuration`. No blur. Reduced motion: cross-fade.
- Stacked-cards hint: up to 2 card edges, `tokens.layout.stackPeek` apart, below the base card,
  tinted with the next members' `cardTint` and shaded darker by `tokens.motion.stackDimStep` per
  step with the palette's `shade`, so they read as underneath the base card. Base-only rows are taller by `2 × stackPeek`.
- Evolution stack (research R17): front card centred and rendered large (about
  `tokens.layout.stackCardHeightFraction` of the screen height, at most
  `tokens.layout.stackCardMaxWidthFraction` of its width, shrunk if needed so the stack fits); cards
  after it sit behind it, each shifted down, and cards before it sit behind it shifted up (they stay
  in sight), by `tokens.layout.carouselPeek` so only a thin tinted edge shows beyond the card in
  front, like a stacked deck: a card's content fades out as it moves back and in as it comes to the
  front, at most `tokens.layout.carouselVisiblePeeks` edges per side, each scaled down by
  `tokens.motion.stackScaleStep` and shaded darker by `tokens.motion.stackDimStep` per step (the
  palette's `shade` colour), so they read as under the front card. Zones `stackTapZoneHeight()`
  tall (≥ `tokens.layout.minTouchTarget`) just above and below the front card bring the
  neighbouring card forward. Swiping up brings the next card to the front; the
  scroll stops at the neighbouring card however hard the swipe (`disableIntervalMomentum`). Open and
  close fly between the grid rect and the centre in `tokens.motion.carouselDuration`; the close
  reshuffle takes `tokens.motion.carouselRestack` from any card, with
  `carouselRestack + carouselDuration ≤ 600` ms (SC-008). The backdrop is
  a dim scrim, not glass (no glass on content). Reduced motion: fades only.
