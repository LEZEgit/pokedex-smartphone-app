const ARTWORK_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

/** Official artwork URL (contracts/pokeapi-consumed.md §3). */
export function artworkUrl(dexNumber: number): string {
  return `${ARTWORK_BASE}/${dexNumber}.png`;
}
