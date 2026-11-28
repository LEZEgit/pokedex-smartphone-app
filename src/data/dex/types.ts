/**
 * Domain types for the Dex index. Canonical rules: specs/001-pokemon-browse/data-model.md.
 * Raw PokéAPI shapes never leak past src/data/.
 */

/** data-model.md `TypeName`: the 18 canonical types (stellar/unknown/shadow excluded). */
export const TYPE_NAMES = [
  'bug',
  'dark',
  'dragon',
  'electric',
  'fairy',
  'fighting',
  'fire',
  'flying',
  'ghost',
  'grass',
  'ground',
  'ice',
  'normal',
  'poison',
  'psychic',
  'rock',
  'steel',
  'water',
] as const;

export type TypeName = (typeof TYPE_NAMES)[number];

export function isTypeName(value: string): value is TypeName {
  return (TYPE_NAMES as readonly string[]).includes(value);
}

/** data-model.md `GenerationId`. */
export type GenerationId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** data-model.md `Generation`. */
export interface Generation {
  id: GenerationId;
  /** Roman numeral shown in the UI, e.g. "III". */
  label: string;
  region: string;
  /** First dex number, inclusive. */
  first: number;
  /** Last dex number, inclusive. */
  last: number;
}

/** data-model.md `DexEntry.types`: 1 or 2 types, primary first. */
export type DexTypes = readonly [TypeName] | readonly [TypeName, TypeName];

/** data-model.md `DexEntry` (spec: "Pokémon (summary)"). */
export interface DexEntry {
  /** 1–1025, unique identity key. */
  number: number;
  /** API species slug, e.g. "mr-mime". */
  slug: string;
  /** Display name, e.g. "Mr. Mime". */
  name: string;
  types: DexTypes;
  generation: GenerationId;
  /** normalize(name), used for search. */
  searchKey: string;
}

/** Highest dex number in scope (spec FR-001). */
export const MAX_DEX_NUMBER = 1025;

/** Bump when the persisted DexIndex shape changes; old caches are then discarded. */
export const INDEX_SCHEMA_VERSION = 1;

/** data-model.md `DexIndex`. */
export interface DexIndex {
  schemaVersion: number;
  /** ISO timestamp, diagnostics only. */
  fetchedAt: string;
  /** Exactly MAX_DEX_NUMBER entries, sorted by number, no gaps. */
  entries: readonly DexEntry[];
}
