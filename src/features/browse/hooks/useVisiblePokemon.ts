import { useDeferredValue, useMemo } from 'react';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { applyBrowseQuery, isQueryActive, type BrowseQuery } from '../logic/applyBrowseQuery';
import { useBrowseQuery } from '../state/BrowseQueryContext';

/** contracts/data-layer.md `useVisiblePokemon` (+ the query that produced `items`). */
export type VisiblePokemonResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | {
      status: 'ready';
      items: readonly DexEntry[];
      total: number;
      isFiltered: boolean;
      /** The query `items` were computed from; describe empty results with this, not the live one. */
      query: BrowseQuery;
    };

/**
 * Which query to filter with. While a search/filter is active, use the deferred copy so typing
 * stays responsive (FR-010). Once the live query is cleared, use it immediately: the full list
 * needs no filtering, so clearing is instant and never flashes an empty state (T093).
 */
export function effectiveQuery(live: BrowseQuery, deferred: BrowseQuery): BrowseQuery {
  return isQueryActive(live) ? deferred : live;
}

/** The Dex index filtered by the current browse query (research R4). */
export function useVisiblePokemon(): VisiblePokemonResult {
  const index = useDexIndex();
  const { query } = useBrowseQuery();
  const deferredQuery = useDeferredValue(query);
  const applied = effectiveQuery(query, deferredQuery);

  return useMemo<VisiblePokemonResult>(() => {
    if (index.status !== 'ready') return index;
    return {
      status: 'ready',
      items: applyBrowseQuery(index.entries, applied),
      total: index.entries.length,
      isFiltered: isQueryActive(applied),
      query: applied,
    };
  }, [index, applied]);
}
