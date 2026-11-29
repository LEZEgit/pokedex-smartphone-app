# Research: Browse Pokémon (001)

**Date**: 2026-11-28 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

Each entry: **Decision**, **Rationale**, **Alternatives considered**. Versions were checked on npm on
2026-11-28. Exact versions are pinned by `npx expo install` so they match the Expo SDK.

## R1. App framework and SDK

- **Decision**: Expo SDK 58 (React Native 0.88, React 19.3), managed workflow, TypeScript strict.
  Start from the default `create-expo-app` template and strip the example screens.
- **Rationale**: Fixed by the constitution. SDK 58 is the current `latest` and is supported by the
  store version of Expo Go, so it runs on Anish's phone with no native build.
- **Alternatives**: SDK 57 (older, no benefit); bare React Native (loses Expo Go, more setup).

## R2. Data strategy: how to get all 1,025 Pokémon for grid, search and filters

- **Decision**: Build a compact **Dex index** on first launch from PokéAPI REST:
  1. `GET /api/v2/pokemon-species?limit=1025` → number + slug for #1–#1025 (verified: 76 KB, count = 1025).
  2. `GET /api/v2/type/{name}` for the 18 canonical types, in parallel (verified: ~21 KB each). Each
     lists `{ slot, pokemon: { name, url } }`. Entries whose URL id is > 1025 are alternate forms and
     are dropped. `slot` gives type order (1 = primary).
  3. Merge into ~1,025 `DexEntry` records (number, slug, display name, types, generation, search key).
  The whole index is persisted on the device. Artwork is loaded lazily per card.
- **Rationale**: Search and filters must cover the whole Pokédex (FR-009, FR-013), so a full index is
  needed regardless. 19 parallel requests (~450 KB) once, then a ~60 KB stored index, makes every later
  launch instant and fully searchable offline. Approved by the owner, and the spec was amended (see
  Clarifications → Plan-phase amendment).
- **Alternatives**:
  - *Page-by-page network loading + separate index*: downloads the same data twice and adds code;
    violates Principle VI. Rejected.
  - *1,025 × `/pokemon/{id}` calls*: far too many requests; violates PokéAPI fair use. Rejected.
  - *PokéAPI GraphQL (one query)*: beta endpoint with a strict hourly rate limit, and an extra schema
    to type. Rejected for reliability; can be revisited.
  - *Index bundled into the app at build time*: data only updates on rebuild, and the spec's
    initial-load states become dead code. Rejected.
- **Excluded types**: the API also returns `stellar`, `unknown` and `shadow` (verified). Only the 18
  canonical types are requested.

## R3. Display names

- **Decision**: Derive display names from species slugs: split on `-`, capitalize each part, join
  with spaces. Then apply an **override map** for the names that rule gets wrong:
  `nidoran-f→Nidoran♀`, `nidoran-m→Nidoran♂`, `mr-mime→Mr. Mime`, `mime-jr→Mime Jr.`,
  `mr-rime→Mr. Rime`, `ho-oh→Ho-Oh`, `porygon-z→Porygon-Z`, `type-null→Type: Null`,
  `jangmo-o→Jangmo-o`, `hakamo-o→Hakamo-o`, `kommo-o→Kommo-o`, `wo-chien→Wo-Chien`,
  `chien-pao→Chien-Pao`, `ting-lu→Ting-Lu`, `chi-yu→Chi-Yu`, `farfetchd→Farfetch'd`,
  `sirfetchd→Sirfetch'd`, `flabebe→Flabébé`. The default rule already handles `tapu-koko → Tapu Koko`,
  `iron-treads → Iron Treads`, etc. (39 hyphenated species verified).
- **Rationale**: Fetching `/pokemon-species/{id}` for official English names would cost 1,025 requests.
  The override list is small, static and unit-testable.
- **Alternatives**: per-species name requests (rejected: volume); GraphQL names (rejected in R2).

## R4. Search matching

- **Decision**: Precompute `searchKey` per entry: Unicode NFD → strip diacritics → lowercase → remove
  every character that is not `a–z` or `0–9` (this drops spaces, punctuation, `♀`/`♂`). Normalize the
  query the same way. A query that is all digits after removing a leading `#` matches `number`
  exactly (leading zeros ignored). Otherwise it is a substring match on `searchKey`. Results keep dex order.
  Run filtering on React 19's `useDeferredValue(query)` instead of a timer debounce.
