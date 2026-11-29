import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import type { GenerationId, TypeName } from '@/data/dex/types';

import { EMPTY_QUERY, type BrowseQuery } from '../logic/applyBrowseQuery';

export type BrowseQueryAction =
  | { type: 'setText'; text: string }
  | { type: 'toggleType'; typeName: TypeName }
  | { type: 'removeType'; typeName: TypeName }
  | { type: 'setGeneration'; generation: GenerationId | null }
  | { type: 'setBaseOnly'; on: boolean }
  | { type: 'clearFilters' }
  | { type: 'clearAll' };

export const INITIAL_BROWSE_QUERY: BrowseQuery = EMPTY_QUERY;

/** Maximum number of combined type filters (FR-011). */
export const MAX_TYPES = 2;

/** data-model.md derived value. */
export function activeFilterCount(query: BrowseQuery): number {
  return query.types.length + (query.generation === null ? 0 : 1);
}

/** data-model.md derived value. */
export function canAddType(query: BrowseQuery): boolean {
  return query.types.length < MAX_TYPES;
}

/** data-model.md `BrowseQuery` actions. Returns the same object when nothing changes. */
export function browseQueryReducer(state: BrowseQuery, action: BrowseQueryAction): BrowseQuery {
  switch (action.type) {
    case 'setText':
      return state.text === action.text ? state : { ...state, text: action.text };
    case 'toggleType': {
      if (state.types.includes(action.typeName)) {
        return { ...state, types: state.types.filter((t) => t !== action.typeName) };
      }
      return canAddType(state) ? { ...state, types: [...state.types, action.typeName] } : state;
    }
    case 'removeType':
      return state.types.includes(action.typeName)
        ? { ...state, types: state.types.filter((t) => t !== action.typeName) }
        : state;
    case 'setGeneration':
      return state.generation === action.generation ? state : { ...state, generation: action.generation };
    case 'setBaseOnly':
      return state.baseOnly === action.on ? state : { ...state, baseOnly: action.on };
    case 'clearFilters':
      return activeFilterCount(state) === 0 ? state : { ...state, types: [], generation: null };
    case 'clearAll':
      return INITIAL_BROWSE_QUERY;
  }
}

/** contracts/data-layer.md `BrowseQueryApi`. */
export interface BrowseQueryApi {
  query: BrowseQuery;
  activeFilterCount: number;
  canAddType: boolean;
  setText(text: string): void;
  toggleType(type: TypeName): void;
  removeType(type: TypeName): void;
  setGeneration(id: GenerationId | null): void;
  /** FR-028. */
  setBaseOnly(on: boolean): void;
  clearFilters(): void;
  clearAll(): void;
}

const BrowseQueryContext = createContext<BrowseQueryApi | null>(null);

/**
 * Session-only browse state (research R10). Mounted above the stack so the browse screen and the
 * filter sheet share it, and it survives navigation (FR-021); not persisted across restarts.
 */
export function BrowseQueryProvider({ children }: { children: ReactNode }) {
  const [query, dispatch] = useReducer(browseQueryReducer, INITIAL_BROWSE_QUERY);
  const api = useMemo<BrowseQueryApi>(
    () => ({
      query,
      activeFilterCount: activeFilterCount(query),
      canAddType: canAddType(query),
      setText: (text) => dispatch({ type: 'setText', text }),
      toggleType: (typeName) => dispatch({ type: 'toggleType', typeName }),
      removeType: (typeName) => dispatch({ type: 'removeType', typeName }),
      setGeneration: (generation) => dispatch({ type: 'setGeneration', generation }),
      setBaseOnly: (on) => dispatch({ type: 'setBaseOnly', on }),
      clearFilters: () => dispatch({ type: 'clearFilters' }),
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
