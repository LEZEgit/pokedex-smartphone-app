import type { DexEntry } from '@/data/dex/types';
import { createFakeClient } from '@/data/pokeapi/__fixtures__/fakeClient';
import { buildDexIndex } from '@/data/pokeapi/buildDexIndex';

import { applyBrowseQuery, EMPTY_QUERY } from '../applyBrowseQuery';

let entries: readonly DexEntry[];

beforeAll(async () => {
  entries = (await buildDexIndex(createFakeClient())).entries;
});

const numbersFor = (text: string) => applyBrowseQuery(entries, { ...EMPTY_QUERY, text }).map((e) => e.number);

describe('applyBrowseQuery: text (data-model.md BrowseQuery.text, rule 1; FR-007–FR-009)', () => {
  it('matches name substrings case-insensitively, in dex order', () => {
    // Substring match: "Pe-char-unt" (#1025) contains "char" too (spec US2-1: every name containing it).
    expect(numbersFor('char')).toEqual([4, 5, 6, 1025]);
    expect(numbersFor('CHAR')).toEqual([4, 5, 6, 1025]);
  });

  it.each(['25', '025', '#25', '#0025', ' 25 '])('matches dex number %p exactly', (q) => {
    expect(numbersFor(q)).toEqual([25]);
  });

  it('searches the whole Pokédex, not just what is on screen', () => {
    expect(numbersFor('pecharunt')).toEqual([1025]);
  });

  it('ignores spaces, punctuation and gender symbols', () => {
    expect(numbersFor('mr mime')).toEqual([122]);
    expect(numbersFor('mr. mime')).toEqual([122]);
    expect(numbersFor('farfetchd')).toEqual([83]);
    expect(numbersFor("farfetch'd")).toEqual([83]);
    expect(numbersFor('nidoran')).toEqual([29, 32]);
    expect(numbersFor('flabebe')).toEqual([669]);
  });

  it.each(['', '   ', '#'])('treats %p as no search (everything)', (q) => {
    expect(numbersFor(q)).toHaveLength(1025);
  });

  it.each(['0', '9999', 'zzz'])('returns nothing for %p', (q) => {
    expect(numbersFor(q)).toEqual([]);
  });

  it('returns the same array when there is no search (no needless re-render)', () => {
    expect(applyBrowseQuery(entries, EMPTY_QUERY)).toBe(entries);
  });
});
