# Quickstart & Validation: Browse Pokémon (001)

How to run the feature and prove that it meets [spec.md](./spec.md). UI details:
[contracts/ui-browse.md](./contracts/ui-browse.md).

## Prerequisites

- Node 24+ / npm 11+ (installed)
- Expo Go (SDK 58) on a physical Android or iOS phone, on the same Wi-Fi as the PC. Expo Go must be
  at least the SDK's recommended client version (Android 58.0.6, iOS 58.0.7 at the time of writing);
  older builds can lack native modules (e.g. `ExpoSQLite`) and crash at start. On the emulator,
  pressing `a` in `npx expo start` offers to update an outdated Expo Go.
- Android Studio with an emulator (Pixel, recent API level), and `ANDROID_HOME` set

## Run

```powershell
npm install
npx expo start          # scan the QR code with Expo Go; press "a" for the Android emulator
```

## Automated checks (all MUST pass, constitution quality gates 1–3)

```powershell
npx tsc --noEmit        # type check, zero errors
npx expo lint           # lint, zero errors
npx jest                # unit + component tests
```

The contrast test (`src/theme/__tests__/contrast.test.ts`) fails if any type tint or chip in either
theme drops below 4.5:1.

## Manual acceptance walkthrough

Run each scenario on **both** the emulator and the phone, in **light and dark** mode (quality gate 4).

| # | Steps | Expected | Spec |
|---|-------|----------|------|
| 1 | Fresh install (clear app data), launch online | Skeleton cards, then #0001 Bulbasaur first; 2 columns on phone | US1-1, FR-004, SC-002 |
| 2 | Inspect cards | Artwork, `#0025` style number, name, type chips in order, primary-type tint | US1-2 |
| 3 | Fling-scroll to the end | No stutter; artwork fades in; end-of-list marker after #1025 | US1-3, US1-4, SC-004 |
| 4 | Clear app data, enable airplane mode, launch | Full-screen error with Retry; disable airplane mode, tap Retry → grid loads | US1-5 |
| 5 | Online, scroll a little, enable airplane mode, scroll far | Unseen cards show placeholder with number/name/types; tap after reconnecting → artwork loads | US1-6, FR-018 |
| 6 | Kill the app, relaunch in airplane mode | Full grid appears instantly with no error; seen artwork shown | FR-020, edge case |
| 7 | Search `char`, `25`, `#025`, `pecharunt`, `mr mime`, `farfetchd`, `nidoran` | Matches as listed in US2 | US2-1…4 |
| 8 | Search `zzz` | Empty state with "Clear search and filters" | US2-5, FR-019 |
| 9 | Filters → Fire, then Flying | Only Fire+Flying Pokémon; other types disabled with hint | US3-1…3 |
| 10 | Filters → Gen I | Only #0001–#0151; chip shown; button shows count | US3-4, US3-6 |
| 11 | Type + generation + text | Intersection only; live count in sheet; swipe down / tap outside / Show results all close it | US3-5, US3-7 |
| 12 | Toggle system dark mode while on screen | Theme switches live; all text legible | FR-023 |
| 13 | Enable OS reduced motion | No shimmer/scale; images appear without fade | FR-025 |
| 14 | TalkBack (Android) / VoiceOver (iOS) sweep | Every control announced with the labels in ui-browse.md | FR-024, SC-005 |
| 15 | At the top of the grid, turn on Base forms only, then off | Bases lift, evolved cards dim/shrink and slide under them, grid settles with only bases and no lost position; off reverses it | US4-1, US4-2, US4-8, FR-030 |
| 16 | Scroll to #0025 Pikachu, toggle on | Pikachu/Raichu fade (their base Pichu #0172 is off screen); Tauros/Ditto stay with no stack hint | US4-2, edge cases |
| 17 | Base forms on: tap Bulbasaur, then Eevee; swipe up/down in the stack; tap a peeking card; tap the front card | Card flies to centre and grows to about half the screen height, evolutions peek beneath; swipe up brings the next card forward while passed cards stay visible above it; Eevee shows 9 cards; front card shows press feedback only | US4-4…6, FR-032 |
| 18 | Close the stack by tapping outside the cards and with Android back, from a non-base front card; with VoiceOver/TalkBack use the stack's "Close evolution line" action; repeat with reduced motion on | Reshuffle to base, base flies back to its grid spot; reduced motion: fades only | US4-7, US4-10, FR-033 |

## Performance check (quality gate 5)

1. Open the dev menu (shake the device, or `m` in the terminal) → **Perf Monitor**.
2. Fling the full list top to bottom and back with no filters, then with a type filter, then with
   Base forms only; toggle Base forms only at several positions and open/close evolution stacks.
3. Pass: UI and JS frame rates stay at the display's refresh rate with no visible hitches.

**True 120 Hz check**: Expo Go cannot apply our iOS high-refresh flag. To verify at 120fps, use a
development build on a 120 Hz Android phone or emulator profile:

```powershell
npx expo run:android    # local dev build (needs Android Studio SDK)
```

(iOS 120 Hz verification uses an EAS development build later; out of scope for this feature.)
