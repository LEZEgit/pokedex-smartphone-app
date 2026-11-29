---

description: "Task list for feature 001: Browse Pokémon"
---

# Tasks: Browse Pokémon

**Input**: Design documents from `/specs/001-pokemon-browse/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: INCLUDED. Constitution Principle V requires unit tests for logic and component tests for
key screens (loading / loaded / empty / error). Within each phase, write a test task before its
implementation task and confirm it fails first.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested
independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: User story the task belongs to (US1, US2, US3, US4)
- Paths are relative to the repository root. Tests are colocated in `__tests__/` next to the code.
- Citations like `data-model.md DexEntry.types` point to the canonical field rules; don't restate them.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Expo project scaffolded into the existing repo, configured, with tooling ready.

- [X] T001 Scaffold the app: run `npx create-expo-app@latest fandomdex-scaffold --template default` in `c:\D_drive`, move its contents (including dotfiles, excluding `.git`) into the repo root, merge its `.gitignore` into the existing root `.gitignore`, then delete `c:\D_drive\fandomdex-scaffold` (research R1, plan "Implementation Notes")
- [X] T002 Run `npm run reset-project` non-interactively (pipe `n` into it so the example files are deleted, not moved: `echo n | npm run reset-project`), remove any leftover example assets/components, and make sure routes live in `src/app/` (move from `app/` if the template uses that), so only `src/app/_layout.tsx` and `src/app/index.tsx` remain
- [X] T003 Configure `app.json`: `name` "FandomDex", `slug` "fandomdex", `userInterfaceStyle` "automatic" (system theme, FR-023), `ios.infoPlist.CADisableMinimumFrameDurationOnPhone: true` (research R8)
- [X] T004 Configure `tsconfig.json`: `"strict": true`, `"noUncheckedIndexedAccess": true`, path alias `"@/*": ["./src/*"]` (constitution Principle III)
- [X] T005 Install runtime dependencies with `npx expo install @shopify/flash-list @tanstack/react-query @tanstack/react-query-persist-client @tanstack/query-async-storage-persister expo-sqlite`, and confirm `expo-image`, `react-native-reanimated`, `react-native-gesture-handler` and `expo-router` are present in `package.json` (plan "Dependency Justification")
- [X] T006 [P] Set up linting: run `npx expo lint` to generate `eslint.config.js`, then add the rules `@typescript-eslint/no-explicit-any: "error"` and `no-restricted-globals` for `fetch` everywhere except `src/data/pokeapi/client.ts` (Principles III and IV)
- [X] T007 [P] Set up testing: `npx expo install jest-expo jest @types/jest @testing-library/react-native -- --save-dev`, create `jest.config.js` (preset `jest-expo`, moduleNameMapper for `@/`), add `jest.setup.ts` with the Reanimated and expo-image test mocks plus FlashList's documented Jest setup (layout mock so items render in tests), and add the `"test": "jest"` and `"typecheck": "tsc --noEmit"` scripts to `package.json`
- [X] T008 Verify the scaffold: `npm run typecheck`, `npx expo lint`, `npx jest --passWithNoTests` all pass, and `npx expo start` opens a blank screen in Expo Go and on the Android emulator. Commit "chore(001): scaffold Expo app"

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Theme, domain types and the cached data layer. Every user story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Theme (Principles I and II)

- [X] T009 [P] Create design tokens (spacing scale, radius, type scale, elevation, motion durations/easings incl. `motion.fadeIn: 150` and `motion.pressScale: 0.97`, layout constants `layout.minTouchTarget: 44`, `layout.minCardWidth: 180`, `layout.filterSheetDetents: [0.6, 1]`) in `src/theme/tokens.ts`; components and logic MUST read these instead of literals (constitution Principle I)
- [X] T010 [P] Create light and dark semantic palettes (background, surface, text primary/secondary, icon, border, accent, error) in `src/theme/palette.ts`
- [X] T011 [P] Write the test for the WCAG 2.x contrast-ratio function (known pairs: black/white = 21, identical = 1) in `src/theme/__tests__/contrast.test.ts`
- [X] T012 [P] Implement `contrastRatio(hexA, hexB)` in `src/theme/contrast.ts`
- [X] T013 Implement the 18 base type colors keyed by `TypeName` (data-model.md `TypeName`), plus per-theme derived `cardTint`, `chipBackground`, `chipText`, `onCardText` in `src/theme/typeColors.ts` (depends on T012, T015)
- [X] T014 Add a test asserting contrast ≥ 4.5:1 for every type × theme × text role (`onCardText` on `cardTint`, `chipText` on `chipBackground`) and for palette text primary/secondary and icon colors on background/surface (constitution Principle II covers essential iconography), in `src/theme/__tests__/typeColors.test.ts` (research R11, SC-005)
- [X] T015 [P] Create domain types `TypeName` + `TYPE_NAMES` (data-model.md `TypeName`), `GenerationId` (data-model.md `GenerationId`), `Generation` (data-model.md `Generation.id`, `Generation.label`, `Generation.region`, `Generation.first`, `Generation.last`), `DexEntry` (data-model.md `DexEntry.number`, `DexEntry.slug`, `DexEntry.name`, `DexEntry.types`, `DexEntry.generation`, `DexEntry.searchKey`), `DexIndex` (data-model.md `DexIndex.schemaVersion`, `DexIndex.fetchedAt`, `DexIndex.entries`) and `INDEX_SCHEMA_VERSION = 1` in `src/data/dex/types.ts`
- [X] T016 Implement `useAppTheme()` returning `{ scheme, colors, tokens, typeColors }` from `useColorScheme()` in `src/theme/useAppTheme.ts` (FR-023)

### Pure data helpers

- [X] T017 [P] Write tests (contiguous, covers exactly 1–1025, `generationOf(151) === 1`, `generationOf(152) === 2`, `generationOf(1025) === 9`) in `src/data/dex/__tests__/generations.test.ts`
- [X] T018 [P] Implement the `GENERATIONS` table and `generationOf(number)` per data-model.md `Generation.first`/`Generation.last` ranges (research R5) in `src/data/dex/generations.ts`
- [X] T019 [P] Write tests for `formatDexNumber` (`1 → "#0001"`, `1025 → "#1025"`) and `artworkUrl` in `src/data/dex/__tests__/format.test.ts`
- [X] T020 [P] Implement `formatDexNumber` in `src/data/dex/format.ts` and `artworkUrl` in `src/data/dex/artwork.ts` (contracts/pokeapi-consumed.md §3)
- [X] T021 [P] Write tests for `normalize` (`"Mr. Mime" → "mrmime"`, `"Farfetch'd" → "farfetchd"`, `"Nidoran♀" → "nidoran"`, `"Flabébé" → "flabebe"`, `"Type: Null" → "typenull"`) in `src/data/dex/__tests__/normalize.test.ts`
- [X] T022 [P] Implement `normalize(s)` per data-model.md `DexEntry.searchKey` in `src/data/dex/normalize.ts`
- [X] T023 [P] Write tests for display names: default rule (`tapu-koko → Tapu Koko`, `iron-treads → Iron Treads`, `bulbasaur → Bulbasaur`) and every override listed in research R3, in `src/data/pokeapi/__tests__/displayName.test.ts`
- [X] T024 [P] Implement `displayName(slug)` with the override map per research R3 and data-model.md `DexEntry.name` in `src/data/pokeapi/displayName.ts`

### PokéAPI client and index build (Principle IV)

- [X] T025 [P] Generate fixtures with a small script `src/data/pokeapi/__fixtures__/generate.ts` (implemented as an in-memory generator, so no JSON is committed) in `src/data/pokeapi/__fixtures__/`: `species.json` (shape per contracts/pokeapi-consumed.md §1, with 1,025 generated entries), one `type-{name}.json` per canonical type covering every fixture species at least once, including a dual-type case in each slot order and at least one id > 1025 form entry to be dropped, plus a fixture helper `createFakeClient({ failOn?: TypeName | 'species' })` in `src/data/pokeapi/__fixtures__/fakeClient.ts`
- [X] T026 [P] Implement the `PokeApiClient` interface and `createPokeApiClient()` fetch implementation (base URL, `getSpeciesList()` → `/pokemon-species?limit=1025`, `getType(name)` → `/type/{name}`, non-2xx throws) returning `unknown` in `src/data/pokeapi/client.ts` (contracts/data-layer.md "Test seam")
- [X] T027 [P] Write tests for the guards (valid fixtures pass; missing `results`, a non-numeric URL id, or a wrong `slot` type fail) in `src/data/pokeapi/__tests__/guards.test.ts`
- [X] T028 [P] Implement the type guards `isSpeciesListResponse` and `isTypeResponse` narrowing `unknown` to the raw shapes in contracts/pokeapi-consumed.md §1–2, plus an `idFromUrl(url)` helper, in `src/data/pokeapi/guards.ts` (research R13)
- [X] T029 Write tests for `buildDexIndex(client)`: produces entries matching data-model.md `DexIndex.entries` (exactly 1–1025, sorted, no gaps); `DexEntry.types` ordered by slot with dual types correct; forms with id > 1025 dropped; `DexEntry.generation` and `DexEntry.searchKey` populated; rejects when any type request fails or a species ends up with 0 types (data-model.md "Validation on build"), in `src/data/pokeapi/__tests__/buildDexIndex.test.ts`
- [X] T030 Implement `buildDexIndex(client): Promise<DexIndex>`: fetch the species list + 18 types in parallel, narrow with guards, merge, validate per data-model.md `DexIndex.entries` and "Validation on build", and stamp data-model.md `DexIndex.schemaVersion` and `DexIndex.fetchedAt`, in `src/data/pokeapi/buildDexIndex.ts` (research R2)
- [X] T031 [P] Create the QueryClient factory (index query `staleTime: Infinity`, `gcTime` ≈ 1 year, `retry: 2` with exponential backoff) in `src/data/query/queryClient.ts` (research R6)
- [X] T032 [P] Create the persister using `createAsyncStoragePersister` over `expo-sqlite/kv-store`, with `maxAge` ≈ 1 year and `buster: String(INDEX_SCHEMA_VERSION)`, in `src/data/query/persister.ts` (research R6, FR-020)
- [X] T033 Create `DataLayerProvider` that supplies a `PokeApiClient` (real by default, injectable for tests) and wraps children in `PersistQueryClientProvider`, in `src/data/DataLayerProvider.tsx`
- [X] T034 Write hook tests with the fake client: `loading → ready` with 1,025 entries; failing client → `error`, then `retry()` with a working client → `ready`; **persistence**: with a stored index in a mocked kv-store, the hook returns `ready` with zero fake-client calls (FR-020), in `src/data/dex/__tests__/useDexIndex.test.tsx`
- [X] T035 Implement `useDexIndex(): DexIndexResult` per contracts/data-layer.md, in `src/data/dex/useDexIndex.ts`

### Shared UI and app shell

- [X] T036 [P] Implement `PressableScale` (Reanimated UI-thread press scale to `tokens.motion.pressScale`, disabled under `useReducedMotion()`, enforces a `tokens.layout.minTouchTarget` minimum hit area) in `src/shared/components/PressableScale.tsx` (FR-024, FR-025)
- [X] T037 [P] Implement `Skeleton` (themed block with shimmer; static when reduced motion is on) in `src/shared/components/Skeleton.tsx` (FR-015, FR-025)
- [X] T038 [P] Implement `ErrorState` (title, plain-language message, Retry button; props for testIDs) in `src/shared/components/ErrorState.tsx` (FR-017)
- [X] T039 [P] Implement `EmptyState` (message + one action button; props for testIDs) in `src/shared/components/EmptyState.tsx` (FR-019)
- [X] T040 Wire the root layout: `GestureHandlerRootView` → `DataLayerProvider` → themed `Stack` (header styled from `useAppTheme`, status bar follows the scheme) in `src/app/_layout.tsx`
- [X] T041 Spike to address risk R9 (before any UI depends on it): register a `filters` route in the root `Stack` with `presentation: 'formSheet'`, `sheetAllowedDetents: tokens.layout.filterSheetDetents`, `sheetGrabberVisible: true`, plus a placeholder `src/app/filters.tsx`; verify open, swipe-down and tap-outside dismissal on the Android emulator and the phone. If it fails, switch to `@gorhom/bottom-sheet` and record the justification in plan.md "Dependency Justification" before continuing. Edit `src/app/_layout.tsx`

### Liquid Glass foundation (added 2026-11-29, constitution v1.1.0; IDs appended)

- [X] T088 Add glass tokens to the palettes (`glassFill`, `glassAlpha`, `glassBorder`) in `src/theme/palette.ts`, a `composite(fill, alpha, backdrop)` + `withAlpha()` helper in `src/theme/contrast.ts`, and a test asserting textPrimary/textSecondary/icon on the frosted fill composited over `#FFFFFF` and `#000000` meet 4.5:1 in both themes, in `src/theme/__tests__/glass.test.ts` (FR-027, research R14)
- [X] T089 Implement `useReduceTransparency()` (AccessibilityInfo, live updates) in `src/shared/hooks/useReduceTransparency.ts` and `GlassSurface` (opaque / native `GlassView` / frosted modes per research R14, `interactive` prop) in `src/shared/components/GlassSurface.tsx`; mock `expo-glass-effect` in `jest.setup.ts`; tests for all three modes in `src/shared/components/__tests__/GlassSurface.test.tsx` (FR-026, FR-027)
- [X] T090 Float a glass header: `headerTransparent` + `GlassSurface` `headerBackground` in `src/app/_layout.tsx`; pad the grid content, skeleton and error/empty states by `useHeaderHeight()` (from `expo-router/react-navigation`) so cards scroll under the glass, in `src/features/browse/BrowseScreen.tsx`, `src/features/browse/components/PokemonGrid.tsx`, `src/features/browse/components/GridSkeleton.tsx` (FR-026)

