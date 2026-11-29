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

// Fixture facts (src/data/pokeapi/__fixtures__/generate.ts): synthetic species are never Fire or
// Flying, so the Fire/Flying sets below are exact.
describe('applyBrowseQuery: filters (data-model.md rules 2–3; FR-011–FR-013)', () => {
  it('one type: every Pokémon having it in either slot', () => {
    expect(numbersFor({ types: ['fire'] })).toEqual([4, 5, 6, 146, 200, 663]);
    expect(numbersFor({ types: ['flying'] })).toEqual([6, 83, 146, 200, 663]);
  });

  it('two types: AND, in either slot order (data-model.md DexEntry.types)', () => {
    expect(numbersFor({ types: ['fire', 'flying'] })).toEqual([6, 146, 200, 663]);
    expect(numbersFor({ types: ['flying', 'fire'] })).toEqual([6, 146, 200, 663]);
  });

  it('generation: only that dex range (data-model.md DexEntry.generation)', () => {
    const gen1 = numbersFor({ generation: 1 });
    expect(gen1).toHaveLength(151);
    expect(gen1[0]).toBe(1);
    expect(gen1[gen1.length - 1]).toBe(151);
  });

  it('type + generation + text combine as an intersection', () => {
    expect(numbersFor({ types: ['fire'], generation: 1 })).toEqual([4, 5, 6, 146]);
    expect(numbersFor({ types: ['fire', 'flying'], generation: 6 })).toEqual([663]);
    expect(numbersFor({ text: 'char', types: ['fire'] })).toEqual([4, 5, 6]);
    expect(numbersFor({ text: 'char', types: ['fire'], generation: 9 })).toEqual([]);
  });

  it('returns the input array untouched when nothing is active', () => {
    expect(applyBrowseQuery(entries, EMPTY_QUERY)).toBe(entries);
  });
});

describe('isQueryActive', () => {
  it.each<[Partial<BrowseQuery>, boolean]>([
    [{}, false],
    [{ text: '   ' }, false],
    [{ text: 'pika' }, true],
    [{ types: ['fire'] }, true],
    [{ generation: 3 }, true],
  ])('%p → %p', (q, expected) => {
    expect(isQueryActive({ ...EMPTY_QUERY, ...q })).toBe(expected);
  });
});

describe('describeQuery (empty-state wording, FR-019)', () => {
  it('names search, types and generation', () => {
    expect(describeQuery({ ...EMPTY_QUERY, text: ' char ', types: ['fire', 'flying'], generation: 3 })).toBe(
      '“char”, Fire + Flying type, Generation III',
    );
    expect(describeQuery({ ...EMPTY_QUERY, generation: 1 })).toBe('Generation I');
    expect(describeQuery(EMPTY_QUERY)).toBe('');
  });
});
