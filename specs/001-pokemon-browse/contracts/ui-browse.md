# Contract: Browse screen UI (feature 001)

The user-facing contract that component tests and manual acceptance checks rely on. Labels are
English (spec Assumptions). `testID`s are stable identifiers for tests and are never shown to users.

## Routes

| Route | File | Presentation |
|-------|------|--------------|
| `/` | `src/app/index.tsx` (re-exports `src/features/browse/BrowseScreen.tsx`) | Browse screen (stack root) |
| `/filters` | `src/app/filters.tsx` | Native form sheet over the browse screen |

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
| Skeleton grid | `browse-skeleton` | "Loading Pokémon", busy | FR-015 |
| Full-screen error | `browse-error` | Message text + Retry button `browse-error-retry` ("Retry") | FR-017 |
| Empty state | `browse-empty` | Message naming active search/filters + button `browse-empty-clear` ("Clear search and filters") | FR-019 |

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
  ellipsis; up to 2 type chips; background = primary type tint for the current theme.
- Text and chip contrast ≥ 4.5:1 in both themes (enforced by unit test, see research R11).
- Touch targets ≥ 44×44 pt (cards, chips, buttons).
- Motion: card press scale (UI thread), artwork fade-in 150 ms, skeleton shimmer. With reduced
  motion on: no shimmer (static skeleton), no scale, instant image appearance.
