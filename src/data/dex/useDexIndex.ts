import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';

import { usePokeApiClient } from '@/data/DataLayerProvider';
import { buildDexIndex } from '@/data/pokeapi/buildDexIndex';
import { DEX_INDEX_QUERY_KEY } from '@/data/query/queryClient';

import type { DexEntry } from './types';

/** contracts/data-layer.md `useDexIndex`. */
export type DexIndexResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; entries: readonly DexEntry[] };

/** Module load ≈ JS start; used for the dev-only SC-002 timing log. */
const JS_START = Date.now();

export function useDexIndex(): DexIndexResult {
  const client = usePokeApiClient();
  const fetchedThisSession = useRef(false);

  const query = useQuery({
    queryKey: DEX_INDEX_QUERY_KEY,
    queryFn: ({ signal }) => {
      fetchedThisSession.current = true;
      return buildDexIndex(client, { signal });
    },
  });

  const { data, error, refetch } = query;
  const entries = data?.entries;

  useDevTiming(entries !== undefined, fetchedThisSession);

  return useMemo<DexIndexResult>(() => {
    if (entries) return { status: 'ready', entries };
    if (error) return { status: 'error', error, retry: () => void refetch() };
    return { status: 'loading' };
  }, [entries, error, refetch]);
}

/** Dev builds only: log time from JS start to index ready, for measuring SC-002 (T054). */
function useDevTiming(ready: boolean, fromNetwork: { current: boolean }) {
  const logged = useRef(false);
  useEffect(() => {
    if (!__DEV__ || !ready || logged.current) return;
    logged.current = true;
    const source = fromNetwork.current ? 'network' : 'device cache';
    console.info(`[FandomDex] Dex index ready in ${Date.now() - JS_START} ms (source: ${source})`);
  }, [ready, fromNetwork]);
}
