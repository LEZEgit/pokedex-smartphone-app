import { artworkSource, artworkUrl } from '../artwork';
import { formatDexNumber } from '../format';

describe('formatDexNumber', () => {
  it.each([
    [1, '#0001'],
    [25, '#0025'],
    [151, '#0151'],
    [1025, '#1025'],
  ])('%i → %s', (n, expected) => {
    expect(formatDexNumber(n)).toBe(expected);
  });
});

describe('artworkUrl', () => {
  it('points at the PokeAPI official-artwork sprite for the dex number', () => {
    expect(artworkUrl(25)).toBe(
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    );
  });
});

describe('artworkSource', () => {
  it('uses a stable disk-cache key per Pokémon', () => {
    expect(artworkSource(25)).toEqual({ uri: artworkUrl(25), cacheKey: 'official-artwork-25' });
  });
});
