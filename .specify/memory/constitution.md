# FandomDex Constitution

FandomDex is a cross-platform (Android + iOS) Pokédex built with Expo and TypeScript, using
data from PokéAPI. It is a portfolio project whose primary goal is polished, high-quality UI.

## Core Principles

### I. UI Quality First (120fps)

- All screens MUST use shared design tokens (color, spacing, typography, radius, elevation,
  motion durations/easings) from a single theme module. Hard-coded visual values in components
  are not allowed.
- Pokémon type colors MUST be defined once as tokens and reused everywhere a type is shown.
- Scrolling and animations MUST render at 120fps (≈8.3ms frame budget) on 120Hz displays, and
  at the device's native refresh rate on all other displays. Dropped frames during list scrolling
  or screen transitions are treated as defects.
- Animations MUST run off the JavaScript thread (UI-thread driven) so that data loading or
  rendering work cannot stall motion.
- Motion MUST be meaningful: it communicates navigation, hierarchy, or state change. Purely
  decorative motion that delays the user is not allowed.
- Light and dark themes MUST be supported from the first screen built. Every new component MUST
  render correctly in both themes before it is considered done.
- **Visual language: Liquid Glass.** The floating controls and navigation layer (headers, search
  bar, filter controls and chips, sheets, and buttons that float over content) MUST be drawn with
  the one shared glass surface component: native Liquid Glass where the OS supports it (iOS 26+),
  and a frosted translucent fallback without blur everywhere else (Android, older iOS).
  Content, such as Pokémon cards, MUST stay opaque, and glass MUST NOT be stacked on glass.

**Rationale**: The project exists to showcase UI craft. Modern devices ship 120Hz displays, so
60fps is the floor, not the goal. Tokens keep the design consistent as features grow. Limiting
glass to the controls layer follows platform design guidance, keeps content legible, and keeps
the 120fps budget: one shared component means one place to get the look, fallback and
accessibility right.

### II. Accessibility by Default

- Every interactive element MUST have an accessibility label (and role/hint where meaningful).
- Text and essential iconography MUST meet a contrast ratio of at least 4.5:1 against its
  background, in both light and dark themes, including text placed on type-colored surfaces.
- When the OS reduced-motion setting is enabled, non-essential animations MUST be disabled or
  replaced with simple fades.
- Touch targets MUST be at least 44×44 pt.
- Text and icons drawn on glass MUST meet 4.5:1 contrast against the frosted fallback surface
  composited over both the lightest and the darkest possible backdrop.
- When the OS Reduce Transparency setting is on, glass surfaces MUST render opaque.

**Rationale**: A beautiful UI that some users cannot use is not high quality. Type-colored
backgrounds make contrast a real risk, so it is a principle and not an afterthought. Glass is
see-through, so its contrast is checked against the worst backdrop it can float over, and users
who ask the OS for less transparency get solid surfaces.

### III. Strict Type Safety

- TypeScript `strict` mode MUST be enabled and MUST NOT be weakened.
- `any` is forbidden, including implicit `any`. Use `unknown` plus narrowing for untrusted data.
- All PokéAPI responses MUST be described by explicit typed models, and raw responses MUST be
  mapped to app-level domain types at the data-layer boundary.
- `@ts-ignore` / `@ts-expect-error` require an inline comment explaining why, and SHOULD be
  avoided entirely.

**Rationale**: PokéAPI responses are large and deeply nested. Typed models catch shape mistakes
at compile time and keep UI code independent of the API's raw format.

### IV. Single Cached Data Layer

- All network access MUST go through one data layer module. UI components and screens MUST NOT
  call `fetch` (or any HTTP client) directly.
- The data layer MUST cache responses so that revisiting data does not refetch unnecessarily,
  and MUST expose explicit loading, error, and empty states to the UI.
- Image assets (sprites, artwork) MUST be loaded through a caching image component.
- The data layer MUST respect PokéAPI's fair-use policy: cache aggressively and avoid redundant
  or bursty requests.

