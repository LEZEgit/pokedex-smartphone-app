import { useDeferredValue, useMemo } from 'react';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { applyBrowseQuery, parseSearch } from '../logic/applyBrowseQuery';
import { useBrowseQuery } from '../state/BrowseQueryContext';

/** contracts/data-layer.md `useVisiblePokemon`. */
export type VisiblePokemonResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; items: readonly DexEntry[]; total: number; isFiltered: boolean };

/**
 * The Dex index filtered by the current browse query. Filtering runs on a deferred copy of the
 * query, so typing stays responsive and only the latest input is ever shown (FR-010, research R4).
 */
export function useVisiblePokemon(): VisiblePokemonResult {
  const index = useDexIndex();
  const { query } = useBrowseQuery();
  const deferredQuery = useDeferredValue(query);

  return useMemo<VisiblePokemonResult>(() => {
    if (index.status !== 'ready') return index;
    return {
      status: 'ready',
      items: applyBrowseQuery(index.entries, deferredQuery),
      total: index.entries.length,
      isFiltered: parseSearch(deferredQuery.text).kind !== 'none',
    };
  }, [index, deferredQuery]);
}