**Checkpoint**: `npm run typecheck`, `npx expo lint` and `npx jest` pass. The data layer builds and persists the index. User stories can begin.

---

## Phase 3: User Story 1 - Browse the Pokédex grid (Priority: P1) 🎯 MVP

**Goal**: A responsive, type-tinted grid of all 1,025 Pokémon with lazy artwork, plus loading, error and end-of-list states, scrolling at the native refresh rate.

**Independent Test**: Launch with no search or filters, fling from #0001 to #1025, and confirm the cards render correctly and the skeleton, error/Retry, offline relaunch and artwork-placeholder behaviors match quickstart.md rows 1–6.

### Tests for User Story 1

- [X] T042 [P] [US1] Write tests for `columnsForWidth` with `tokens.layout.minCardWidth` = 180 (200 → 2, 360 → 2, 430 → 2, 744 → 4, 834 → 4, 1024 → 5, 2000 → 6) in `src/features/browse/logic/__tests__/columns.test.ts`
- [X] T043 [P] [US1] Write component tests for `PokemonCard`: shows `#0025`, name, one chip per type in order (data-model.md `DexEntry.types`), accessibility label per contracts/ui-browse.md, artwork error → placeholder with `pokemon-card-{n}-retry` → pressing it re-requests the image, in `src/features/browse/components/__tests__/PokemonCard.test.tsx`
- [X] T044 [P] [US1] Write component tests for `BrowseScreen` with `useDexIndex` mocked per state: `browse-skeleton` while loading; `browse-error` + `browse-error-retry` on failure, and retry calls `retry()`; `browse-grid` with the first card `pokemon-card-1` when ready. Separately render `PokemonGrid` with a 3-item array and assert `browse-end` follows the last card. File: `src/features/browse/__tests__/BrowseScreen.test.tsx` (never inside `src/app/`: Expo Router treats every file there as a route)

