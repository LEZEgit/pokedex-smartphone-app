import { GENERATIONS, generationOf } from '../generations';
import { MAX_DEX_NUMBER } from '../types';

describe('GENERATIONS', () => {
  it('has generations 1..9 in order', () => {
    expect(GENERATIONS.map((g) => g.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('is contiguous and covers exactly 1..MAX_DEX_NUMBER', () => {
    expect(GENERATIONS[0]?.first).toBe(1);
    expect(GENERATIONS[GENERATIONS.length - 1]?.last).toBe(MAX_DEX_NUMBER);
    for (let i = 1; i < GENERATIONS.length; i++) {
      expect(GENERATIONS[i]?.first).toBe((GENERATIONS[i - 1]?.last ?? 0) + 1);
    }
  });
});

describe('generationOf', () => {
  it.each([
    [1, 1],
    [151, 1],
    [152, 2],
    [386, 3],
    [387, 4],
    [905, 8],
    [906, 9],
    [1025, 9],
  ])('dex #%i is generation %i', (n, gen) => {
    expect(generationOf(n)).toBe(gen);
  });

  it.each([0, -1, 1026, 1.5])('throws for out-of-range %p', (n) => {
    expect(() => generationOf(n)).toThrow();
  });
});