**Rationale**: One boundary for data makes caching, error handling, testing, and offline
behavior consistent, and keeps screens focused purely on presentation.

### V. Tested Features

- Every feature MUST ship with unit tests for its non-trivial logic (e.g. filtering, searching,
  sorting, response mapping, formatting).
- Every feature MUST ship with component tests for its key screens, covering at minimum the
  loaded, loading, empty, and error states.
- Tests MUST NOT hit the real network; the data layer MUST be mockable.
- A feature is not complete until its tests pass.

**Rationale**: Specs define acceptance scenarios; tests are how we prove each scenario holds
and keep it holding as later features change shared code.

### VI. Simplicity & Justified Dependencies

- No new runtime dependency may be added without a written justification in the feature's
  `plan.md` (what it solves, why built-in or existing options are insufficient, its cost).
- Prefer platform and framework built-ins over third-party libraries.
- Build only what the current spec requires (YAGNI). Speculative abstractions are not allowed.

**Rationale**: Every dependency adds bundle size, upgrade burden, and risk. Forcing a written
justification keeps the stack small and deliberate.

## Platform & Technology Constraints

- **Platforms**: Android and iOS are the supported targets. Development happens on Windows;
  iOS is verified through Expo Go or cloud builds.
- **Stack baseline**: Expo (managed workflow) with TypeScript. Additional libraries are chosen
  per feature in `plan.md` under Principle VI.
- **Data source**: PokéAPI (public, no API key). No backend of our own is in scope.
- **High refresh rate**: App configuration MUST opt into high refresh rates where a platform
  requires it (e.g. iOS ProMotion's `CADisableMinimumFrameDurationOnPhone`), so that
  Principle I is achievable in release builds.
- **Glass**: `expo-glass-effect` (part of the Expo template) is the only glass implementation.
  Blur libraries are not used.
- **Assets & IP**: Pokémon names, data, and artwork come from PokéAPI and are used for a
  non-commercial portfolio project only. The app MUST NOT be published to app stores in this
  form.

## Development Workflow & Quality Gates

- **Spec-driven flow**: every feature follows `/speckit-specify` → (`/speckit-clarify`) →
  `/speckit-plan` → `/speckit-tasks` → (`/speckit-analyze`) → `/speckit-implement`.
  Specs are the source of truth: when behavior is wrong, fix the spec first, then the code.
- **Human review**: the project owner reviews and approves each generated spec, plan, and task
  list before the next phase begins.
- **Constitution check**: every `plan.md` MUST pass a Constitution Check against Principles I–VI
  before implementation; any violation MUST be recorded and justified in the plan's complexity
  tracking.
- **Quality gates** (all MUST pass before a feature is marked complete):
  1. Type check passes with zero errors.
  2. Lint passes with zero errors.
  3. All unit and component tests pass.
  4. Every acceptance scenario in `spec.md` is verified manually on an Android emulator and on
     a physical device via Expo Go, in both light and dark themes.
  5. List scrolling and key transitions are checked with a performance monitor and show no
     visible dropped frames.
- **Commits**: small commits that map to task groups in `tasks.md`.

## Governance

- This constitution supersedes all other project practices and guidance. Where a spec, plan,
  or task conflicts with it, the constitution wins until it is formally amended.
- **Amendments**: proposed via `/speckit-constitution`, reviewed and approved by the project
  owner, and recorded with a Sync Impact Report. Amendments that affect in-progress features
  MUST note the migration impact on their specs and plans.
- **Versioning** (semantic):
  - MAJOR: a principle is removed or redefined in a backward-incompatible way.
  - MINOR: a principle or section is added or materially expanded.
  - PATCH: clarifications and wording fixes with no change in meaning.
- **Compliance**: every plan's Constitution Check and every feature's quality gates are where
  compliance is verified. Complexity or deviations MUST be justified in writing.

**Version**: 1.1.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-29