### Implementation for User Story 1

- [X] T045 [P] [US1] Implement `columnsForWidth(width)` per contracts/data-layer.md, dividing by `tokens.layout.minCardWidth` (no literal), in `src/features/browse/logic/columns.ts` (FR-004)
- [X] T046 [P] [US1] Implement `TypeChip` (type name text on `chipBackground`/`chipText` from `typeColors`, data-model.md `TypeName`) in `src/features/browse/components/TypeChip.tsx` (FR-003)
- [X] T047 [P] [US1] Implement `CardArtwork`: `expo-image` with `cachePolicy="disk"`, `recyclingKey={number}`, a `transition` of `tokens.motion.fadeIn` (0 under reduced motion), a sized loading placeholder, and on error a neutral placeholder button that bumps a retry key (resetting when the card is recycled), in `src/features/browse/components/CardArtwork.tsx` (research R7, FR-016, FR-018)
- [X] T048 [US1] Implement memoized `PokemonCard` (fixed height, `cardTint` background, `CardArtwork`, `formatDexNumber`, single-line name with ellipsis, `TypeChip`s, wrapped in `PressableScale` with no navigation yet, testID and accessibility label per contracts/ui-browse.md) in `src/features/browse/components/PokemonCard.tsx` (FR-002, FR-003, FR-006; depends on T046, T047)
- [X] T049 [P] [US1] Implement `GridSkeleton` (a screenful of card-sized `Skeleton`s using the same column math, testID `browse-skeleton`, accessibility "Loading Pokémon") in `src/features/browse/components/GridSkeleton.tsx` (FR-015)
- [X] T050 [P] [US1] Implement `EndOfList` (testID `browse-end`, "End of Pokédex") in `src/features/browse/components/EndOfList.tsx` (US1-4)
- [X] T051 [US1] Implement `PokemonGrid` on FlashList v2: `numColumns` from `columnsForWidth(useWindowDimensions().width)`, stable `keyExtractor` (data-model.md `DexEntry.number`), memoized `renderItem`, `ListFooterComponent={EndOfList}`, testID `browse-grid` (research R8, FR-001, FR-004, FR-022), in `src/features/browse/components/PokemonGrid.tsx`
- [X] T052 [US1] Implement `useVisiblePokemon()` (US1 version: maps `useDexIndex()` to `VisiblePokemonResult` with all entries, `isFiltered: false`) per contracts/data-layer.md in `src/features/browse/hooks/useVisiblePokemon.ts`
- [X] T053 [US1] Implement `BrowseScreen`: `loading → GridSkeleton`, `error → ErrorState` (testIDs `browse-error`/`browse-error-retry`), `ready → PokemonGrid`; themed background; screen title "FandomDex", in `src/features/browse/BrowseScreen.tsx`; make `src/app/index.tsx` a one-line default re-export of it (FR-015, FR-017)
### Device-validation fixes for User Story 1 (added 2026-11-29; IDs appended so earlier references stay stable)

