import { useMemo } from 'react';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

/** contracts/data-layer.md `useVisiblePokemon`. */
export type VisiblePokemonResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; items: readonly DexEntry[]; total: number; isFiltered: boolean };

/** US1 version: the full Pokédex, unfiltered. US2/US3 add search and filters. */
export function useVisiblePokemon(): VisiblePokemonResult {
  const index = useDexIndex();
  return useMemo<VisiblePokemonResult>(() => {
    if (index.status !== 'ready') return index;
    return { status: 'ready', items: index.entries, total: index.entries.length, isFiltered: false };
  }, [index]);
}
