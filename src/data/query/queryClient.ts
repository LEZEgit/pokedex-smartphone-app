import { QueryClient } from '@tanstack/react-query';

import { INDEX_SCHEMA_VERSION } from '@/data/dex/types';

export const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export const DEX_INDEX_QUERY_KEY = ['dex-index', INDEX_SCHEMA_VERSION] as const;

/**
 * Pokédex data is long-lived reference data (spec Assumptions → Offline), so queries never go
 * stale on their own. Failures retry twice with exponential backoff before surfacing (FR-017).
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        gcTime: ONE_YEAR_MS,
        retry: 2,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        refetchOnWindowFocus: false,
      },
    },
  });
}