- [X] T083 [US1] Write tests: an artwork that neither loads nor errors within `ARTWORK_LOAD_TIMEOUT_MS` shows `pokemon-card-{n}-retry` (fake timers), a loaded artwork never does, and a failed artwork returns to `pokemon-card-{n}-artwork` when the reconnect epoch increments, in `src/features/browse/components/__tests__/PokemonCard.recovery.test.tsx` (FR-018)
- [X] T084 [US1] Implement the connectivity module per research R7b: NetInfo listener → reconnect epoch (`useReconnectEpoch()` via `useSyncExternalStore`) + TanStack `onlineManager`; start it from `DataLayerProvider`; add the NetInfo Jest mock to `jest.setup.ts`. File: `src/data/network/connectivity.ts`
- [X] T085 [US1] Add the per-attempt load watchdog (`ARTWORK_LOAD_TIMEOUT_MS = 15000` in `src/data/dex/artwork.ts`) and auto-retry on reconnect epoch to `useArtworkState`/`CardArtwork` in `src/features/browse/components/CardArtwork.tsx` (research R7, FR-018)
- [X] T091 [US1] Restyle US1's floating controls with `GlassSurface` (interactive): the ErrorState Retry button, the EmptyState action, and the artwork-retry button, keeping labels/testIDs; text uses palette text colors (contrast covered by T088). Files: `src/shared/components/ErrorState.tsx`, `src/shared/components/EmptyState.tsx`, `src/features/browse/components/CardArtwork.tsx` (FR-026)
- [X] T087 [US1] Fix the Android-only stuck-artwork bug found on the emulator (research R7c): replace the separate `loaded`/`failed` flags with a single `status` field so a re-request error after a successful load still triggers reconnect auto-retry; add the load → error → reconnect regression test in `src/features/browse/components/__tests__/PokemonCard.recovery.test.tsx`. File: `src/features/browse/components/CardArtwork.tsx` (FR-018)
- [X] T086 [US1] Make the end-of-list marker pressable so tapping "End of Pokédex" scrolls the grid back to the first card (owner spec, merged from a duplicate T083 entry). Keep it understated: same `textSecondary` text and size, no underline, button styling or accent colour; only the subtle `PressableScale` press feedback, hit area at least `tokens.layout.minTouchTarget`. `EndOfList` takes `onPress`; `PokemonGrid` calls the FlashList ref's `scrollToOffset({ offset: 0, animated })`, `animated: false` under `useReducedMotion()`. Accessibility: role `button`, label "End of Pokédex", hint "Scrolls back to the top" (contracts/ui-browse.md). Test: press `browse-end` and assert the scroll call. Files: `src/features/browse/components/EndOfList.tsx`, `src/features/browse/components/PokemonGrid.tsx`, `src/features/browse/__tests__/BrowseScreen.test.tsx` (FR-005, US1-4)

- [X] T054 [US1] Validate US1 on the Android emulator and on the phone in light and dark mode using quickstart.md rows 1–6 (including airplane-mode relaunch for FR-020); measure SC-002 by logging (dev builds only, in `src/data/dex/useDexIndex.ts`) the time from launch to index ready, on first launch over 4G-like conditions and on a cached relaunch, and record both results in the commit message; fix any defects found. Commit "feat(001): US1 browse grid"

**Checkpoint**: User Story 1 is a complete, shippable MVP.

---

## Phase 4: User Story 2 - Search by name or number (Priority: P2)

**Goal**: A search field that narrows the grid across the whole Pokédex by name (punctuation-insensitive) or dex number, with an empty state and one-tap clear.

**Independent Test**: Type the queries from quickstart.md rows 7–8 and confirm exact matches, the empty state and clear behavior. Works with US1 alone, no filters needed.

### Tests for User Story 2

- [X] T055 [P] [US2] Write tests for `applyBrowseQuery` text matching per data-model.md `BrowseQuery.text` and the "applyBrowseQuery" rule 1: `char` → includes 4/5/6 in dex order; `25`, `025`, `#25` → [25]; `pecharunt` → [1025]; `mr mime`, `farfetchd`; `nidoran` → [29, 32]; `"   "` → all; `0` and `9999` → [] in `src/features/browse/logic/__tests__/applyBrowseQuery.test.ts`
- [X] T056 [P] [US2] Write reducer tests for `setText` and `clearAll` (data-model.md `BrowseQuery` actions) in `src/features/browse/state/__tests__/browseQueryReducer.test.ts`
- [X] T057 [P] [US2] Write browse screen search tests: typing in `browse-search` narrows the grid; a no-match query shows `browse-empty`, and `browse-empty-clear` restores the full grid; `browse-search-clear` empties the field, in `src/features/browse/__tests__/BrowseScreen.search.test.tsx`

### Implementation for User Story 2

- [X] T058 [P] [US2] Implement `applyBrowseQuery(entries, query)` with text matching (rule 1 of data-model.md "applyBrowseQuery"; uses `normalize` from `src/data/dex/normalize.ts`; numeric match on data-model.md `DexEntry.number`, substring on `DexEntry.searchKey`) in `src/features/browse/logic/applyBrowseQuery.ts` (FR-007–FR-009)
- [X] T059 [P] [US2] Implement `browseQueryReducer` and `BrowseQueryProvider`/`useBrowseQuery` with state data-model.md `BrowseQuery.text` and the actions `setText` and `clearAll` (the provider throws outside its context), in `src/features/browse/state/BrowseQueryContext.tsx`
- [X] T060 [US2] Mount `BrowseQueryProvider` inside `DataLayerProvider` in `src/app/_layout.tsx` (FR-021: state lives for the session above the screen)
- [X] T061 [US2] Update `useVisiblePokemon()` to read `useBrowseQuery()`, apply `applyBrowseQuery` to `useDeferredValue(query)`, and return `total` and `isFiltered` (research R4, FR-010, SC-003) in `src/features/browse/hooks/useVisiblePokemon.ts`
- [X] T062 [P] [US2] Implement `SearchBar` (input on a `GlassSurface` pill per FR-026, testID `browse-search`, accessibility label per contracts/ui-browse.md, clear button `browse-search-clear` shown when non-empty, `autoCorrect` off, `returnKeyType="search"`) in `src/features/browse/components/SearchBar.tsx` (FR-007, FR-008)
- [X] T063 [US2] Integrate into the browse screen: `SearchBar` above the grid; `EmptyState` (`browse-empty`, message naming the search text, action `browse-empty-clear` → `clearAll`) when `items` is empty; scroll the grid to the top when the search text changes to empty (US2-6), in `src/features/browse/BrowseScreen.tsx` and `src/features/browse/components/PokemonGrid.tsx` (FR-019)
- [X] T064 [US2] Validate US2 on device using quickstart.md rows 7–8 (plus rapid typing), and fix any defects. Commit "feat(001): US2 search"

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Filter by type and generation (Priority: P3)

**Goal**: A native bottom sheet to pick up to two types (AND) and one generation, with live results, removable active-filter chips and a filter count badge.

**Independent Test**: quickstart.md rows 9–11: apply type, dual-type, generation and combined filters, with and without search text, and confirm exact results, the disabled-third-type hint, live counts and all three ways of closing the sheet.

### Tests for User Story 3

