/**
 * An artwork load that neither succeeds nor fails within this time is treated as failed
 * (FR-018). Needed because React Native's Android HTTP client has no timeouts (research R7).
 */
export const ARTWORK_LOAD_TIMEOUT_MS = 15_000;

const ARTWORK_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

/** Official artwork URL (contracts/pokeapi-consumed.md §3). */
export function artworkUrl(dexNumber: number): string {
  return `${ARTWORK_BASE}/${dexNumber}.png`;
}

/** Image source with an explicit disk-cache key (stable even if the URL scheme ever changes). */
export function artworkSource(dexNumber: number): { uri: string; cacheKey: string } {
  return { uri: artworkUrl(dexNumber), cacheKey: `official-artwork-${dexNumber}` };
}
