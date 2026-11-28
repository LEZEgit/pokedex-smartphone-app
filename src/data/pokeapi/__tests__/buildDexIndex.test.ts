import { INDEX_SCHEMA_VERSION, MAX_DEX_NUMBER } from '@/data/dex/types';

import { createFakeClient } from '../__fixtures__/fakeClient';
import { buildDexIndex, DexIndexError } from '../buildDexIndex';

const NOW = new Date('2026-11-29T10:00:00.000Z');
const build = (client = createFakeClient()) => buildDexIndex(client, { now: () => NOW });

describe('buildDexIndex', () => {
  it('builds exactly 1..1025, sorted, no gaps (data-model.md DexIndex.entries)', async () => {
    const index = await build();
    expect(index.entries).toHaveLength(MAX_DEX_NUMBER);
    index.entries.forEach((e, i) => expect(e.number).toBe(i + 1));
  });

  it('stamps schemaVersion and fetchedAt', async () => {
    const index = await build();
    expect(index.schemaVersion).toBe(INDEX_SCHEMA_VERSION);
    expect(index.fetchedAt).toBe(NOW.toISOString());
  });

  it('orders types by slot, primary first (DexEntry.types)', async () => {
    const { entries } = await build();
    expect(entries[5]).toMatchObject({ number: 6, slug: 'charizard', types: ['fire', 'flying'] });
    expect(entries[199]).toMatchObject({ number: 200, types: ['flying', 'fire'] });
    expect(entries[24]?.types).toEqual(['electric']);
  });

  it('derives display name, generation and search key', async () => {
    const { entries } = await build();
    expect(entries[121]).toMatchObject({ name: 'Mr. Mime', generation: 1, searchKey: 'mrmime' });
    expect(entries[668]).toMatchObject({ name: 'Flabébé', generation: 6, searchKey: 'flabebe' });
    expect(entries[1024]).toMatchObject({ name: 'Pecharunt', generation: 9 });
  });

  it('drops alternate forms with id > 1025', async () => {
    const { entries } = await build();
    expect(entries.some((e) => e.slug === 'charizard-mega-x')).toBe(false);
    expect(entries[5]?.types).toEqual(['fire', 'flying']);
  });

  it('calls the API exactly 19 times (1 species list + 18 types)', async () => {
    const client = createFakeClient();
    await build(client);
    expect(client.calls()).toBe(19);
  });

  it('rejects when any type request fails (nothing partial)', async () => {
    await expect(build(createFakeClient({ failOn: 'ghost' }))).rejects.toThrow('ghost');
  });

  it('rejects when the species request fails', async () => {
    await expect(build(createFakeClient({ failOn: 'species' }))).rejects.toThrow();
  });

  it('rejects a malformed response', async () => {
    await expect(build(createFakeClient({ override: { water: { nope: true } } }))).rejects.toThrow(
      DexIndexError,
    );
  });

  it('rejects when a species ends up with no types', async () => {
    // Empty electric list → Pikachu (#25, electric only) has 0 types.
    await expect(
      build(createFakeClient({ override: { electric: { name: 'electric', pokemon: [] } } })),
    ).rejects.toThrow(/no types/);
  });

  it('rejects when the species list is short', async () => {
    const short = {
      count: 2,
      results: [
        { name: 'bulbasaur', url: 'https://pokeapi.co/api/v2/pokemon-species/1/' },
        { name: 'ivysaur', url: 'https://pokeapi.co/api/v2/pokemon-species/2/' },
      ],
    };
    await expect(build(createFakeClient({ override: { species: short } }))).rejects.toThrow(/missing/);
  });
});
