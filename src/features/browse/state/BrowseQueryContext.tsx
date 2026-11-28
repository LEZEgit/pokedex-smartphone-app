import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import type { BrowseQuery } from '../logic/applyBrowseQuery';

export type BrowseQueryAction = { type: 'setText'; text: string } | { type: 'clearAll' };

export const INITIAL_BROWSE_QUERY: BrowseQuery = { text: '' };

/** data-model.md `BrowseQuery` actions. Returns the same object when nothing changes. */
export function browseQueryReducer(state: BrowseQuery, action: BrowseQueryAction): BrowseQuery {
  switch (action.type) {
    case 'setText':
      return state.text === action.text ? state : { ...state, text: action.text };
    case 'clearAll':
      return INITIAL_BROWSE_QUERY;
  }
}

/** contracts/data-layer.md `BrowseQueryApi` (US2 subset). */
export interface BrowseQueryApi {
  query: BrowseQuery;
  setText(text: string): void;
  clearAll(): void;
}

const BrowseQueryContext = createContext<BrowseQueryApi | null>(null);

/**
 * Session-only browse state (research R10). Mounted above the stack so search text and scroll
 * position survive navigation (FR-021); not persisted across restarts.
 */
export function BrowseQueryProvider({ children }: { children: ReactNode }) {
  const [query, dispatch] = useReducer(browseQueryReducer, INITIAL_BROWSE_QUERY);
  const api = useMemo<BrowseQueryApi>(
    () => ({
      query,
      setText: (text) => dispatch({ type: 'setText', text }),
      clearAll: () => dispatch({ type: 'clearAll' }),
    }),
    [query],
  );
  return <BrowseQueryContext.Provider value={api}>{children}</BrowseQueryContext.Provider>;
}

export function useBrowseQuery(): BrowseQueryApi {
  const api = useContext(BrowseQueryContext);
  if (!api) throw new Error('useBrowseQuery must be used inside <BrowseQueryProvider>');
  return api;
}
