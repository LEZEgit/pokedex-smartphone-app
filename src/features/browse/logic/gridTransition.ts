/**
 * Pure planner for the "Base forms only" grid transition (research R16, FR-030).
 *
 * Cells have a fixed size and the column count is known, so every card's on-screen rect is
 * arithmetic. The planner decides, for each card that is on screen before or after the change,
 * where it starts and ends and how it looks at both ends. `GridTransitionOverlay` only interpolates.
 */
import { baseOf } from '@/data/dex/evolutions';
import { tokens } from '@/theme/tokens';

import { columnsForWidth } from './columns';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Grid layout in viewport coordinates at scroll offset 0. */
export interface GridGeometry {
  columns: number;
  /** Width of one cell (card + gap). */
  cellWidth: number;
  /** Height of one row (card + gap, plus the stack hint in base-only mode). */
  rowHeight: number;
  /** Left edge of the first column (content padding). */
  originX: number;
  /** Top of the first row (floating header/controls inset + content padding). The visible area starts here. */
  originY: number;
  /** Padding between a cell's edge and its card. */
  inset: number;
  cardHeight: number;
}

/**
 * - `base`: a base form on screen before and/or after; lifts, then moves to its new place.
 * - `tucked`: an evolved card whose base is on screen; slides beneath it (collapse) or out of it (expand).
 * - `fade`: fades in or out in place (its base is off screen, or it only comes into view at the end).
 */
export type TransitionRole = 'base' | 'tucked' | 'fade';

export interface PlannedCard {
  number: number;
  role: TransitionRole;
  from: Rect;
  to: Rect;
  fromOpacity: number;
  toOpacity: number;
  fromScale: number;
  toScale: number;
}

export interface TransitionPlan {
  cards: PlannedCard[];
  /** Scroll offset for the new list so the anchor card stays put (FR-030). */
  anchorOffset: number;
}

export interface TransitionInput {
  direction: 'collapse' | 'expand';
  /** Dex numbers of the grid items before and after the change, in grid order. */
  before: readonly number[];
  after: readonly number[];
  scrollY: number;
  /** Height of the list viewport. */
  viewportHeight: number;
  geometryBefore: GridGeometry;
  geometryAfter: GridGeometry;
}

const half = tokens.layout.gridGap / 2;

/** Padding around the grid content; each cell adds `half` of the gap on every side. */
export const GRID_CONTENT_PADDING = tokens.layout.gridPadding - half;
export const GRID_CELL_INSET = half;

/** Extra row height in base-only mode for the stacked-cards hint (FR-031, ui-browse.md). */
export const STACK_HINT_HEIGHT = 2 * tokens.layout.stackPeek;

/**
 * The grid's geometry for a list `width` wide, under a floating inset of `topInset`. `PokemonGrid`
 * lays cells out with the same constants, so planned rects match the real grid (T109).
 */
export function gridGeometry(width: number, topInset: number, baseOnly: boolean): GridGeometry {
  const columns = columnsForWidth(width);
  return {
    columns,
    cellWidth: (width - 2 * GRID_CONTENT_PADDING) / columns,
    rowHeight: tokens.layout.cardHeight + tokens.layout.gridGap + (baseOnly ? STACK_HINT_HEIGHT : 0),
    originX: GRID_CONTENT_PADDING,
    originY: GRID_CONTENT_PADDING + topInset,
    inset: GRID_CELL_INSET,
    cardHeight: tokens.layout.cardHeight,
  };
}

/** The card's rect for grid index `index` in viewport coordinates at `scrollY`. */
export function cardRect(index: number, g: GridGeometry, scrollY: number): Rect {
  const column = index % g.columns;
  const row = Math.floor(index / g.columns);
  return {
    x: g.originX + column * g.cellWidth + g.inset,
    y: g.originY + row * g.rowHeight + g.inset - scrollY,
    width: g.cellWidth - 2 * g.inset,
    height: g.cardHeight,
  };
}

