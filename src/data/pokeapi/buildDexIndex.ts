import { generationOf } from '@/data/dex/generations';
import { normalize } from '@/data/dex/normalize';
import {
  INDEX_SCHEMA_VERSION,
  MAX_DEX_NUMBER,
  TYPE_NAMES,
  type DexEntry,
  type DexIndex,
  type DexTypes,
  type TypeName,
} from '@/data/dex/types';

import type { PokeApiClient } from './client';
import { displayName } from './displayName';
import { idFromUrl, isSpeciesListResponse, isTypeResponse } from './guards';

/** The index could not be built or failed validation. Nothing partial is ever returned. */
export class DexIndexError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DexIndexError';
  }
}

export interface BuildOptions {
  signal?: AbortSignal;
  now?: () => Date;
}

/**
 * Build the full Dex index from 19 parallel requests (research R2).
 * Validates per data-model.md `DexIndex.entries` and "Validation on build".
 */
export async function buildDexIndex(client: PokeApiClient, options: BuildOptions = {}): Promise<DexIndex> {
  const { signal, now = () => new Date() } = options;

  const [speciesRaw, ...typeRaws] = await Promise.all([
    client.getSpeciesList(signal),
    ...TYPE_NAMES.map((t) => client.getType(t, signal)),
  ]);

  if (!isSpeciesListResponse(speciesRaw)) throw new DexIndexError('Malformed species list response');

  const slugByNumber = new Map<number, string>();
  for (const r of speciesRaw.results) {
    const id = idFromUrl(r.url);
    if (id !== null && id <= MAX_DEX_NUMBER) slugByNumber.set(id, r.name);
  }
  for (let n = 1; n <= MAX_DEX_NUMBER; n++) {
    if (!slugByNumber.has(n)) throw new DexIndexError(`Species list is missing #${n}`);
  }

  const slots = new Map<number, { slot: number; type: TypeName }[]>();
  TYPE_NAMES.forEach((type, i) => {
    const raw = typeRaws[i];
    if (!isTypeResponse(raw) || raw.name !== type) {
      throw new DexIndexError(`Malformed type response for "${type}"`);
    }
    for (const entry of raw.pokemon) {
      const id = idFromUrl(entry.pokemon.url);
      if (id === null || id > MAX_DEX_NUMBER) continue; // alternate forms
      const list = slots.get(id) ?? [];
      list.push({ slot: entry.slot, type });
      slots.set(id, list);
    }
  });

  const entries: DexEntry[] = [];
  for (let n = 1; n <= MAX_DEX_NUMBER; n++) {
    const slug = slugByNumber.get(n) as string;
    const list = (slots.get(n) ?? []).sort((a, b) => a.slot - b.slot);
    if (list.length === 0) throw new DexIndexError(`#${n} (${slug}) has no types`);
    if (list.length > 2 || new Set(list.map((s) => s.slot)).size !== list.length) {
      throw new DexIndexError(`#${n} (${slug}) has invalid type slots`);
    }
    const types = list.map((s) => s.type) as unknown as DexTypes;
    const name = displayName(slug);
    entries.push({ number: n, slug, name, types, generation: generationOf(n), searchKey: normalize(name) });
  }

  return { schemaVersion: INDEX_SCHEMA_VERSION, fetchedAt: now().toISOString(), entries };
}
