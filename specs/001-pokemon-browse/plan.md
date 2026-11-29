# Implementation Plan: Browse Pokémon

**Branch**: `001-pokemon-browse` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-pokemon-browse/spec.md`

## Summary

A single browse screen showing all 1,025 Pokémon as a responsive grid of type-tinted cards with
official artwork, plus whole-Pokédex search and type/generation filters (filters live in a native
bottom sheet). Technical approach: on first launch, build a compact **Dex index** from 19 parallel
PokéAPI requests (species list + 18 type lists), validate it, and persist it on the device through
TanStack Query. All search and filtering is then a pure in-memory function, and artwork loads lazily
per card with disk caching. Rendering targets 120fps using FlashList v2 recycling and UI-thread
Reanimated motion. Every visual value comes from a typed token module with tested contrast.

## Technical Context

**Language/Version**: TypeScript (strict, version pinned by the Expo SDK 58 template), React 19.3,
React Native 0.88

**Primary Dependencies**: Expo SDK 58, Expo Router (navigation + form sheet), React Native
Reanimated 4, React Native Gesture Handler, expo-image (all from the default template);
**added**: `@shopify/flash-list` v2, `@tanstack/react-query` v5,
`@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister`, `expo-sqlite`
(kv-store), `@react-native-community/netinfo` (added 2026-11-29, research R7b). See Dependency
Justification.

**Storage**: Persisted TanStack Query cache in `expo-sqlite/kv-store` (Dex index, ~60 KB);
expo-image disk cache (artwork). No backend.

**Testing**: Jest (`jest-expo` preset) + React Native Testing Library; fake `PokeApiClient` with
fixture JSON (no real network).

**Target Platform**: Android and iOS phones and tablets via Expo Go (SDK 58) during development; an
Android development build for 120 Hz verification.

**Project Type**: Mobile app (single Expo project, no backend)

**Performance Goals**: 120fps scrolling and animation on 120 Hz displays (native rate elsewhere);
first real cards ≤ 2 s on first launch and ≤ 1 s on later launches; search/filter update ≤ 0.5 s
(SC-002–SC-004)

**Constraints**: Works offline after first index load; PokéAPI fair use (19 requests once, then
cache); no `any`; contrast ≥ 4.5:1 in both themes; touch targets ≥ 44 pt; honors reduced motion

**Scale/Scope**: 1,025 entries, 2 routes (browse, filter sheet), ~15 components, ~10 pure
logic modules

All Technical Context unknowns are resolved in [research.md](./research.md) (R1–R17; R15–R17 cover User Story 4).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-research | Post-design | Evidence |
| --- | --- | :---: | :---: | --- |
| I. UI Quality First (120fps) | Shared tokens; type colors defined once; 120fps; UI-thread motion; meaningful motion; light + dark from day one | ✅ | ✅ | R8 (FlashList, Reanimated, iOS 120 Hz flag), R11 (`src/theme/` tokens, `typeColors.ts`), ui-browse.md visual rules |
| II. Accessibility by Default | Labels on all interactive elements; ≥ 4.5:1 contrast; reduced motion; ≥ 44 pt targets | ✅ | ✅ | ui-browse.md label table; R11 contrast unit test over 18 types × 2 themes; FR-025 handling |
| III. Strict Type Safety | `strict` on; no `any`; typed API models mapped at the data boundary | ✅ | ✅ | R13 guards on `unknown`; data-model.md domain types; contracts/pokeapi-consumed.md |
| IV. Single Cached Data Layer | One data module; no `fetch` in UI; caching; explicit loading/error/empty; caching image component; fair use | ✅ | ✅ | contracts/data-layer.md (only UI surface); R6 TanStack Query + persistence; R7 expo-image; 19 requests once |
| V. Tested Features | Unit tests for logic; component tests for loading/loaded/empty/error; no real network | ✅ | ✅ | R12; injected `PokeApiClient` fake; test list in Project Structure |
| VI. Simplicity & Justified Dependencies | Every new runtime dependency justified; built-ins preferred; YAGNI | ✅ | ✅ | Dependency Justification table; built-ins chosen for sheet (R9), state (R10), validation (R13), search (R4) |
| I. Liquid Glass (v1.1.0) | Controls layer uses the one shared glass surface; content opaque; no glass on glass | ✅ | ✅ | R14 `GlassSurface`; FR-026; ui-browse.md visual rules |
| II. Glass accessibility (v1.1.0) | Text/icons on glass ≥ 4.5:1 over lightest + darkest backdrop; Reduce Transparency → opaque | ✅ | ✅ | R14 composite contrast test; `useReduceTransparency`; FR-027 |
| Constraints: glass implementation | `expo-glass-effect` only; no blur libraries | ✅ | ✅ | R14 (template dependency, no new package); US4 "blur" is dim + shrink (R16) |
| US4 base forms (all principles) | UI-thread motion, reduced-motion fallbacks, labels, no runtime fetch, no new package | ✅ | ✅ | R15 bundled evolution data; R16 overlay transition; R17 stack route; ui-browse.md evolution-stack table |
| Constraints: high refresh opt-in | iOS `CADisableMinimumFrameDurationOnPhone` in app config | ✅ | ✅ | R8; set in `app.json` |
| Workflow gates | Quality gates 1–5 runnable | ✅ | ✅ | quickstart.md |

**Result**: PASS. No violations, so Complexity Tracking is empty.

## Dependency Justification (Principle VI)

| Package | Solves | Why built-ins/existing are insufficient | Cost |
| --- | --- | --- | --- |
| `@shopify/flash-list` | Smooth 120fps grid of 1,025 image cards | `FlatList` mounts/unmounts instead of recycling and drops frames on large image grids | 1 package, JS-only on the new architecture, in Expo Go |
| `@tanstack/react-query` | Index fetch status, retry with backoff, de-duplication; reused heavily by feature 002 | A hand-written equivalent would duplicate a well-tested library, then grow for 002 | ~13 KB gzipped |
| `@tanstack/react-query-persist-client` + `@tanstack/query-async-storage-persister` | Persist the query cache across restarts (FR-020) | Manual persistence would duplicate cache serialization and hydration logic | Small, same maintainers |
| `@react-native-community/netinfo` | Detect the connection returning, to auto-retry failed artwork (FR-018) and resume queries | No built-in connectivity API in React Native; ships in Expo Go; documented TanStack Query integration | 1 package, in Expo Go |
| `expo-sqlite` (`kv-store`) | AsyncStorage-compatible storage for the persister | Expo has no other built-in key-value store; first-party and in Expo Go | First-party Expo module |

Rejected additions: `@gorhom/bottom-sheet` (native form sheet suffices, kept as documented fallback
in R9), Zustand (context is enough), Zod (guards are enough), NativeWind (tokens + `StyleSheet`),
MMKV (needs a dev build).

## Project Structure

### Documentation (this feature)

```text
specs/001-pokemon-browse/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R17
├── data-model.md        # Phase 1: domain types, validation, state transitions
├── quickstart.md        # Phase 1: run + validation guide
├── contracts/
│   ├── pokeapi-consumed.md   # External API fields we rely on
│   ├── data-layer.md         # Data layer → UI interface
│   └── ui-browse.md          # Routes, testIDs, a11y labels, visual rules
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
app.json                          # name FandomDex, iOS 120 Hz infoPlist flag
tsconfig.json                     # strict, "@/*" → "src/*"
jest.config.js                    # jest-expo preset
scripts/generate-evolutions.mjs   # dev-time generator for the bundled evolution data (R15)
src/
├── app/                          # Expo Router routes
│   ├── _layout.tsx               # Providers: DataLayer, PersistQueryClient, Theme, BrowseQuery; Stack
│   ├── index.tsx                 # One-line re-export of features/browse/BrowseScreen
│   ├── filters.tsx               # Filter sheet (presentation: formSheet)
│   └── line/[base].tsx           # Evolution stack (transparentModal), re-exports features/browse/line (US4)
├── data/
│   ├── pokeapi/
│   │   ├── client.ts             # PokeApiClient interface + fetch implementation (only fetch in app)
│   │   ├── guards.ts             # unknown → typed raw responses
│   │   ├── buildDexIndex.ts      # species + 18 types → DexIndex (validates, R2)
│   │   ├── displayName.ts        # slug → display name + override map (R3)
│   │   └── __fixtures__/         # trimmed species/type JSON for tests
│   ├── dex/
│   │   ├── types.ts              # TypeName, GenerationId, DexEntry, DexIndex
│   │   ├── generations.ts        # GENERATIONS table (R5)
│   │   ├── artwork.ts, format.ts # artworkUrl, formatDexNumber
│   │   ├── normalize.ts          # search-key normalization (used by index build + search)
│   │   ├── evolutions.generated.ts # EVOLUTION_LINES, generated by scripts/ (R15, US4)
│   │   ├── evolutions.ts         # baseOf, lineOf, isBase, evolutionCount
│   │   └── useDexIndex.ts        # TanStack Query hook (public)
│   ├── query/
│   │   ├── queryClient.ts        # defaults, retry policy
│   │   └── persister.ts          # kv-store persister, buster = INDEX_SCHEMA_VERSION
│   └── DataLayerProvider.tsx     # injects PokeApiClient (real or fake)
├── features/browse/
│   ├── BrowseScreen.tsx          # Browse screen (route file re-exports it)
│   ├── logic/                    # applyBrowseQuery, columns, gridTransition (pure)
│   ├── state/BrowseQueryContext.tsx, LineTransitionContext.tsx
│   ├── line/                     # EvolutionLineScreen, EvolutionCarousel (US4)
│   ├── hooks/useVisiblePokemon.ts
│   └── components/               # PokemonCard, CardArtwork, PokemonGrid, SearchBar, FilterButton,
│                                 # ActiveFilterChips, TypeChip, FilterSheet, GridSkeleton, EndOfList,
│                                 # BaseFormsToggle, GridTransitionOverlay
├── theme/
│   ├── tokens.ts                 # spacing, radius, type scale, motion
│   ├── palette.ts                # light/dark semantic colors
│   ├── typeColors.ts             # 18 base colors + per-theme tint/chip/text derivation
│   ├── contrast.ts               # WCAG contrast ratio
│   └── useAppTheme.ts            # useColorScheme → theme object
└── shared/
    ├── components/               # PressableScale, Skeleton, ErrorState, EmptyState, GlassSurface
    └── hooks/useReduceTransparency.ts

