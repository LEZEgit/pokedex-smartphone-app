import type { TypeName } from '@/data/dex/types';

/**
 * The only module in the app allowed to call `fetch` (constitution Principle IV; enforced by ESLint).
 * Returns `unknown`: callers MUST narrow with guards.ts (Principle III).
 */
export interface PokeApiClient {
  getSpeciesList(signal?: AbortSignal): Promise<unknown>;
  getType(name: TypeName, signal?: AbortSignal): Promise<unknown>;
}

export const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';

/** Thrown for non-2xx responses so the data layer can surface a retryable error (FR-017). */
export class PokeApiHttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
  ) {
    super(`PokéAPI request failed (${status}): ${url}`);
    this.name = 'PokeApiHttpError';
  }
}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new PokeApiHttpError(res.status, url);
  return (await res.json()) as unknown;
}

export function createPokeApiClient(baseUrl: string = POKEAPI_BASE_URL): PokeApiClient {
  return {
    getSpeciesList: (signal) => getJson(`${baseUrl}/pokemon-species?limit=1025`, signal),
    getType: (name, signal) => getJson(`${baseUrl}/type/${name}`, signal),
  };
}
