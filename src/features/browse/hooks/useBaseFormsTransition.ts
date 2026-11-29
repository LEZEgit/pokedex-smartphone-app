import type { FlashListRef } from '@shopify/flash-list';
import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { useWindowDimensions } from 'react-native';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';
import { tokens } from '@/theme/tokens';

import type { BrowseQuery } from '../logic/applyBrowseQuery';
import { gridGeometry, planGridTransition, type TransitionPlan } from '../logic/gridTransition';

import type { VisiblePokemonResult } from './useVisiblePokemon';

export interface ActiveTransition {
  plan: TransitionPlan;
  direction: 'collapse' | 'expand';
  /** The (deferred) query the transition was planned for. */
  query: BrowseQuery;
}

interface PendingFlip {
  before: readonly DexEntry[];
  after: readonly DexEntry[];
  direction: 'collapse' | 'expand';
  query: BrowseQuery;
}

const NO_ITEMS: readonly DexEntry[] = [];

/** Same search text and filters (ignoring the base-forms switch). */
export function sameNarrowing(a: BrowseQuery, b: BrowseQuery): boolean {
  return (
    a.text === b.text &&
    a.generation === b.generation &&
    a.types.length === b.types.length &&
    a.types.every((t, i) => b.types[i] === t)
  );
}

/**
 * Orchestrates the "Base forms only" transition (research R16, FR-030):
 * 1. Detects the flip on the deferred query that produced `visible.items` (not the live switch),
 *    so the planner sees the new items.
 * 2. Keeps rendering the old items for one layout pass, plans from the list's real scroll offset,
 *    then swaps the data under a hidden grid and jumps to the anchor offset, all before paint.
 * 3. A search/filter change mid-transition ends it at once (the normal update applies).
 * Under reduced motion there is no overlay; the grid cross-fades instead (FR-025, US4-10).
 */
export function useBaseFormsTransition(
  visible: VisiblePokemonResult,
  gridRef: RefObject<FlashListRef<DexEntry> | null>,
  topInset: number,
) {
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const index = useDexIndex();
  const entriesByNumber = useMemo(
    () => new Map(index.status === 'ready' ? index.entries.map((e) => [e.number, e] as const) : []),
    [index],
  );

  const ready = visible.status === 'ready';
  const items = ready ? visible.items : NO_ITEMS;
  const query = ready ? visible.query : null;
  const baseOnly = query?.baseOnly ?? false;

  const [prev, setPrev] = useState({ items, baseOnly });
  const [pending, setPending] = useState<PendingFlip | null>(null);
  const [transition, setTransition] = useState<ActiveTransition | null>(null);
  const [fadeCount, setFadeCount] = useState(0);

  // React's "store information from previous renders" pattern: react to a flip during render so
  // the new items are never painted before the overlay covers them.
  if (prev.items !== items || prev.baseOnly !== baseOnly) {
    if (query && prev.baseOnly !== baseOnly && prev.items.length > 0 && items.length > 0) {
      if (reducedMotion) setFadeCount((c) => c + 1);
      else setPending({ before: prev.items, after: items, direction: baseOnly ? 'collapse' : 'expand', query });
    }
    setPrev({ items, baseOnly });
  }

  // M3: a search or filter change while the transition runs ends it immediately (same pattern:
  // adjust state during render rather than in an effect).
  if (transition && query && !sameNarrowing(transition.query, query)) setTransition(null);

  // Plan from the list's real scroll position, then show the overlay (before paint).
  useLayoutEffect(() => {
    if (!pending) return;
    const list = gridRef.current;
    const collapse = pending.direction === 'collapse';
    const plan = planGridTransition({
      direction: pending.direction,
      before: pending.before.map((e) => e.number),
      after: pending.after.map((e) => e.number),
      scrollY: list?.getAbsoluteLastScrollOffset() ?? 0,
      viewportHeight: list?.getWindowSize().height || height,
      geometryBefore: gridGeometry(width, topInset, !collapse),
      geometryAfter: gridGeometry(width, topInset, collapse),
    });
    setTransition({ plan, direction: pending.direction, query: pending.query });
    setPending(null);
  }, [pending, gridRef, width, height, topInset]);

  // Once the hidden grid holds the new items, jump to the anchor so the first visible base keeps
  // its place (FR-030). Repeated on the next frame in case the list was still laying out.
  const anchorOffset = transition?.plan.anchorOffset;
  useLayoutEffect(() => {
    if (anchorOffset === undefined) return;
    const jump = () => gridRef.current?.scrollToOffset({ offset: anchorOffset, animated: false });
    jump();
    const frame = requestAnimationFrame(jump);
    return () => cancelAnimationFrame(frame);
  }, [anchorOffset, gridRef]);

  // Reduced motion: a short cross-fade of the grid instead of the overlay.
  const gridOpacity = useSharedValue(1);
  useEffect(() => {
    if (fadeCount === 0) return;
    gridOpacity.set(0);
    gridOpacity.set(withTiming(1, { duration: tokens.motion.fadeIn }));
  }, [fadeCount, gridOpacity]);
  const gridStyle = useAnimatedStyle(() => ({ opacity: gridOpacity.get() }));

  return {
    /** What the grid should render right now (the old items until the overlay is up). */
    items: pending ? pending.before : items,
    /** Whether the grid renders in base-only mode (rows and hints follow the rendered items). */
    baseOnly: pending ? !baseOnly : baseOnly,
    entriesByNumber,
    transition,
    finish: () => setTransition(null),
    busy: pending !== null || transition !== null,
    /**
     * Hide the grid while the overlay shows. Apply as a plain style on its own view: it must land in
     * the same commit that mounts/unmounts the overlay. An animated style lands a frame later, which
     * showed a blank or doubled frame as a flicker on iPhone (T117).
     */
    gridHidden: transition !== null,
    /** Reduced-motion cross-fade only. */
    gridStyle,
  };
}
