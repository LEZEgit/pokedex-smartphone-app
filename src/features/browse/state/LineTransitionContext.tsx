import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Rect } from '../logic/gridTransition';

/** Where the evolution stack opened from (research R17). */
export interface LineOrigin {
  base: number;
  /** The base card's window rect when it was tapped. */
  rect: Rect;
  /** Window width at that moment; a different width means the rect is stale (FR-033). */
  windowWidth: number;
}

export interface LineTransitionApi {
  origin: LineOrigin | null;
  /** The grid card hidden while the stack shows it, or null. */
  hiddenNumber: number | null;
  /** Record the origin and hide that grid card (called when a stacked base card is tapped). */
  open(origin: LineOrigin): void;
  /** Show the grid card again and forget the origin (called once the stack has closed). */
  clear(): void;
}

const noop: LineTransitionApi = { origin: null, hiddenNumber: null, open: () => {}, clear: () => {} };

const LineTransitionContext = createContext<LineTransitionApi>(noop);

/**
 * Shares the tapped base card's position between the browse grid and the `/line/[base]` stack so
 * the card can fly between them (research R17). Mounted in the root layout. Without a provider
 * (e.g. isolated component tests) the API is a harmless no-op.
 */
export function LineTransitionProvider({ children }: { children: ReactNode }) {
  const [origin, setOrigin] = useState<LineOrigin | null>(null);
  const api = useMemo<LineTransitionApi>(
    () => ({
      origin,
      hiddenNumber: origin?.base ?? null,
      open: setOrigin,
      clear: () => setOrigin(null),
    }),
    [origin],
  );
  return <LineTransitionContext.Provider value={api}>{children}</LineTransitionContext.Provider>;
}

export function useLineTransition(): LineTransitionApi {
  return useContext(LineTransitionContext);
}
