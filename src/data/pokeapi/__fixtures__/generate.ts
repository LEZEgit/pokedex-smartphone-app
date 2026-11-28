/**
 * Deterministic fake PokéAPI responses for tests (T025). Shapes follow
 * specs/001-pokemon-browse/contracts/pokeapi-consumed.md §1–2, including fields we must ignore.
 * Generated in memory instead of committing ~1 MB of JSON.
 */
import { MAX_DEX_NUMBER, TYPE_NAMES, type TypeName } from '@/data/dex/types';

const API = 'https://pokeapi.co/api/v2';

/** Real names/types for the dex numbers our tests reason about; everything else is synthetic. */
export const KNOWN: Readonly<Record<number, { slug: string; types: readonly TypeName[] }>> = {
  1: { slug: 'bulbasaur', types: ['grass', 'poison'] },
  4: { slug: 'charmander', types: ['fire'] },
  5: { slug: 'charmeleon', types: ['fire'] },
  6: { slug: 'charizard', types: ['fire', 'flying'] },
  25: { slug: 'pikachu', types: ['electric'] },
  29: { slug: 'nidoran-f', types: ['poison'] },
  32: { slug: 'nidoran-m', types: ['poison'] },
  83: { slug: 'farfetchd', types: ['normal', 'flying'] },
  122: { slug: 'mr-mime', types: ['psychic', 'fairy'] },
  146: { slug: 'moltres', types: ['fire', 'flying'] },
  /** Synthetic reversed slot order (flying first) to prove AND filtering ignores slot order. */
  200: { slug: 'species-200', types: ['flying', 'fire'] },
  663: { slug: 'talonflame', types: ['fire', 'flying'] },
  669: { slug: 'flabebe', types: ['fairy'] },
  772: { slug: 'type-null', types: ['normal'] },
  1025: { slug: 'pecharunt', types: ['poison', 'ghost'] },
};

/** Alternate forms (id > 1025) that must be dropped by the index build. */
export const FORM_ENTRIES: readonly { id: number; slug: string; type: TypeName; slot: 1 | 2 }[] = [
  { id: 10034, slug: 'charizard-mega-x', type: 'fire', slot: 1 },
  { id: 10091, slug: 'rattata-alola', type: 'dark', slot: 1 },
];

/** Synthetic types for non-KNOWN numbers: every 3rd species is dual-typed. Never fire/flying. */
function syntheticTypes(n: number): readonly TypeName[] {
  const pool = TYPE_NAMES.filter((t) => t !== 'fire' && t !== 'flying');
  const first = pool[n % pool.length] as TypeName;
  const second = pool[(n * 7 + 3) % pool.length] as TypeName;
  return n % 3 === 0 && second !== first ? [first, second] : [first];
}

export function fixtureSpecies(n: number): { slug: string; types: readonly TypeName[] } {
  return KNOWN[n] ?? { slug: `species-${n}`, types: syntheticTypes(n) };
}

export function speciesListResponse(): unknown {
  const results = [];
  for (let n = 1; n <= MAX_DEX_NUMBER; n++) {
    results.push({ name: fixtureSpecies(n).slug, url: `${API}/pokemon-species/${n}/` });
  }
  return { count: MAX_DEX_NUMBER, next: null, previous: null, results };
}

export function typeResponse(type: TypeName): unknown {
  const pokemon: { slot: number; pokemon: { name: string; url: string } }[] = [];
  for (let n = 1; n <= MAX_DEX_NUMBER; n++) {
    const s = fixtureSpecies(n);
    const idx = s.types.indexOf(type);
    if (idx >= 0) pokemon.push({ slot: idx + 1, pokemon: { name: s.slug, url: `${API}/pokemon/${n}/` } });
  }
  for (const f of FORM_ENTRIES) {
    if (f.type === type) pokemon.push({ slot: f.slot, pokemon: { name: f.slug, url: `${API}/pokemon/${f.id}/` } });
  }
  // Extra fields the real API returns; the app must ignore them.
  return { id: TYPE_NAMES.indexOf(type) + 1, name: type, damage_relations: {}, moves: [], pokemon };
}
