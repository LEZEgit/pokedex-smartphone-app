# Future animation suggestion: "Base forms only" collapse and evolution stack

**Status**: Picked up 2026-11-30 as User Story 4 of feature 001 (spec.md "Base-forms amendment",
research R15–R17, tasks T097–T116). The swipe direction is settled: swiping up brings the next card
forward. This file is kept as the original record.
**Raised**: 2026-11-29 by the project owner.
**Next step when picked up**: run `/speckit-specify` with this file as input. It becomes its own
feature (e.g. `00X-base-forms`) or a new user story in 001, whichever fits the roadmap at that time.

---

## The idea (owner's description)

1. The browse screen gets a toggle labelled **"Base forms only"**.
2. Turning it on collapses the grid so only the base form of each evolution line is shown.
3. **Collapse animation**: base cards are usually near their evolved cards, so the base card floats
   up a little, the non-base cards are blurred and move beneath the base cards. This can be done
   only for the cards currently on screen, not the whole grid.
4. This shows the user where the non-base cards went: beneath their base card. Tapping a base card
   then opens a **centred vertical carousel** of the base card and its evolved forms. The base card
   is in front; the evolved cards are beneath it, each showing only a small portion. Sliding down
   from the base exposes the evolved cards as the new front card. Tapping one opens the details page.
5. **Going back** plays this animation: the cards reshuffle with the base card on top, and it goes
   back to its original place in the grid.

## Decisions already made (2026-11-29)

| Question | Decision |
|---|---|
| What is a "base form"? | The first stage of an evolution line, including baby Pokémon (Pichu is the base of Pikachu and Raichu). Pokémon that do not evolve are their own base: they stay in the collapsed grid with no stack. |
| Where does evolution data come from? | A static map bundled with the app, generated once at development time from PokéAPI evolution chains. No runtime requests (about 540 chain requests at launch would break the first-launch target), works offline. |
| Real blur or an equivalent? | **Dim + shrink** instead of blur. The constitution allows no blur libraries, and blurring dozens of cards risks the 120fps target on Android. |
| Tapping an evolved card in the carousel | Opens the detail screen, so the detail feature (002) must exist first. Until then: press feedback only. |
| Interaction with search and filters | Applies on top: a card shows only if it is a base form and matches every other condition. "Clear all" also turns the toggle off. Kept for the session like the other browse settings. |

## Open question

- **Carousel gesture direction**: "slide down from the base" could mean the finger moves down, or
  "move down the stack" (finger swipes up, like scrolling a list). Decide before specifying.

## Draft behaviour (acceptance-scenario material)

1. Toggle on → only base forms remain, in dex order (#0001 Bulbasaur, #0004 Charmander, …); Tauros
   and Ditto stay.
2. Toggle on with cards on screen → visible bases lift slightly; visible evolved cards dim, shrink
   and slide beneath their base; bases settle into the collapsed grid; the first visible base keeps
   its on-screen position. An evolved card whose base is off screen (Pikachu → Pichu #0172) fades in
   place. Off-screen cards are not animated.
3. In base-only mode, a base card with evolutions shows a sliver of stacked cards beneath it, and
   the screen reader says how many evolutions it holds.
4. Tap a stacked base → it flies from its grid spot to the centre over a dimmed grid, with its
   evolutions peeking beneath it in evolution order. Branching lines show every member (Eevee: 9).
5. Moving through the stack changes the front card; tapping a peeking card brings it to the front.
6. Back (close button, tapping the dimmed background, Android back) → the stack reshuffles to the
   base, the evolved cards tuck beneath it, and the base flies back to its grid spot. If the screen
   was rotated in the meantime, it fades out instead.
7. Toggle off → evolved cards slide out from beneath their bases to their grid places.
8. The toggle is disabled while a transition runs.
9. Reduced motion on → every one of these becomes a simple fade.
10. Toggle, open and close each finish within about 0.6 s with no dropped frames at 120 Hz.

## Technical sketch (for the plan phase)

**Evolution data**
- `scripts/generate-evolutions.mjs`: read `/evolution-chain?limit=1000`, then each chain
  (concurrency ≤ 4 for fair use); walk `evolves_to` stage by stage; drop ids > 1025; order each
  line by stage, then dex number; check that every id 1–1025 appears exactly once; write
  `src/data/dex/evolutions.generated.ts` (`EVOLUTION_LINES`, base first). Commit the output.
- `src/data/dex/evolutions.ts`: `baseOf(n)`, `lineOf(n)`, `isBase(n)`, `evolutionCount(n)`.
- Test lines: `[1,2,3]`, `[172,25,26]`, `[133,134,135,136,196,197,470,471,700]`,
  `[236,106,107,237]`, `[43,44,45,182]`, `[132]`.
- `BrowseQuery` gains `baseOnly` + `setBaseOnly`; `applyBrowseQuery` gains rule 4
  (`!baseOnly || isBase(n)`). The persisted index schema is unchanged.

**Collapse/expand transition**: animate an overlay, not the list
- FlashList recycles cells, so animating its items during a data swap is unreliable. Cells are a
  fixed size, so every card's rect is arithmetic:
  `x = padding + (i mod cols) × cellW`, `y = topInset + padding + floor(i / cols) × cellH − scrollY`.
- A pure `planGridTransition()` returns, per visible card, its role (`base` lifts then moves;
  `tucked` slides under its base; `fade` when its base is off screen), from/to rects, and the anchor
  scroll offset. This can be unit-tested without rendering.
- Flow: render the snapshots in an overlay → hide the grid, swap data, jump to the anchor offset →
  one Reanimated `progress` value 0→1 (lift 0–0.3, tuck 0.2–0.7, settle 0.6–1) on the UI thread →
  reveal the grid, unmount the overlay. Expand is the reverse.
- New tokens: `motion.collapseLift`, `motion.collapsedDim`, `motion.collapsedScale`,
  `motion.collapseDuration`, `layout.stackPeek`.

**Evolution stack (carousel)**
- Route `/line/[base]` as `transparentModal` with `animation: 'none'`: back navigation stays native
  and the motion is ours. A small context stores the tapped card's window rect (`measureInWindow`)
  and hides that grid card while the stack is open.
- Vertical Reanimated `ScrollView` with `snapToInterval` and a scroll handler that interpolates each
  card's translateY, scale, opacity and zIndex, so the cards beneath show only their top edge.
- Close: scroll back to the base (the reshuffle) → tuck → fly to the stored rect → `router.back()`.
  Intercept Android back with the navigation prevent-remove API (check the import path in the Expo
  docs for the SDK version in use at the time).
- Accessibility: stack is `adjustable` ("2 of 3", next/previous actions), a glass Close button, and
  card labels that mention their position in the line.

**Risk**: on tablets the overlay can hold about 30 card snapshots. Measure on a 120 Hz dev build.
If frames drop, render lighter snapshots or animate only the first two rows and fade the rest.

## Dependencies

- Feature 002 (detail screen), for tapping into a Pokémon from the carousel.
- No new packages expected (Reanimated, FlashList and Expo Router are already in the project).
