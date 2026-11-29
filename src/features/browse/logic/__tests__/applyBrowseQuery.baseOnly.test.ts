import { isBase } from '@/data/dex/evolutions';
import { EVOLUTION_LINES } from '@/data/dex/evolutions.generated';
import type { DexEntry } from '@/data/dex/types';
import { createFakeClient } from '@/data/pokeapi/__fixtures__/fakeClient';
import { buildDexIndex } from '@/data/pokeapi/buildDexIndex';

import { applyBrowseQuery, EMPTY_QUERY, isQueryActive, type BrowseQuery } from '../applyBrowseQuery';
import { describeQuery } from '../labels';

let entries: readonly DexEntry[];

beforeAll(async () => {
  entries = (await buildDexIndex(createFakeClient())).entries;
});

const numbersFor = (q: Partial<BrowseQuery>) =>
  applyBrowseQuery(entries, { ...EMPTY_QUERY, ...q }).map((e) => e.number);

// data-model.md "applyBrowseQuery" rule 4 and `BrowseQuery.baseOnly` (FR-029).
describe('applyBrowseQuery: base forms only (rule 4)', () => {
  it('keeps only base forms, in dex order, one per evolution line', () => {
    const result = numbersFor({ baseOnly: true });
    expect(result).toHaveLength(EVOLUTION_LINES.length);
    expect(result.every(isBase)).toBe(true);
    expect(result.slice(0, 4)).toEqual([1, 4, 7, 10]);
    expect(result).toEqual([...result].sort((a, b) => a - b));
    // Baby bases replace their evolutions; Pokémon that do not evolve stay.
    expect(result).toContain(172);
    expect(result).not.toContain(25);
    expect(result).toContain(132);
  });

  it('combines with filters: a base form must match every condition', () => {
    // Fixture Fire species: 4, 5, 6, 146, 200, 663. Bases among them: Charmander, Moltres, Misdreavus.
    expect(numbersFor({ baseOnly: true, types: ['fire'] })).toEqual([4, 146, 200]);
  });

  it('combines with search: an evolved Pokémon is not found while base forms only is on', () => {
    expect(numbersFor({ baseOnly: true, text: 'pikachu' })).toEqual([]);
    expect(numbersFor({ text: 'pikachu' })).toEqual([25]);
  });

  it('counts as an active query and is named in the empty-state description', () => {
    expect(isQueryActive({ ...EMPTY_QUERY, baseOnly: true })).toBe(true);
    expect(describeQuery({ ...EMPTY_QUERY, baseOnly: true, text: 'pikachu' })).toMatch(/Base forms only/);
    expect(describeQuery({ ...EMPTY_QUERY, text: 'pikachu' })).not.toMatch(/Base forms only/);
  });

  it('is off by default', () => {
    expect(EMPTY_QUERY.baseOnly).toBe(false);
    expect(numbersFor({})).toHaveLength(1025);
  });
});