- [X] T065 [P] [US3] Extend `applyBrowseQuery` tests with filters (rules 2–3 of data-model.md "applyBrowseQuery"): Fire → only entries containing fire; Fire+Flying → AND in either slot order; Gen I → 1–151 only; type + generation + text → intersection, in `src/features/browse/logic/__tests__/applyBrowseQuery.filters.test.ts`
- [X] T066 [P] [US3] Extend reducer tests: `toggleType` adds/removes and ignores a third type (data-model.md `BrowseQuery.types`); `removeType`; `setGeneration` incl. `null` (data-model.md `BrowseQuery.generation`); `clearFilters` keeps the text; derived `activeFilterCount` and `canAddType`, in `src/features/browse/state/__tests__/browseQueryReducer.filters.test.ts`
- [X] T067 [P] [US3] Write component tests for `FilterSheet`: 18 `filter-type-*` checkboxes; after selecting 2, the others are disabled and `filter-type-limit` is visible; generation radios `filter-gen-all`/`filter-gen-1..9`; `filter-result-count` updates live; `filter-show-results` calls close, in `src/features/browse/components/__tests__/FilterSheet.test.tsx`
- [X] T068 [P] [US3] Write component tests for `ActiveFilterChips` + `FilterButton`: one chip per active filter with "Remove … filter" labels; tapping removes it; `active-filters-clear` clears all; the button label reads "Filters, {n} active", in `src/features/browse/components/__tests__/ActiveFilters.test.tsx`

### Implementation for User Story 3

- [X] T069 [US3] Extend `browseQueryReducer`/context with data-model.md `BrowseQuery.types` and `BrowseQuery.generation`, the actions `toggleType`, `removeType`, `setGeneration` and `clearFilters`, and the derived `activeFilterCount`/`canAddType`, in `src/features/browse/state/BrowseQueryContext.tsx` (FR-011, FR-012)
- [X] T070 [US3] Extend `applyBrowseQuery` with type AND matching against data-model.md `DexEntry.types` and generation matching against `DexEntry.generation` (rules 2–3), in `src/features/browse/logic/applyBrowseQuery.ts` (FR-011–FR-013)
- [X] T071 [P] [US3] Implement `FilterSheet` content (sheet background: native glass on iOS 26+ via a transparent `contentStyle`, otherwise `GlassSurface`, FR-026): a grid of all 18 type chips in `TYPE_NAMES` order (role checkbox, disabled when `!canAddType` and unselected, with the limit hint), a generation radio list labeled "Generation {label} – {region}" from `GENERATIONS`, a live `filter-result-count`, and a "Show {n} results" button, in `src/features/browse/components/FilterSheet.tsx` (FR-014a, US3-3, US3-7)
- [X] T072 [US3] Replace the T041 placeholder: the `/filters` route renders `FilterSheet` with `router.back()` on Show results, in `src/app/filters.tsx`
- [X] T073 [P] [US3] Implement `FilterButton` (interactive `GlassSurface`, icon + count badge, accessibility label "Filters, {n} active", navigates to `/filters`) in `src/features/browse/components/FilterButton.tsx` (FR-014a)
- [X] T074 [P] [US3] Implement `ActiveFilterChips` (horizontal row of removable `GlassSurface` chips for each type and the generation, plus a "Clear all" chip; hidden when no filters are active) in `src/features/browse/components/ActiveFilterChips.tsx` (FR-014)
- [X] T075 [US3] Integrate into the browse screen: `FilterButton` beside `SearchBar`, `ActiveFilterChips` above the grid; the empty-state message names the active search and/or filters and its action clears all of them, in `src/features/browse/BrowseScreen.tsx` (FR-019, US3-8, edge case "search plus filters with zero results")
- [X] T094 [US3] Fix the blank/mis-scrolled grid after clearing filters (reported on device, reproduced on the emulator): FlashList v2 enables chat-style `maintainVisibleContentPosition` by default, which re-anchored the old first item after the data changed and overrode scroll-to-top; disable it, and reserve the floating-controls space with a measured `ListHeaderComponent` spacer instead of changing `contentContainerStyle` padding. Verified every clearing path lands on #1 below the search bar. File: `src/features/browse/components/PokemonGrid.tsx` (US2-6, FR-014)
- [X] T095 [US3] Separate the filter sheet's count + "Show results" + Reset into a fixed header block above a scrolling options area, so it never overlaps the generation options (reported on device). File: `src/features/browse/components/FilterSheet.tsx` (FR-014a)
- [X] T096 [US3] Fix the filter-sheet header overlapping the options on iOS (iOS 27.2.1 screenshot; Android fine): render the sheet as [header `collapsable={false}`, ScrollView] direct siblings with no wrapper views, and move the glass background to the screen's `contentStyle` via the shared `glassBackground()` (research R14 "iOS sheet constraint"). Files: `src/app/filters.tsx`, `src/app/_layout.tsx`, `src/features/browse/components/FilterSheet.tsx`, `src/shared/components/GlassSurface.tsx`. Close after on-device iOS confirmation (FR-014a, FR-026)
- [X] T076 [US3] Validate US3 on device using quickstart.md rows 9–11, and fix any defects. Commit "feat(001): US3 filters"

**Checkpoint**: All user stories work independently and together.

---

## Phase 6: User Story 4 - Collapse to base forms and explore evolution lines (Priority: P4)

**Goal**: A "Base forms only" switch that collapses the grid to the first stage of each evolution line with an animation that shows evolved cards sliding beneath their base, plus a vertical evolution stack opened from a base card, with a return animation on close (spec amendment 2026-11-30).

**Independent Test**: quickstart.md rows 15–18: toggle at several scroll positions, open/close stacks for Bulbasaur, Eevee, Pichu and Tauros, with reduced motion off and on.

### Tests for User Story 4

