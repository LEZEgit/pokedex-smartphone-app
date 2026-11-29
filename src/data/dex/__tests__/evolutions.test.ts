import { baseOf, evolutionCount, isBase, lineOf } from '../evolutions';
import { EVOLUTION_LINES } from '../evolutions.generated';
import { MAX_DEX_NUMBER } from '../types';

/** data-model.md `EvolutionLine.EVOLUTION_LINES` (T097, FR-034). */
describe('EVOLUTION_LINES', () => {
  it('contains every dex number 1–1025 exactly once and nothing above 1025', () => {
    const seen = new Map<number, number>();
    for (const line of EVOLUTION_LINES) {
      for (const n of line) seen.set(n, (seen.get(n) ?? 0) + 1);
    }
    expect(seen.size).toBe(MAX_DEX_NUMBER);
    for (let n = 1; n <= MAX_DEX_NUMBER; n++) expect(seen.get(n)).toBe(1);
    expect(Math.max(...seen.keys())).toBe(MAX_DEX_NUMBER);
  });

  it('has no empty lines', () => {
    for (const line of EVOLUTION_LINES) expect(line.length).toBeGreaterThan(0);
  });

  it.each([
    [[1, 2, 3]],
    [[172, 25, 26]], // baby base
    [[133, 134, 135, 136, 196, 197, 470, 471, 700]], // branching
    [[236, 106, 107, 237]],
    [[43, 44, 45, 182]],
    [[132]], // does not evolve
  ])('includes the known line %j exactly (base first, stage then number)', (expected) => {
    expect(EVOLUTION_LINES).toContainEqual(expected);
  });
});

describe('evolution helpers', () => {
  it('finds the base form, including baby bases', () => {
    expect(baseOf(25)).toBe(172);
    expect(baseOf(26)).toBe(172);
    expect(baseOf(1)).toBe(1);
    expect(baseOf(700)).toBe(133);
  });

  it('knows which numbers are base forms', () => {
    expect(isBase(172)).toBe(true);
    expect(isBase(25)).toBe(false);
    expect(isBase(132)).toBe(true);
  });

  it('counts evolutions', () => {
    expect(evolutionCount(133)).toBe(8);
    expect(evolutionCount(1)).toBe(2);
    expect(evolutionCount(132)).toBe(0);
  });

  it('returns the same line for every member', () => {
    expect(lineOf(3)).toEqual(lineOf(1));
    expect(lineOf(3)).toEqual([1, 2, 3]);
    expect(lineOf(132)).toEqual([132]);
  });
});
