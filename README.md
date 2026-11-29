# FandomDex

A fast, good-looking Pokédex for Android and iOS, built with Expo and React Native.

Browse all 1,025 Pokémon in a type-tinted grid, search by name or number, filter by type and
generation, and switch to **Base forms only** to collapse each evolution line into a stacked card
that opens into a swipeable evolution stack. Everything keeps working offline once the Pokédex has
loaded.

> Non-commercial portfolio project. Pokémon names, data and artwork come from
> [PokéAPI](https://pokeapi.co/); the app is not published to app stores.

## Features

- **Browse**: all 1,025 Pokémon in National Pokédex order, official artwork, 120fps scrolling.
- **Search**: by name (punctuation-insensitive, e.g. `mr mime`, `farfetchd`) or number (`25`, `#025`).
- **Filter**: up to two types (AND) and one generation, from a native bottom sheet.
- **Base forms only**: the grid collapses to the first stage of each evolution line, with an
  animation that slides evolved cards under their base. Tap a stacked card to open its evolution
  line as a vertical stack.
- **Offline**: the Pokédex index and every artwork already seen are kept on the device.
- **Accessible**: screen-reader labels throughout, 4.5:1 contrast in light and dark themes, reduced
  motion and Reduce Transparency respected, Liquid Glass controls on iOS 26+.

## Prerequisites

- [Node.js](https://nodejs.org/) 22.13+ or 24.3+ (required by Expo SDK 58)
- [Expo Go](https://expo.dev/go) on an Android or iOS device, or an Android emulator
- Optional: Android Studio, for a local development build (`npx expo run:android`)

## Getting started

```bash
npm install
npx expo start        # scan the QR code with Expo Go, or press `a` for the Android emulator
```

## Checks

```bash
npm run typecheck     # TypeScript, strict mode
npx expo lint         # ESLint
npx jest              # unit and component tests (no real network)
npx expo-doctor       # dependency and config diagnostics
```

All three of typecheck, lint and tests must pass before a feature is complete (constitution quality
gates 1–3).

## Evolution data

The evolution lines behind **Base forms only** are bundled with the app in
`src/data/dex/evolutions.generated.ts`, so the app never fetches them at runtime. To regenerate the
file from PokéAPI (about 540 requests, 4 at a time):

```bash
npm run generate:evolutions
```

## Project structure

```text
src/
├── app/              Expo Router routes (/, /filters, /line/[base])
├── data/             The only module that talks to PokéAPI or storage (cached, persisted)
├── features/browse/  Browse screen, grid, search, filters, base forms, evolution stack
├── shared/           Shared UI (glass surface, press feedback, loading/empty/error states)
└── theme/            Design tokens, light/dark palettes, type colours, contrast helpers
scripts/              Development-time generators (evolution data)
specs/                Spec-driven development artifacts
```

## How it was built

FandomDex follows spec-driven development with [GitHub Spec Kit](https://github.com/github/spec-kit):
every feature goes from a specification to a plan, a task list and an implementation, and the specs
stay the source of truth.

- Project principles: [`.specify/memory/constitution.md`](.specify/memory/constitution.md)
- Feature 001, Browse Pokémon: [`specs/001-pokemon-browse/`](specs/001-pokemon-browse/)
  ([spec](specs/001-pokemon-browse/spec.md), [plan](specs/001-pokemon-browse/plan.md),
  [tasks](specs/001-pokemon-browse/tasks.md), [manual test guide](specs/001-pokemon-browse/quickstart.md))