- [X] T097 [P] [US4] Write tests for the evolution data per data-model.md `EvolutionLine`: every number 1–1025 appears in exactly one line and none > 1025; each known line from data-model.md matches exactly (base first); `baseOf(25) === 172`, `isBase(172)`, `!isBase(25)`, `evolutionCount(133) === 8`, `evolutionCount(132) === 0`, `lineOf(3)` equals `lineOf(1)`, in `src/data/dex/__tests__/evolutions.test.ts`
- [X] T098 [P] [US4] Write `applyBrowseQuery` tests for rule 4 (data-model.md "applyBrowseQuery"): `baseOnly` alone → only base forms in dex order (count equals `EVOLUTION_LINES.length`); with Fire → only base entries that are Fire (4 in, 5 out); text `pikachu` + `baseOnly` → []; `isQueryActive` is true when only `baseOnly` is on; `describeQuery` mentions "Base forms only", in `src/features/browse/logic/__tests__/applyBrowseQuery.baseOnly.test.ts`
- [X] T099 [P] [US4] Write reducer tests: `setBaseOnly(true/false)` (same object when unchanged); `clearFilters` keeps `baseOnly`; `clearAll` resets it; `activeFilterCount` ignores it, in `src/features/browse/state/__tests__/browseQueryReducer.baseOnly.test.ts`
- [X] T100 [P] [US4] Write tests for the pure planner `planGridTransition` (research R16): cell rects from index/columns/scroll offset; collapse from the top with 2 columns → Bulbasaur/Charmander `base`, Ivysaur/Venusaur/Charmeleon/Charizard `tucked` under their base's final rect; a card whose base is off screen (Pikachu) → `fade`; the anchor offset keeps the first visible base at the same y; with no base visible (a window of evolved cards only) the base of the first visible card is anchored at the top of the visible area (FR-030); destination rects use the taller base-only row height (T108); expand is the mirror of collapse, in `src/features/browse/logic/__tests__/gridTransition.test.ts`
- [X] T101 [P] [US4] Write browse screen tests: `browse-base-toggle` has role switch, label "Base forms only" and checked state; turning it on shows `pokemon-card-1` but not `pokemon-card-2`; toggling does not scroll to the top (unlike a search change); a stacked base shows `pokemon-card-1-stack` and the ", 2 evolutions" label; tapping it pushes `/line/1` (mocked router) while tapping `pokemon-card-132` does not; the toggle is disabled while a transition runs; with reduced motion no `grid-transition-overlay` renders; the empty state mentions base forms and its action turns the switch off, in `src/features/browse/__tests__/BrowseScreen.baseForms.test.tsx`
- [X] T102 [P] [US4] Write evolution stack tests (reduced motion mocked on, so transitions are instant): `line-card-{n}` in line order with the base first; card labels include "{k} of {n}"; `line-carousel` increment/decrement accessibility actions change the front card; pressing a peeking card scrolls to it; pressing the front card does not navigate; `line-close` ends in `router.back()`; an invalid or non-base `base` param goes back immediately; with `useDexIndex` mocked as `loading` or `error` the screen goes back immediately (spec edge case "Stack opened before the Pokédex has loaded"), in `src/features/browse/line/__tests__/EvolutionLineScreen.test.tsx`

### Implementation for User Story 4

