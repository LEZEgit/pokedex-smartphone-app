import { QueryClient } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DataLayerProvider } from '@/data/DataLayerProvider';
import { createFakeClient, type FakeClient } from '@/data/pokeapi/__fixtures__/fakeClient';
import { createPersister, type KeyValueStorage } from '@/data/query/persister';

import { useDexIndex } from '../useDexIndex';

const clients: QueryClient[] = [];
/** No retries, and gcTime Infinity so no garbage-collection timers outlive the test. */
const testQueryClient = () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  clients.push(qc);
  return qc;
};

function memoryStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
  };
}

function wrapperFor(client: FakeClient, opts: { storage?: KeyValueStorage } = {}) {
  const queryClient = testQueryClient();
  const persister = opts.storage ? createPersister(opts.storage, { throttleTime: 0 }) : null;
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <DataLayerProvider client={client} queryClient={queryClient} persister={persister}>
        {children}
      </DataLayerProvider>
    );
  };
}

describe('useDexIndex', () => {
  beforeEach(() => jest.spyOn(console, 'info').mockImplementation(() => {}));
  afterEach(() => {
    clients.splice(0).forEach((qc) => qc.clear());
    jest.restoreAllMocks();
  });

  it('goes loading → ready with 1,025 entries', async () => {
    const { result } = await renderHook(() => useDexIndex(), { wrapper: wrapperFor(createFakeClient()) });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.status === 'ready' && result.current.entries).toHaveLength(1025);
  });

  it('surfaces an error, and retry() recovers once the network works', async () => {
    let failing = true;
    const good = createFakeClient();
    const bad = createFakeClient({ failOn: 'species' });
    const switching: FakeClient = {
      calls: () => good.calls() + bad.calls(),
      getSpeciesList: () => (failing ? bad.getSpeciesList() : good.getSpeciesList()),
      getType: (t) => (failing ? bad.getType(t) : good.getType(t)),
    };

    const { result } = await renderHook(() => useDexIndex(), { wrapper: wrapperFor(switching) });
    await waitFor(() => expect(result.current.status).toBe('error'));

    failing = false;
    if (result.current.status === 'error') result.current.retry();
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('serves a persisted index on the next launch with zero network calls (FR-020)', async () => {
    const storage = memoryStorage();

    // First launch: fetch from the network and persist.
    const first = await renderHook(() => useDexIndex(), {
      wrapper: wrapperFor(createFakeClient(), { storage }),
    });
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    await waitFor(() => expect(storage.data.size).toBe(1));
    await first.unmount();

    // Relaunch: fresh QueryClient, same device storage, a client that must not be called.
    const offline = createFakeClient({ failOn: 'species' });
    const second = await renderHook(() => useDexIndex(), { wrapper: wrapperFor(offline, { storage }) });
    await waitFor(() => expect(second.result.current.status).toBe('ready'));
    expect(offline.calls()).toBe(0);
  });
});
