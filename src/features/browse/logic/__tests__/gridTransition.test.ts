import { tokens } from '@/theme/tokens';

import { cardRect, planGridTransition, type GridGeometry, type PlannedCard } from '../gridTransition';

// 2 columns, full-mode rows 224 pt, base-only rows 8 pt taller (2 × stackPeek), header 100 pt.
const FULL: GridGeometry = { columns: 2, cellWidth: 180, rowHeight: 224, originX: 6, originY: 100, inset: 6, cardHeight: 212 };
const BASE_ONLY: GridGeometry = { ...FULL, rowHeight: 224 + 2 * tokens.layout.stackPeek };
const VIEWPORT = 100 + 4 * 224; // header + 4 rows

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const byNumber = (cards: readonly PlannedCard[]) => new Map(cards.map((c) => [c.number, c]));

describe('cardRect (research R16)', () => {
  it('places cards by index, columns and scroll offset', () => {
    expect(cardRect(0, FULL, 0)).toEqual({ x: 12, y: 106, width: 168, height: 212 });
    expect(cardRect(3, FULL, 0)).toEqual({ x: 192, y: 330, width: 168, height: 212 });
    expect(cardRect(3, FULL, 224).y).toBe(106);
  });
});

describe('planGridTransition: collapse (US4-2, FR-030)', () => {
  it('lifts visible bases and tucks evolved cards under their base’s final position', () => {
    const plan = planGridTransition({
      direction: 'collapse',
      before: range(1, 20),
      after: [1, 4, 7, 10, 13, 16, 19],
      scrollY: 0,
      viewportHeight: VIEWPORT,
      geometryBefore: FULL,
      geometryAfter: BASE_ONLY,
    });
    const cards = byNumber(plan.cards);

    for (const n of [1, 4, 7]) expect(cards.get(n)?.role).toBe('base');
    expect(plan.anchorOffset).toBe(0);
    expect(cards.get(4)?.to).toEqual(cardRect(1, BASE_ONLY, 0));
    // Destination rects use the taller base-only rows (T108).
    expect(cards.get(7)?.to.y).toBe(FULL.originY + FULL.inset + BASE_ONLY.rowHeight);

    for (const [n, base] of [[2, 1], [3, 1], [5, 4], [6, 4], [8, 7]] as const) {
      const card = cards.get(n);
      expect(card?.role).toBe('tucked');
      expect(card?.to).toEqual(cards.get(base)?.to);
      expect(card?.toOpacity).toBe(tokens.motion.collapsedDim);
      expect(card?.toScale).toBe(tokens.motion.collapsedScale);
    }
  });

  it('fades evolved cards whose base is not on screen (Pikachu → Pichu #0172)', () => {
    const plan = planGridTransition({
      direction: 'collapse',
      before: range(1, 40),
      after: [1, 4, 7, 10, 13, 16, 19, 21, 23, 27, 29, 32, 35, 37, 39],
      scrollY: 11 * 224, // rows 11–14 → #23–#30 visible
      viewportHeight: VIEWPORT,
      geometryBefore: FULL,
      geometryAfter: BASE_ONLY,
    });
    const cards = byNumber(plan.cards);

    expect(cards.get(25)?.role).toBe('fade');
    expect(cards.get(25)?.toOpacity).toBe(0);
    expect(cards.get(25)?.to).toEqual(cards.get(25)?.from);
    expect(cards.get(26)?.role).toBe('fade');
    expect(cards.get(24)?.role).toBe('tucked'); // Arbok under Ekans, both on screen
    expect(cards.get(23)?.role).toBe('base');
  });

  it('keeps the first visible base card at the same on-screen position', () => {
    const plan = planGridTransition({
      direction: 'collapse',
      before: range(1, 40),
      after: [1, 4, 7, 10, 13, 16, 19, 21, 23, 27, 29, 32, 35, 37, 39],
      scrollY: 11 * 224,
      viewportHeight: VIEWPORT,
      geometryBefore: FULL,
      geometryAfter: BASE_ONLY,
    });
    const ekans = byNumber(plan.cards).get(23);
    expect(ekans?.to.y).toBe(ekans?.from.y);
  });

  it('with no base on screen, anchors the base of the first visible card at the top (FR-030)', () => {
    const plan = planGridTransition({
      direction: 'collapse',
      before: [10, 11, 12, 13, 14, 15, 133, 134, 135, 136],
      after: [10, 13, 133],
      scrollY: 900, // row 3 (#133, #134) is above the visible area; only #135–#136 are on screen
      viewportHeight: 100 + 224,
      geometryBefore: FULL,
      geometryAfter: BASE_ONLY,
    });
    const cards = byNumber(plan.cards);
    expect(cards.has(133) && cards.get(133)?.role).toBe('fade'); // Eevee appears…
    expect(cards.get(133)?.to.y).toBe(cardRect(0, BASE_ONLY, 0).y); // …at the top of the visible area
    expect(plan.anchorOffset).toBe(BASE_ONLY.rowHeight);
    for (const n of [135, 136]) expect(cards.get(n)?.role).toBe('fade');
    expect(cards.has(134)).toBe(false);
  });

  it('fades in bases that only come into view after collapsing', () => {
    const plan = planGridTransition({
      direction: 'collapse',
      before: range(1, 20),
      after: [1, 4, 7, 10, 13, 16, 19],
      scrollY: 0,
      viewportHeight: VIEWPORT,
      geometryBefore: FULL,
      geometryAfter: BASE_ONLY,
    });
    const tentacool = byNumber(plan.cards).get(10); // index 9 before (off screen), index 3 after
    expect(tentacool?.role).toBe('fade');
    expect(tentacool?.fromOpacity).toBe(0);
    expect(tentacool?.toOpacity).toBe(1);
    expect(tentacool?.from).toEqual(cardRect(3, BASE_ONLY, 0));
  });
});

describe('planGridTransition: expand mirrors collapse (US4-8)', () => {
  it('slides evolved cards out from beneath their base', () => {
    const collapse = byNumber(
      planGridTransition({
        direction: 'collapse',
        before: range(1, 20),
        after: [1, 4, 7, 10, 13, 16, 19],
        scrollY: 0,
        viewportHeight: VIEWPORT,
        geometryBefore: FULL,
        geometryAfter: BASE_ONLY,
      }).cards,
    );
    const expandPlan = planGridTransition({
      direction: 'expand',
      before: [1, 4, 7, 10, 13, 16, 19],
      after: range(1, 20),
      scrollY: 0,
      viewportHeight: VIEWPORT,
      geometryBefore: BASE_ONLY,
      geometryAfter: FULL,
    });
    const expand = byNumber(expandPlan.cards);

    expect(expandPlan.anchorOffset).toBe(0);
    for (const n of [2, 3, 5, 6, 8]) {
      const out = expand.get(n);
      const back = collapse.get(n);
      expect(out?.role).toBe('tucked');
      expect(out?.from).toEqual(back?.to);
      expect(out?.to).toEqual(back?.from);
      expect(out?.fromOpacity).toBe(back?.toOpacity);
      expect(out?.toOpacity).toBe(1);
    }
    expect(expand.get(4)?.role).toBe('base');
    expect(expand.get(4)?.from).toEqual(collapse.get(4)?.to);
  });
});