/** Indices whose card intersects the visible area (below the floating controls). */
function visibleIndices(count: number, g: GridGeometry, scrollY: number, viewportHeight: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < count; i++) {
    const r = cardRect(i, g, scrollY);
    if (r.y + r.height > g.originY && r.y < viewportHeight) result.push(i);
    else if (r.y >= viewportHeight) break;
  }
  return result;
}

function indexMap(numbers: readonly number[]): Map<number, number> {
  return new Map(numbers.map((n, i) => [n, i]));
}

/** Scroll offset that puts after-index `index` at viewport y `screenY`. */
function offsetFor(index: number, g: GridGeometry, screenY: number): number {
  return Math.max(0, cardRect(index, g, 0).y - screenY);
}

const { collapsedDim, collapsedScale } = tokens.motion;

export function planGridTransition(input: TransitionInput): TransitionPlan {
  const { direction, before, after, scrollY, viewportHeight, geometryBefore: gb, geometryAfter: ga } = input;
  const afterIndex = indexMap(after);
  const beforeIndex = indexMap(before);
  const visibleBefore = visibleIndices(before.length, gb, scrollY, viewportHeight);
  const visibleBeforeNumbers = new Set(visibleBefore.map((i) => before[i] as number));

  // Anchor: the first visible card that exists in both lists keeps its on-screen position.
  // Collapsing with no base on screen: the base of the first visible card goes to the top (FR-030).
  let anchorOffset = 0;
  const anchor = visibleBefore.find((i) => afterIndex.has(before[i] as number));
  if (anchor !== undefined) {
    const n = before[anchor] as number;
    anchorOffset = offsetFor(afterIndex.get(n) as number, ga, cardRect(anchor, gb, scrollY).y);
  } else if (visibleBefore.length > 0) {
    const fallback = afterIndex.get(baseOf(before[visibleBefore[0] as number] as number));
    if (fallback !== undefined) anchorOffset = offsetFor(fallback, ga, cardRect(0, ga, 0).y);
  }

  const visibleAfter = visibleIndices(after.length, ga, anchorOffset, viewportHeight);
  const fromRect = (n: number) => cardRect(beforeIndex.get(n) as number, gb, scrollY);
  const toRect = (n: number) => cardRect(afterIndex.get(n) as number, ga, anchorOffset);
  const cards = new Map<number, PlannedCard>();
  const add = (card: PlannedCard) => cards.set(card.number, card);
  const still = { fromOpacity: 1, toOpacity: 1, fromScale: 1, toScale: 1 };

  // Cards on screen before the change.
  for (const i of visibleBefore) {
    const n = before[i] as number;
    const from = cardRect(i, gb, scrollY);
    if (afterIndex.has(n)) {
      add({ number: n, role: 'base', from, to: toRect(n), ...still });
      continue;
    }
    const base = baseOf(n);
    if (direction === 'collapse' && visibleBeforeNumbers.has(base) && afterIndex.has(base)) {
      add({ number: n, role: 'tucked', from, to: toRect(base), fromOpacity: 1, toOpacity: collapsedDim, fromScale: 1, toScale: collapsedScale });
    } else {
      add({ number: n, role: 'fade', from, to: from, fromOpacity: 1, toOpacity: 0, fromScale: 1, toScale: 1 });
    }
  }

  // Cards that are on screen only after the change.
  for (const j of visibleAfter) {
    const n = after[j] as number;
    if (cards.has(n)) continue;
    const to = cardRect(j, ga, anchorOffset);
    const base = baseOf(n);
    if (direction === 'expand' && visibleBeforeNumbers.has(base) && beforeIndex.has(base)) {
      add({ number: n, role: 'tucked', from: fromRect(base), to, fromOpacity: collapsedDim, toOpacity: 1, fromScale: collapsedScale, toScale: 1 });
    } else {
      add({ number: n, role: 'fade', from: to, to, fromOpacity: 0, toOpacity: 1, fromScale: 1, toScale: 1 });
    }
  }

  return { cards: [...cards.values()], anchorOffset };
}
