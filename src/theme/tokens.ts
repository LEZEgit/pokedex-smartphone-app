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
  motion: {
    /** Artwork fade-in duration (ms). */
    fadeIn: 150,
    /** Scale applied while a card or button is pressed. */
    pressScale: 0.97,
    pressInDuration: 90,
    pressOutDuration: 140,
    /** One shimmer sweep of a loading skeleton (ms). */
    shimmerDuration: 1200,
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
  },
} as const;

export type Tokens = typeof tokens;
