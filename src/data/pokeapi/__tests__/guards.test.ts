import { speciesListResponse, typeResponse } from '../__fixtures__/generate';
import { idFromUrl, isSpeciesListResponse, isTypeResponse } from '../guards';

describe('idFromUrl', () => {
  it.each([
    ['https://pokeapi.co/api/v2/pokemon-species/25/', 25],
    ['https://pokeapi.co/api/v2/pokemon/10034/', 10034],
    ['https://pokeapi.co/api/v2/pokemon/7', 7],
  ])('%s → %i', (url, id) => {
    expect(idFromUrl(url)).toBe(id);
  });

  it.each(['https://pokeapi.co/api/v2/pokemon/abc/', 'https://pokeapi.co/api/v2/pokemon/', '', '/0/'])(
    'returns null for %p',
    (url) => {
      expect(idFromUrl(url)).toBeNull();
    },
  );
});

describe('isSpeciesListResponse', () => {
  it('accepts a valid response', () => {
    expect(isSpeciesListResponse(speciesListResponse())).toBe(true);
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['missing results', { count: 1 }],
    ['results not an array', { count: 1, results: {} }],
    ['entry missing name', { count: 1, results: [{ url: 'https://x/pokemon-species/1/' }] }],
    ['non-numeric url id', { count: 1, results: [{ name: 'x', url: 'https://x/pokemon-species/abc/' }] }],
  ])('rejects %s', (_label, value) => {
    expect(isSpeciesListResponse(value)).toBe(false);
  });
});

describe('isTypeResponse', () => {
  it('accepts a valid response (ignoring extra fields)', () => {
    expect(isTypeResponse(typeResponse('fire'))).toBe(true);
  });

  it.each<[string, unknown]>([
    ['missing pokemon', { name: 'fire' }],
    ['wrong slot type', { name: 'fire', pokemon: [{ slot: '1', pokemon: { name: 'x', url: 'https://x/pokemon/1/' } }] }],
    ['slot out of range', { name: 'fire', pokemon: [{ slot: 3, pokemon: { name: 'x', url: 'https://x/pokemon/1/' } }] }],
    ['non-numeric url id', { name: 'fire', pokemon: [{ slot: 1, pokemon: { name: 'x', url: 'https://x/pokemon/x/' } }] }],
    ['name not a string', { name: 5, pokemon: [] }],
  ])('rejects %s', (_label, value) => {
    expect(isTypeResponse(value)).toBe(false);
  });
});