- [X] T103 [US4] Write `scripts/generate-evolutions.mjs` per research R15 (plain Node ESM, no new dependency), add an ESLint override allowing `fetch` in `scripts/`, add the `"generate:evolutions"` script to `package.json`, run it once, and commit the output `src/data/dex/evolutions.generated.ts` (header: generated, do not edit). The script fails unless the output meets data-model.md `EvolutionLine.EVOLUTION_LINES` (every number 1–1025 exactly once, none > 1025, base first, ordered by stage then number) (FR-034)
- [X] T104 [US4] Implement `baseOf`, `lineOf`, `isBase`, `evolutionCount` with lookup maps built once from `EVOLUTION_LINES`, in `src/data/dex/evolutions.ts` (data-model.md `EvolutionLine`; depends on T103)
- [X] T105 [US4] Add data-model.md `BrowseQuery.baseOnly` (default `false`, not counted in `activeFilterCount`) to `BrowseQuery`/`EMPTY_QUERY`, rule 4 and `isQueryActive` in `src/features/browse/logic/applyBrowseQuery.ts`; the `setBaseOnly` action and API in `src/features/browse/state/BrowseQueryContext.tsx`; and the "Base forms only" wording in `describeQuery` in `src/features/browse/logic/labels.ts` (FR-028, FR-029; depends on T104)
- [X] T106 [P] [US4] Add tokens `motion.collapseLift`, `motion.collapsedDim`, `motion.collapsedScale`, `motion.collapseDuration`, `motion.carouselDuration`, `motion.carouselRestack`, `layout.stackPeek`, `layout.carouselPeek` in `src/theme/tokens.ts` (contracts/ui-browse.md visual rules; durations sized so SC-008's 0.6 s holds), and a test in `src/theme/__tests__/tokens.test.ts` asserting `layout.carouselPeek ≥ layout.minTouchTarget` (FR-032, constitution Principle II), `motion.collapseDuration ≤ 600` and `motion.carouselRestack + motion.carouselDuration ≤ 600` (SC-008)
- [X] T107 [P] [US4] Implement `BaseFormsToggle` (interactive `GlassSurface` pill with the label and a native `Switch`, testID `browse-base-toggle`, accessibility per contracts/ui-browse.md, `disabled` prop) in `src/features/browse/components/BaseFormsToggle.tsx` (FR-028)
- [X] T108 [US4] Extend `PokemonCard` with an optional `stackDepth` (0–2) that draws up to two offset card edges below the card tinted with the next members' `cardTint` (`pokemon-card-{n}-stack`), the ", {k} evolutions" label and hint, and an `onPress` prop; keep it memoized. In `PokemonGrid`, base-only rows are taller by `2 × tokens.layout.stackPeek` and stacked bases get `stackDepth`, in `src/features/browse/components/PokemonCard.tsx` and `src/features/browse/components/PokemonGrid.tsx` (FR-031)
- [X] T109 [US4] Implement `planGridTransition` (pure; reuse the cell-size constants that `PokemonGrid` uses, no literals) in `src/features/browse/logic/gridTransition.ts` (research R16)
- [X] T110 [US4] Implement `GridTransitionOverlay` (testID `grid-transition-overlay`): absolutely positioned card snapshots at their planned rects driven by one Reanimated `progress` value (lift → tuck → settle phases per research R16, evolved cards drawn beneath bases, dim + shrink, no blur), `onFinish` via `runOnJS`, in `src/features/browse/components/GridTransitionOverlay.tsx` (FR-030; depends on T106, T109)
- [X] T111 [US4] Integrate into the browse screen: `BaseFormsToggle` as the first item of the row under the search field, before `ActiveFilterChips`; track the visible range and scroll offset (as built: read from the list's `getAbsoluteLastScrollOffset()` and `getWindowSize()` when the switch flips, with the visible range computed from the fixed grid geometry, so nothing re-renders on scroll); on toggle, plan → show overlay → hide grid, swap data, jump to the anchor offset → reveal on finish, with the toggle disabled meanwhile; reduced motion → cross-fade, no overlay; make the existing scroll-to-top on query change skip changes that only flip `baseOnly`; start the transition when the deferred query's `baseOnly` flips (`visible.query`, not the live switch), and if search text or filters change mid-transition, jump the transition to its end state before applying them (research R16); the empty state names "Base forms only" when on and its action label becomes "Clear all" (contracts/ui-browse.md, US4-9), in `src/features/browse/BrowseScreen.tsx` and `src/features/browse/components/PokemonGrid.tsx` (FR-030, US4-9)
- [X] T112 [US4] Implement `LineTransitionProvider`/`useLineTransition` (open base number, its window rect, hidden-card flag) in `src/features/browse/state/LineTransitionContext.tsx`, mount it in `src/app/_layout.tsx`; a stacked base card reports the tap, the screen derives its window rect from the shared grid geometry and scroll offset (as built, instead of `measureInWindow`), stores it and calls `router.push('/line/[base]')`; the grid hides that card while the stack is open (research R17)
- [X] T113 [US4] Register the `line/[base]` route in the root `Stack` (`presentation: 'transparentModal'`, `animation: 'none'`, `headerShown: false`, `gestureEnabled: false`; verify these option names in the SDK 58 Expo Router docs first, per AGENTS.md) and add `src/app/line/[base].tsx` as a one-line re-export of `src/features/browse/line/EvolutionLineScreen.tsx`
- [X] T114 [US4] Implement `EvolutionCarousel`: vertical Reanimated `Animated.ScrollView` (`snapToInterval` = card height − `tokens.layout.carouselPeek`, `decelerationRate="fast"`, swipe up advances), a `useAnimatedScrollHandler` driving each card's translateY/scale/opacity/zIndex so cards beneath show only their top edge, tapping a peeking card scrolls to it, front-card press is feedback only (FR-006; 002 adds navigation), `line-carousel` adjustable actions and "{k} of {n}" value, in `src/features/browse/line/EvolutionCarousel.tsx` (FR-032)
- [X] T115 [US4] Implement `EvolutionLineScreen`: dim backdrop `line-backdrop` and glass `line-close`; open = backdrop in, base flies from the stored rect to the centre, evolved cards slide out beneath; close (Close, backdrop, Android back via the navigation prevent-remove API) = reshuffle to the base in a fixed `tokens.motion.carouselRestack` (timed scroll when the base is ≤ 2 cards away, otherwise cross-fade), tuck, fly back to the rect, backdrop out, then `router.back()` and unhide the grid card; stale rect → fade; reduced motion → fades only; invalid or non-base param, or `useDexIndex` not `ready` → `router.back()` at once, in `src/features/browse/line/EvolutionLineScreen.tsx` (FR-033, US4-7, US4-10; depends on T112–T114)
- [X] T116 [US4] Validate US4 on the Android emulator, the phone and iOS in light and dark mode using quickstart.md rows 15–18; check SC-008 with the Perf Monitor in Expo Go while toggling at several positions and opening/closing stacks (fall back per plan.md "Risk: base-forms transition frame time" if frames drop); fix any defects. Commit "feat(001): US4 base forms and evolution stack"

### Device-validation fixes for User Story 4 (iPhone, added 2026-11-30; IDs appended)

- [X] T117 [US4] Fix the flicker when toggling "Base forms only": hide the grid with a plain style in the same commit that mounts/unmounts the overlay (not an animated style, which lands a frame late), and stop artwork from reloading and fading in during the transition (`cachePolicy="memory-disk"`, no fade for transition snapshots), in `src/features/browse/BrowseScreen.tsx`, `src/features/browse/hooks/useBaseFormsTransition.ts`, `src/features/browse/components/CardArtwork.tsx`, `src/features/browse/components/GridTransitionOverlay.tsx` (FR-030)
- [X] T118 [US4] Large stack cards: `PokemonCard`/`TypeChip`/`CardArtwork` take a size factor; the stack renders its cards natively at about `tokens.layout.stackCardHeightFraction` of the screen height (capped by `stackCardMaxWidthFraction` of the width and by fitting the stack), and the fly-in/out scales them down to the grid card's size, in `src/features/browse/components/`, `src/features/browse/line/` and `src/theme/tokens.ts` (FR-032)
- [X] T119 [US4] Close by tapping outside the cards: remove the Close button; a tap area behind the cards inside the scroll content calls `router.back()`; add the stack's custom "Close evolution line" accessibility action and `onAccessibilityEscape`; update the stack tests, in `src/features/browse/line/` (FR-033)
- [X] T120 [US4] Keep passed cards in sight: cards before the front card stack above it (mirror of those below, same peek, scale and dim steps, z-order by distance from the front card), the front slot is centred, and tests cover tapping a card above, in `src/features/browse/line/EvolutionCarousel.tsx` (FR-032, US4-5)

- [X] T121 [US4] Stacked-deck look for cards behind the front card: thin tinted edges (`tokens.layout.carouselPeek` reduced), content faded out by distance with a cover in the card's tint, depth dimming kept; tap zones `line-tap-previous` / `line-tap-next` (≥ `tokens.layout.minTouchTarget`) above and below the front card; update the token test and stack tests, in `src/features/browse/line/EvolutionCarousel.tsx`, `src/theme/tokens.ts` (FR-032)
- [X] T122 [US4] One card per swipe: `disableIntervalMomentum` on the stack's scroll view, in `src/features/browse/line/EvolutionCarousel.tsx` (FR-032)
- [X] T123 [US4] Less rounded cards: add `tokens.radius.card` and use it for `PokemonCard` (scaled in the stack), its stack-hint edges, the stack's scrims and `GridSkeleton`, in `src/theme/tokens.ts`, `src/features/browse/components/`, `src/features/browse/line/EvolutionCarousel.tsx`

- [X] T124 [US4] Thicker stacked edges (`tokens.layout.carouselPeek`) and darker shading of cards behind: add the palette colour `shade` and use it for the depth scrim, in `src/theme/tokens.ts`, `src/theme/palette.ts`, `src/features/browse/line/EvolutionCarousel.tsx` (FR-032)
- [X] T125 [US4] One tap closes the stack whatever card is in front: classify short, still touches from raw `onTouchStart`/`onTouchEnd` on the stack screen root (front card → ignore; zone above/below → previous/next; elsewhere → close), replacing the backdrop and tap-zone Pressables that the ScrollView could swallow after a swipe; tests drive raw touches, in `src/features/browse/line/` (FR-033)

- [X] T126 [US4] Visible reshuffle on close from any card: place stack cards from a separate stack-position shared value (follows the scroll offset; animated back to the base on close, independent of the native scroll view, which may still be settling after a swipe), replacing the scroll-driven reshuffle, in `src/features/browse/line/EvolutionCarousel.tsx`, `src/features/browse/line/EvolutionLineScreen.tsx` (FR-033, US4-7)
- [X] T127 [US4] Shade the grid's stacked-cards hint edges darker per step (palette `shade`, `tokens.motion.stackDimStep`), in `src/features/browse/components/PokemonCard.tsx` (FR-031)

**Checkpoint**: All four user stories work independently and together.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Constitution quality gates and the full acceptance walkthrough.

- [X] T077 [P] Accessibility sweep: verify every element in contracts/ui-browse.md has its label, role and state; run TalkBack on the emulator/phone (quickstart.md row 14); fix gaps in `src/features/browse/components/` and `src/app/`. Code audit 2026-11-30: every row of contracts/ui-browse.md (incl. US4 and the filter sheet) matches the code; no gaps. Device half passed (owner, 2026-11-30)
- [X] T078 [P] Reduced-motion audit with the OS setting on (quickstart.md row 13): no shimmer, no press scale, no image fade, in `src/shared/components/` and `src/features/browse/components/CardArtwork.tsx`; for US4 (quickstart.md rows 15–18) the base-forms transition and the evolution stack fall back to fades. Code audit 2026-11-30: one gap fixed (the stack's edges slid out on open under reduced motion; they now start in place, `EvolutionCarousel` `reducedMotion`). Device half passed (owner, 2026-11-30)
- [X] T079 Performance pass (quality gate 5): run the Perf Monitor in Expo Go (plus production-mode bundling, `npx expo start --no-dev --minify`, to re-measure SC-002 first-launch time); fling the full list with and without filters; investigate the blank area seen during very fast flings in dev mode; fix any dropped frames (check `PokemonCard` memoization, image sizes, inline props) in `src/features/browse/components/`. Also toggle Base forms only at several scroll positions and open/close evolution stacks from the first and the last card (US4 key transitions, SC-008). The local dev build (`npx expo run:android`) for a true 120 Hz check was dropped by the owner on 2026-11-29 (accepted limitation, plan.md "Risk: base-forms transition frame time")
- [X] T080 Add `README.md` at the repo root: what FandomDex is, prerequisites, run/test commands, and links to `specs/001-pokemon-browse/` and the constitution
- [X] T081 Run quality gates 1–3: `npm run typecheck`, `npx expo lint`, `npx jest`, all with zero errors
- [X] T093 Fix the empty-state flash reported on device (most visible on Android): after "Clear search and filters" (or clearing the search), "No Pokémon match “”" shows for a few milliseconds before the grid returns. Cause: the message reads the live query while the items come from the deferred query. Derive the message (and whether to show the empty state) from the same deferred query that produced the items; add a test that clearing never renders an empty message for blank text. Files: `src/features/browse/BrowseScreen.tsx`, `src/features/browse/hooks/useVisiblePokemon.ts` (FR-019)
- [X] T092 Glass visual QA: iPhone on iOS 26+ (native Liquid Glass), Android emulator + phone (frosted fallback), and iOS Reduce Transparency (opaque); check legibility of the header over scrolling cards in both themes (FR-026, FR-027)
- [X] T082 Run the full quickstart.md manual walkthrough (rows 1–18) on the emulator and the phone in light and dark mode (quality gate 4), and mark any failures as defects to fix before closing the feature. Commit "chore(001): polish and validation"

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. T001 → T002 → T003/T004/T005 → T006/T007 → T008.
- **Foundational (Phase 2)**: depends on Setup. Blocks all user stories.
  - Theme: T015 before T013; T012 before T013; T010 and T013 before T014; T016 after T013.
  - Data: T022 and T024 before T030; T025, T026 and T028 before T029/T030; T030 before T035; T031 and T032 before T033; T033 before T034/T035.
  - Shell: T040 after T033 and T016; T041 (form-sheet spike) after T040 and T009.
- **US1 (Phase 3)**: depends on Foundational.
- **US2 (Phase 4)**: depends on Foundational + US1 (it adds a search field above the US1 grid and extends `useVisiblePokemon`).
- **US3 (Phase 5)**: depends on Foundational + US1. It builds on US2's `BrowseQueryContext` and `applyBrowseQuery`, so run it after US2.
- **US4 (Phase 6)**: depends on Foundational + US1, and on US2/US3 for `BrowseQueryContext`, `applyBrowseQuery` and the controls row, so run it after US3. Within US4: T103 → T104 → T105; T106 before T107/T108/T110; T109 before T110/T111; T112 before T113–T115.
- **Polish (Phase 7)**: after all desired stories; the owner deferred it until after US4.

### User Story Dependencies

- **US1 (P1)**: independent after Foundational. This is the MVP.
- **US2 (P2)**: needs the US1 grid; introduces `BrowseQueryContext` and `applyBrowseQuery`.
- **US3 (P3)**: needs US1; extends US2's context and query function (same files, so sequential).
- **US4 (P4)**: needs US1–US3; extends the same context, query function, grid and card (sequential with US3).

### Within Each User Story

- Test tasks first; confirm they fail.
- Pure logic → state → components → screen integration → on-device validation and commit.

### Parallel Opportunities

- Phase 2: T009/T010/T011/T012/T015 together; then T017–T028 (all distinct files) together; T031/T032 together; T036–T039 together.
- US1: T042/T043/T044 together; T045/T046/T047/T049/T050 together.
- US2: T055/T056/T057 together; T058/T059/T062 together.
- US3: T065–T068 together; T071/T073/T074 together after T069/T070.
- US4: T097–T102 together; T103/T106/T107/T109 together.

---

## Parallel Example: User Story 1

```text
# Tests together:
Task: "T042 columnsForWidth tests in src/features/browse/logic/__tests__/columns.test.ts"
Task: "T043 PokemonCard tests in src/features/browse/components/__tests__/PokemonCard.test.tsx"
Task: "T044 BrowseScreen state tests in src/features/browse/__tests__/BrowseScreen.test.tsx"

# Leaf components together:
Task: "T045 columnsForWidth in src/features/browse/logic/columns.ts"
Task: "T046 TypeChip in src/features/browse/components/TypeChip.tsx"
Task: "T047 CardArtwork in src/features/browse/components/CardArtwork.tsx"
Task: "T049 GridSkeleton in src/features/browse/components/GridSkeleton.tsx"
Task: "T050 EndOfList in src/features/browse/components/EndOfList.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup (T001–T008)
2. Phase 2: Foundational (T009–T041)
3. Phase 3: US1 (T042–T054)
4. **STOP and VALIDATE** on the emulator and phone, then demo the MVP

### Incremental Delivery

1. Setup + Foundational → data layer and theme proven by tests
2. + US1 → browsable Pokédex (MVP)
3. + US2 → search
4. + US3 → filters
5. + US4 → base forms and evolution stack (after the MVP)
6. Polish → quality gates and the full walkthrough

---

## Notes

- [P] = different files, no dependency on an incomplete task.
- Commit after each story checkpoint (T054, T064, T076, T116) and at the end of Setup and Polish.
- If implementation reveals that a spec rule is wrong, stop, update spec.md (and plan.md if needed), then continue (constitution: specs are the source of truth).
