import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { Persister } from '@tanstack/react-query-persist-client';
import Storage from 'expo-sqlite/kv-store';

import { INDEX_SCHEMA_VERSION } from '@/data/dex/types';

import { ONE_YEAR_MS } from './queryClient';

/** Persisted caches older than this are discarded on restore. */
export const PERSIST_MAX_AGE_MS = ONE_YEAR_MS;

/** Changing INDEX_SCHEMA_VERSION discards old persisted caches (research R6). */
export const PERSIST_BUSTER = `dex-index-v${INDEX_SCHEMA_VERSION}`;

export const PERSIST_STORAGE_KEY = 'fandomdex.query-cache';

export interface KeyValueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

/** Persists the TanStack Query cache to expo-sqlite's key-value store (FR-020). */
export function createPersister(
  storage: KeyValueStorage = Storage,
  options: { throttleTime?: number } = {},
): Persister {
  return createAsyncStoragePersister({
    storage,
    key: PERSIST_STORAGE_KEY,
    throttleTime: options.throttleTime ?? 1000,
  });
}