# Tests are colocated in __tests__/ next to the code they cover, but NEVER inside src/app/
# (Expo Router treats every file there as a route; screen tests target features/browse/BrowseScreen):
#   unit:      normalize, applyBrowseQuery, columns, displayName, buildDexIndex, guards,
#              generations, format, contrast, BrowseQuery reducer
#   component: browse screen (loading / ready / empty / error / retry), PokemonCard (labels,
#              artwork failure → retry), filter sheet (max 2 types, live count, generation radio)
```

**Structure Decision**: Single Expo project with feature-first folders. `src/data/` is the only
module that knows about PokéAPI or storage. `src/features/browse/` holds UI and pure browse logic.
`src/theme/` is the single source of visual values. Feature 002 will add `src/features/detail/` and
extend `src/data/` without restructuring.

## Implementation Notes and Risks

- **Scaffold**: `npx create-expo-app` into a temporary folder and move the contents into the repo root
  (the root already holds `.specify/`, `.claude/`, `specs/`), then `npm run reset-project` to drop
  the example screens. Add dependencies with `npx expo install` so versions match SDK 58.
- **Risk: Android form sheet behavior** (R9). Validate swipe-down and tap-outside dismissal on the
  emulator in the T041 spike at the end of Phase 2, before any UI depends on it; if it fails, switch to `@gorhom/bottom-sheet` and amend this plan.
- **Risk: first-launch time** (SC-002, 2 s). 19 parallel requests to a CDN-cached API are expected to
  finish in about 1 s on 4G. If this is exceeded, show cards as soon as the species list arrives,
  with type chips loading in.
- **Risk: base-forms transition frame time** (US4, SC-008). The overlay renders up to about 30 card
  snapshots on tablets. Measure with the Perf Monitor in Expo Go in T116 (the 120 Hz dev build was
  dropped by the owner, see T079); if frames drop, render snapshots without type chips and with the
  memory-cached artwork only, or animate only the first two screen rows and fade the rest.
  Accepted limitation: without a dev build, 120 Hz is not verified for any transition (US1–US4).
  The Perf Monitor check in Expo Go meets quality gate 5 as written ("no visible dropped frames");
  Principle I's 120fps target stays the design goal (UI-thread motion, tokens) but is unconfirmed
  on device until a dev build is reinstated.
- **Expo Go limitation**: 120 Hz on iOS cannot be confirmed in Expo Go (R8). Android verification
  uses `npx expo run:android`.

## Complexity Tracking

No constitution violations. Nothing to justify.
