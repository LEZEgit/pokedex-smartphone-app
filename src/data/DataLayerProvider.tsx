import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider, type Persister } from '@tanstack/react-query-persist-client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { startConnectivityMonitoring } from './network/connectivity';
import { createPokeApiClient, type PokeApiClient } from './pokeapi/client';
import { createPersister, PERSIST_BUSTER, PERSIST_MAX_AGE_MS } from './query/persister';
import { createQueryClient } from './query/queryClient';

const PokeApiClientContext = createContext<PokeApiClient | null>(null);

/** Internal to src/data/: hooks use this to reach the injected client. */
export function usePokeApiClient(): PokeApiClient {
  const client = useContext(PokeApiClientContext);
  if (!client) throw new Error('usePokeApiClient must be used inside <DataLayerProvider>');
  return client;
}

export interface DataLayerProviderProps {
  children: ReactNode;
  /** Injected in tests; defaults to the real PokéAPI client. */
  client?: PokeApiClient;
  /** Injected in tests; defaults to the app QueryClient. */
  queryClient?: QueryClient;
  /** `null` disables persistence (tests); defaults to the expo-sqlite persister. */
  persister?: Persister | null;
}

/** The single data boundary (constitution Principle IV, contracts/data-layer.md). */
export function DataLayerProvider({ children, client, queryClient, persister }: DataLayerProviderProps) {
  const [qc] = useState(() => queryClient ?? createQueryClient());
  const [api] = useState(() => client ?? createPokeApiClient());
  const [store] = useState(() => (persister === undefined ? createPersister() : persister));

  // Reconnect signal for artwork auto-retry and query resumption (research R7b).
  useEffect(() => startConnectivityMonitoring(), []);

  const content = <PokeApiClientContext.Provider value={api}>{children}</PokeApiClientContext.Provider>;

  if (!store) return <QueryClientProvider client={qc}>{content}</QueryClientProvider>;

  return (
    <PersistQueryClientProvider
      client={qc}
      persistOptions={{ persister: store, maxAge: PERSIST_MAX_AGE_MS, buster: PERSIST_BUSTER }}>
      {content}
    </PersistQueryClientProvider>
  );
}