- **Rationale**: Meets FR-007/FR-008 and spec examples (`mr mime`, `farfetchd`, `nidoran`, `#25`).
  Filtering 1,025 in-memory records takes well under 1 ms, and `useDeferredValue` keeps typing
  responsive while always rendering the latest input (FR-010, edge case "rapid typing", SC-003).
- **Alternatives**: fuzzy search library (new dependency; not required by spec); 300 ms debounce
  (adds lag and the risk of stale results).

## R5. Generations

- **Decision**: Static table of dex ranges: I 1–151 (Kanto), II 152–251 (Johto), III 252–386 (Hoenn),
  IV 387–493 (Sinnoh), V 494–649 (Unova), VI 650–721 (Kalos), VII 722–809 (Alola),
  VIII 810–905 (Galar), IX 906–1025 (Paldea).
- **Rationale**: Ranges are fixed historical facts and the spec is bounded at 1,025. Saves 9 requests.
- **Alternatives**: `/generation/{id}` requests (unnecessary network traffic for constant data).

## R6. Server state, caching and persistence

- **Decision**: **TanStack Query v5** for the index query, with
  `@tanstack/react-query-persist-client` + `@tanstack/query-async-storage-persister`, storing to
  **`expo-sqlite/kv-store`** (an AsyncStorage-compatible key-value store that ships with Expo and runs
  in Expo Go). Index query: `staleTime: Infinity`, persisted `maxAge` ≈ 1 year, and a `buster` string
  tied to an `INDEX_SCHEMA_VERSION` constant so a data-shape change discards old caches.
  A partially built index (any type request failed) is treated as an error and never persisted.
- **Rationale**: Principle IV requires one cached data layer with explicit loading/error states.
  TanStack Query provides status, retry, request de-duplication and persistence, and feature 002
  (detail screen, many per-Pokémon requests) will reuse it heavily.
- **Alternatives**:
  - *Hand-written fetch + AsyncStorage cache*: fewer packages, but we would rebuild retry, status and
    de-duplication logic and then rebuild it again for 002. Rejected.
  - *react-native-mmkv*: faster, but needs a custom dev build (not in Expo Go). Revisit later.
  - *@react-native-async-storage/async-storage*: works, but `expo-sqlite/kv-store` is first-party Expo.

## R7. Images

