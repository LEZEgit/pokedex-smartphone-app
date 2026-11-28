import type { TypeName } from '@/data/dex/types';

import type { PokeApiClient } from '../client';

import { speciesListResponse, typeResponse } from './generate';

export interface FakeClient extends PokeApiClient {
  /** Number of requests made so far (used by persistence tests). */
  readonly calls: () => number;
}

export interface FakeClientOptions {
  /** Make the species request or one type request reject. */
  failOn?: TypeName | 'species';
  /** Replace a response (e.g. with a malformed body). */
  override?: Partial<Record<TypeName | 'species', unknown>>;
}

export function createFakeClient(options: FakeClientOptions = {}): FakeClient {
  let calls = 0;
  const respond = async (key: TypeName | 'species', make: () => unknown): Promise<unknown> => {
    calls++;
    if (options.failOn === key) throw new Error(`fake network failure: ${key}`);
    if (options.override && key in options.override) return options.override[key];
    return make();
  };
  return {
    calls: () => calls,
    getSpeciesList: () => respond('species', speciesListResponse),
    getType: (name) => respond(name, () => typeResponse(name)),
  };
}
