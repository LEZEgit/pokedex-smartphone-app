/**
 * Design tokens: the single source of non-color visual values (constitution Principle I).
 * Components and logic MUST read these instead of literals.
 */
export const tokens = {
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 20,
    pill: 999,
    /** Pokémon cards (grid, evolution stack, loading placeholders): less rounded than `lg` (T123). */
    card: 12,
  },
  typography: {
    caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
    label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
    body: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
    title: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
    heading: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  },
  elevation: {
    card: 2,
    sheet: 8,
  },
  opacity: {
    /** Controls that are temporarily unavailable (e.g. the base-forms switch mid-transition). */
    disabled: 0.6,
    /** Dim backdrop behind the evolution stack (a scrim of the background colour, not glass). */
    scrim: 0.85,
  },
  motion: {
    /** Artwork fade-in duration (ms). */
    fadeIn: 150,
    /** Scale applied while a card or button is pressed. */
    pressScale: 0.97,
    pressInDuration: 90,
    pressOutDuration: 140,
    /** One shimmer sweep of a loading skeleton (ms). */
    shimmerDuration: 1200,
    /** Base-forms transition (research R16, SC-008): how far base cards float up (pt). */
    collapseLift: 8,
    /** Opacity of evolved cards while they tuck beneath their base ("dim", not blur). */
    collapsedDim: 0.35,
    /** Scale of evolved cards while they tuck beneath their base. */
    collapsedScale: 0.92,
    /** Whole collapse/expand transition (ms); must stay ≤ 600 (SC-008). */
    collapseDuration: 480,
    /** Evolution stack: fly between the grid and the centre (ms) (research R17). */
    carouselDuration: 320,
    /** Evolution stack: reshuffle back to the base before closing, from any card (ms). */
    carouselRestack: 220,
    /** Evolution stack: each card further back is this much smaller… */
    stackScaleStep: 0.05,
    /** …and shaded this much darker (palette `shade`), so it reads as underneath (T124). */
    stackDimStep: 0.15,
  },
  layout: {
    /** Minimum touch target edge in pt (constitution Principle II). */
    minTouchTarget: 44,
    /** Column math divisor: 2 columns on phones, 4 on iPad portrait (research R8). */
    minCardWidth: 180,
    minColumns: 2,
    maxColumns: 6,
    /** Fixed card height so recycling never changes layout (FR-015, FR-016). */
    cardHeight: 212,
    gridPadding: 12,
    gridGap: 12,
    /** Detents for the filter form sheet (fractions of screen height). */
    filterSheetDetents: [0.6, 1] as number[],
    /** Gap between the stacked-card edges under a base card in base-only mode (FR-031). */
    stackPeek: 4,
    /** Thin tinted edge each card behind the front card shows in the evolution stack (FR-032).
     *  Too thin to tap on its own; tap zones ≥ minTouchTarget sit above and below the front card. */
    carouselPeek: 18,
    /** How many cards show beyond the front card on each side; further ones wait behind (FR-032). */
    carouselVisiblePeeks: 3,
    /** Evolution stack front card: about this fraction of the screen height (owner: 50–60%)… */
    stackCardHeightFraction: 0.55,
    /** …but no wider than this fraction of the screen width… */
    stackCardMaxWidthFraction: 0.92,
    /** …and small enough that it plus the visible peeks fit in this fraction of the height. */
    stackFitFraction: 0.94,
  },
} as const;

export type Tokens = typeof tokens;