- **Decision**: **`expo-image`** with `cachePolicy="memory-disk"` (persists across restarts, FR-020;
  the memory tier added 2026-11-30 so artwork already decoded renders at once instead of reloading
  and fading in when the base-forms transition remounts it, T117),
  `recyclingKey={number}` (correct with list recycling), `transition` 150 ms fade (0 with reduced
  motion), and a sized placeholder. Artwork URL:
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png`
  (verified 200 OK, ~118 KB, 475×475, about 3× a 150 pt card). On error, show a neutral placeholder;
  retry by bumping a per-card retry key on tap or when the card is recycled back into view.
- **Watchdog (added after device validation, 2026-11-29)**: React Native's shared OkHttp client,
  which expo-image uses on Android, has **no connect/read timeouts**. A download stalled by a
  dropped connection therefore never fails, leaving the card blank, and a few stalled downloads
  can starve the image loader's small thread pool. Each card arms a 15 s watchdog
  (`ARTWORK_LOAD_TIMEOUT_MS`) per attempt; if neither `onLoad` nor `onError` fires, the card is
  marked failed and the `<Image>` unmounts, which makes Glide cancel the OkHttp call (closing the
  socket and freeing the thread). Setting native OkHttp timeouts would need a custom dev build;
  it is not possible in Expo Go, so it is deferred.
- **Rationale**: Included in the default Expo template; built-in disk cache and downscaling keep
  scrolling smooth. Meets FR-016/FR-018 and spec scenarios 6–7.
- **Alternatives**: React Native `<Image>` (weaker caching, no recycling key).

## R7c. Android: artwork stuck after reconnect (diagnosed on the emulator, 2026-11-29)

- **Symptom**: on Android only, after the connection dropped mid-scroll and returned, some cards
  stayed on "Tap to retry" even though reconnect auto-retry (R7b) worked on iOS.
- **Method**: reproduced on the Android emulator via `adb` (airplane-mode toggling, scripted
  scrolling, screenshots), with Glide verbose logging (`setprop log.tag.Engine VERBOSE`, etc.) and
  temporary dev-only JS diagnostics; verified with deliberately uncached artwork.
- **Root cause**: Android re-requests images that are already on screen (e.g. when a recycled cell
  is re-laid out). If that re-request fails while offline, expo-image fires `onError` *after*
  `onLoad` for the same attempt. The card state then had `loaded = true` **and** `failed = true`,
  and the reconnect rule (restart only if not loaded) skipped it forever. iOS does not re-request
  displayed images, which is why it worked there.
- **Decision**: artwork state is a single `status: 'loading' | 'loaded' | 'failed'` field, so the two
  can never coexist; a regression test covers load → error → reconnect.
- **Rejected after evidence**: rotating artwork hosts (GitHub ↔ jsDelivr mirror) per reconnect, to
  force fresh connections. It was built and tested, but the logs showed Glide downloading fine after
  reconnect; stale connections were not the cause. Removed per Principle VI (no unproven complexity).
- **Environment finding**: the emulator's Expo Go (58.0.5) was older than SDK 58's recommended Android
  client (58.0.6) and lacked the `ExpoSQLite` native module, crashing the app at start. Expo Go must
  match the SDK's recommended client version (see quickstart.md).

## R7b. Connectivity signal (added 2026-11-29)

- **Decision**: `@react-native-community/netinfo` feeds a tiny data-layer module
  (`src/data/network/connectivity.ts`) that (a) increments a *reconnect epoch* whenever the device
  goes from offline to online, which failed cards subscribe to and auto-retry on (FR-018), and
  (b) drives TanStack Query's `onlineManager`, so queries pause while offline and the index retries
  on reconnect.
- **Rationale**: FR-018 requires retry *when the connection returns*; only an OS connectivity
  signal can detect that. NetInfo is the standard module, ships in Expo Go, and is the documented
  TanStack Query integration for React Native.
- **Alternatives**: periodic retry with backoff (no dependency, but retries blindly and recovers
  slower); polling a URL (wasteful, violates fair use).

## R14. Liquid Glass controls layer (added 2026-11-29, constitution v1.1.0)

- **Decision**: one shared `GlassSurface` component (`src/shared/components/GlassSurface.tsx`) picks a
  mode at render time:
  1. **opaque** when Reduce Transparency is on (`AccessibilityInfo`, iOS): `palette.surface` + border;
  2. **native** when `isLiquidGlassAvailable()` (iOS 26+): `expo-glass-effect` `GlassView`
     (`glassEffectStyle="regular"`, `isInteractive` for pressable controls, `colorScheme` from theme);
  3. **frosted** otherwise: `palette.glassFill` at `palette.glassAlpha` + hairline `glassBorder`
     highlight, no blur.
  The header uses `headerTransparent` with `GlassSurface` as `headerBackground`; the grid pads its
  content by `useHeaderHeight()` so cards scroll underneath the glass.
- **Contrast (Principle II)**: a `composite()` helper alpha-blends the frosted fill over pure white and
  pure black (the extreme backdrops); a unit test asserts every text/icon role on glass meets 4.5:1
  over both. Native Liquid Glass manages legibility itself; we use the same semantic text colors.
- **Rationale**: `expo-glass-effect` ships with the template (no new dependency); a single component
  keeps the look, fallback and accessibility in one place (Principle I).
- **Alternatives**: `expo-blur` for real Android blur (rejected by the owner: dependency + GPU cost at
  120fps); glass cards (rejected: contrast cannot be guaranteed, and 1,025 glass views risk frames).
- **Limitation**: real Liquid Glass is only visible on an iPhone running iOS 26+; Android and the
  emulator show the frosted fallback by design.
- **iOS sheet constraint (found on iOS 27.2.1, 2026-11-29)**: react-native-screens resizes a form
  sheet's ScrollView natively (`RNSScreen.mm` `applyFrameCorrectionForDescendantScrollView`). It
  supports exactly two shapes as *direct* children of the sheet screen: [ScrollView] or
  [header (`collapsable={false}`), ScrollView]; anything else falls back to stretching the
  ScrollView over the whole sheet, which overlapped the filter header. So the filter route renders
  [header, ScrollView] with no wrapper, and the sheet's glass background is set through the
  screen's `contentStyle` using the shared `glassBackground()` (same tokens as `GlassSurface`).

## R8. Grid performance at 120fps

- **Decision**: **`@shopify/flash-list` v2** with fixed-height cards, `numColumns` computed from window
  width (`clamp(floor(width / tokens.layout.minCardWidth), 2, 6)`, `minCardWidth = 180`, → 2 on phones (360–430 pt), 4 on iPads in portrait (744–834 pt), 5–6 on larger screens; cards stay ≥ 150 pt, FR-004), and memoized card
  components without inline object/closure props. All animations (press scale, skeleton shimmer, image
  fade) run on the UI thread via **Reanimated 4** (in the template). The iOS 120Hz opt-in
  `CADisableMinimumFrameDurationOnPhone: true` goes in `app.json` → `ios.infoPlist`.
- **Rationale**: Principle I sets a 120fps target. FlashList recycles views, so it stays smooth across
  1,025 image cards where `FlatList` drops frames. Reanimated keeps motion off the JS thread.
- **Alternatives**: `FlatList` (built in, but drops frames with large image grids: the main reason for
  this dependency); `@legendapp/list` (promising, smaller community; revisit if FlashList falls short).
- **Known limitation**: Expo Go is a prebuilt app, so our iOS 120Hz flag does not apply inside it.
  Real 120fps verification uses a development build (`npx expo run:android` locally; iOS via EAS
  later). See [quickstart.md](./quickstart.md).

## R9. Filter bottom sheet

- **Decision**: Use an **Expo Router route presented as a native form sheet**
  (`presentation: 'formSheet'`, `sheetAllowedDetents`, grabber visible). Browse query state lives in a
  React context provided by the root layout, so the sheet and the grid share it and the grid updates
  live behind the sheet (FR-014a).
- **Rationale**: No new dependency (react-native-screens is already part of Expo Router), and a truly
  native sheet feel on both platforms, with swipe-down and tap-outside dismissal.
- **Alternatives**: `@gorhom/bottom-sheet` v5 (mature and consistent, but an extra dependency).
  **Fallback**: if the Android form sheet fails acceptance scenario US3-7 during the T041 spike (end of
  Phase 2), switch to `@gorhom/bottom-sheet` and record the justification in this plan.

## R10. Browse query state and session persistence

- **Decision**: `BrowseQueryProvider` (React context + `useReducer`) at the root layout holds
  `{ text, types[≤2], generation | null }`. A pure function `applyBrowseQuery(index, query)` produces
  the visible list. The browse screen stays mounted in the stack, so scroll position survives
  navigation (FR-021). State is not persisted across restarts (spec Assumptions).
- **Rationale**: Tiny state, two consumers; no state library needed (Principle VI).
- **Alternatives**: Zustand (extra dependency for no gain); URL search params (awkward for live sheet
  updates).

## R11. Theming, contrast and reduced motion

- **Decision**: `src/theme/` holds design tokens (color, spacing, type scale, radius, motion) for light
  and dark palettes, selected with `useColorScheme()` (follows the system, live, FR-023). The 18 type
  base colors are tokens, and card tint and chip colors are derived per theme. A small
  `contrastRatio()` (WCAG 2.x relative luminance) utility drives a **unit test asserting ≥ 4.5:1 for
  every type × theme × text role**, so SC-005 contrast is enforced automatically. Reduced motion uses
  Reanimated's `useReducedMotion()` / `ReduceMotion.System` (FR-025).
- **Rationale**: Principles I–II; contrast on colored cards is the highest accessibility risk, so it
  is tested rather than eyeballed.
- **Alternatives**: NativeWind/Tamagui (extra dependency and a learning curve; plain `StyleSheet` +
  tokens is enough).

## R12. Testing

- **Decision**: `jest-expo` preset + `@testing-library/react-native`. The data layer exposes a
  `PokeApiClient` interface; tests inject a fake client backed by fixture JSON, so no real network is
  used (Principle V). Unit tests: normalization, search, filters, display names, index merge, column
  count, contrast. Component tests: browse screen loading / loaded / empty / error, filter sheet.
- **Rationale**: Standard Expo testing stack; dependency injection keeps tests fast and deterministic.
- **Alternatives**: MSW for network mocking (another dependency; injection is simpler); Maestro E2E
  (useful later, out of scope now).

## R13. API response validation

- **Decision**: Raw PokéAPI responses are typed as `unknown` at the fetch boundary and narrowed by small
  hand-written type guards in `src/data/pokeapi/guards.ts` before mapping to domain types.
- **Rationale**: Principle III (no `any`, narrow untrusted data) without adding a schema library.
- **Alternatives**: Zod/Valibot (nicer API, but a new dependency for three small response shapes).

## R15. Evolution data for "Base forms only" (added 2026-11-30, User Story 4)

- **Decision**: A one-off Node script, `scripts/generate-evolutions.mjs`, reads PokéAPI's
  `/evolution-chain?limit=1000` list, then each chain (concurrency ≤ 4, for fair use), walks
  `chain.evolves_to` stage by stage, takes species ids from the URLs, drops ids > 1025, orders each
  line by stage then dex number, checks that every id 1–1025 appears exactly once, and writes
  `src/data/dex/evolutions.generated.ts`. The output is committed, and the app never calls the
  evolution endpoints at runtime (FR-034). `src/data/dex/evolutions.ts` builds lookup maps from it.
- **Rationale**: About 540 chain requests would break the first-launch target (SC-002) if done at
  runtime, and evolution data for a fixed dex never changes. A bundled table of about 1,025 numbers
  is a few KB, works offline from the first launch, and keeps the persisted index schema unchanged.
  Principle IV is respected: the app's only network module is still `src/data/pokeapi/client.ts`.
  The script is development tooling outside `src/` (ESLint override for `scripts/`).
- **Alternatives**: runtime fetch of all chains (slow first launch, ~540 requests); PokéAPI GraphQL
  (one request, but a second API surface and a beta service); per-species `evolves_from_species`
  (1,025 requests).

## R16. Base-forms grid transition (added 2026-11-30, User Story 4)

- **Decision**: Animate an **overlay of snapshots**, not the recycled list. Cells have a fixed size
  and the column count is known, so every card's on-screen rect is pure arithmetic:
  `rect(i) = (padding + (i mod cols) × cellW, topInset + padding + floor(i / cols) × cellH − scrollY)`.
  A pure planner, `planGridTransition`, takes the visible range before the change, the new item list,
  columns, cell sizes and scroll offset, and returns per visible card a role (`base`: lifts, then
  moves to its new rect; `tucked`: dims, shrinks and slides to its base's final rect, drawn beneath
  it; `fade`: its base is not on screen, so it fades in place), plus the anchor scroll offset that
  keeps the first visible base card at the same y. The screen then (1) renders
  `GridTransitionOverlay` with those cards at their from-rects, (2) hides the real grid, swaps its
  data and jumps to the anchor offset without animation, (3) runs one Reanimated `progress` shared
  value from 0 to 1 over `tokens.motion.collapseDuration`; each card interpolates its phase on the
  UI thread (lift 0–0.3, tuck 0.2–0.7, settle 0.6–1), and (4) on finish reveals the grid and
  unmounts the overlay. A JS fallback timer ends the transition shortly after its expected duration
  if the animation never reports completion (e.g. interrupted), so the switch can never stay
  disabled. The planner computes the visible range itself from the scroll offset and the fixed
  geometry (`gridGeometry`, shared with `PokemonGrid`). Expanding runs the same plan in reverse. Only visible cards are animated
  (about 8–12 on a phone, up to about 30 on a tablet). The browse screen's existing
  scroll-to-top on query change (US2-6) MUST skip changes that only flip `baseOnly`.
- **Anchor fallback**: when no base form is visible at collapse time, the anchor is the base of the
  first visible card, placed at the top of the visible area (FR-030).
- **Deferred query and concurrent changes**: `useVisiblePokemon` derives items from a deferred
  query, so the transition starts when the deferred query's `baseOnly` flips (the items the planner
  needs are then ready), not when the switch is pressed. If any other query change (search text,
  filters) arrives while a transition runs, the transition jumps to its end state immediately and
  the normal update applies.
- **Rationale**: FlashList recycles cells, so layout animations on its items are unreliable during a
  data swap. A short-lived overlay of a few dozen cards is cheap, deterministic, testable as pure
  math, and runs off the JS thread (Principle I). Dim and shrink replace blur (no blur libraries,
  constitution constraint).
- **Reduced motion**: no overlay; the grid cross-fades (≤ `tokens.motion.fadeIn`) or swaps instantly.
- **Alternatives**: Reanimated layout animations on list items (break under recycling); animating
  the whole grid (too many views); real blur via `expo-blur` (new dependency, frame-time risk on
  Android, disallowed by the constitution constraint).

## R17. Evolution stack and its open/close choreography (added 2026-11-30, User Story 4)

- **Decision**: Expo Router route `/line/[base]` presented as `transparentModal` with
  `animation: 'none'`, so back navigation (Android back, programmatic) is native while all motion is
  ours. A small `LineTransitionProvider` (context, mounted in the root layout) holds the tapped base
  number and its window rect, and tells the grid which card to hide while the stack is open. The
  rect is computed from the shared grid geometry and the list's scroll offset (the screen fills the
  window under the transparent header, so grid viewport coordinates are window coordinates); this
  replaced `measureInWindow`, which is asynchronous and unavailable in tests. The stack is a vertical Reanimated `Animated.ScrollView` with
  `snapToInterval` = (large) card height − `tokens.layout.carouselPeek` and `decelerationRate="fast"`, so
  swiping up advances to the next card like scrolling a list (owner decision 2026-11-30). A
  `useAnimatedScrollHandler` interpolates each card's translateY, scale, opacity and zIndex from the
  scroll position, so cards beneath show only their top edge. The scroll view gives momentum,
  snapping and accessibility scrolling for free. **Open**: the backdrop fades in, the base card
  flies from the stored rect to the centre slot, then the evolved cards slide out beneath it.
  **Device amendment 2026-11-30 (iPhone)**: stack cards are rendered natively at a large size
  (about half the screen height; `PokemonCard` takes a size factor so text and artwork stay sharp)
  and only scaled *down* while flying from the grid, never scaled up. Cards before the front card
  stack above it, mirroring those below, with z-order by distance from the front card. Second pass:
  cards behind show only a thin tinted edge (a cover in the card's own tint fades their content
  out by distance), so the stack reads as a deck rather than a row of footers; tap zones ≥ 44 pt
  above and below the front card replace tapping the (now thin) strips, and `disableIntervalMomentum`
  limits every swipe to one card. Third pass: edges thicker and shaded with the palette's dark
  `shade` colour rather than the background colour, so cards behind read as underneath. Taps are
  classified from raw touch events on the screen root (`onTouchStart`/`onTouchEnd` reach every
  ancestor regardless of the responder system) because React Native's ScrollView claims the first
  touch while it believes a momentum scroll is unfinished (`_isAnimating()`: a momentum begin
  without a matching end), which after a swipe on iOS swallowed the first tap. Fourth pass: the
  same lingering settle motion overrode the reshuffle's programmatic scroll, so a card such as
  Charizard flew back and turned into Charmander in the grid. Cards are now placed from a separate
  "stack position" shared value that follows the scroll offset normally and, on close, is animated
  back to the base on its own, independent of the native scroll view. There is no
  Close button: a tap area behind the cards inside the scroll content closes the stack, and screen
  readers get a custom "Close evolution line" action plus VoiceOver escape.
  **Close** (tap outside the cards, or Android back intercepted via the navigation
  prevent-remove API; check the SDK 58 import path in the Expo docs, per AGENTS.md): bring the
  base back to the front (the reshuffle) in a fixed `tokens.motion.carouselRestack`, by driving the
  scroll position from a shared value with `withTiming` and Reanimated `scrollTo` when the base is
  at most two cards away, or by cross-fading the front card to the base otherwise; then tuck the
  evolved cards under the base, fly the base back to the stored rect, fade the backdrop, then
  `router.back()` and unhide the grid card. `carouselRestack + carouselDuration ≤ 600` ms keeps the
  close within SC-008. If the Pokédex index is not ready (e.g. Android restored the app on this
  route), the screen calls `router.back()` at once and the grid shows its own loading/error state. If
  the stored rect is stale (window size changed), the stack fades out instead.
- **Rationale**: The route keeps back behaviour correct on both platforms, and feature 002 can later
  push the detail screen from the stack. Driving motion from shared values keeps it on the UI thread.
- **Alternatives**: an in-screen overlay with a manual `BackHandler` (re-implements navigation);
  Reanimated shared element transitions (experimental); a horizontal pager (does not match the
  owner's vertical stack design).
