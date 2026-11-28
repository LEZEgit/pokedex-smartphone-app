/**
 * Narrow untrusted PokéAPI JSON (`unknown`) to the raw shapes we rely on
 * (contracts/pokeapi-consumed.md §1–2, research R13). Extra fields are ignored.
 */
export interface RawNamedResource {
  name: string;
  url: string;
}

export interface RawSpeciesList {
  count: number;
  results: RawNamedResource[];
}

export interface RawTypeSlot {
  slot: 1 | 2;
  pokemon: RawNamedResource;
}

export interface RawTypeResponse {
  name: string;
  pokemon: RawTypeSlot[];
}

const ID_AT_END = /\/(\d+)\/?$/;

/** Trailing numeric id of a PokéAPI resource URL, or null. */
export function idFromUrl(url: string): number | null {
  const m = ID_AT_END.exec(url);
  if (!m || m[1] === undefined) return null;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNamedResource(v: unknown): v is RawNamedResource {
  return (
    isRecord(v) && typeof v.name === 'string' && typeof v.url === 'string' && idFromUrl(v.url) !== null
  );
}

export function isSpeciesListResponse(v: unknown): v is RawSpeciesList {
  return (
    isRecord(v) &&
    typeof v.count === 'number' &&
    Array.isArray(v.results) &&
    v.results.every(isNamedResource)
  );
}

function isTypeSlot(v: unknown): v is RawTypeSlot {
  return isRecord(v) && (v.slot === 1 || v.slot === 2) && isNamedResource(v.pokemon);
}

export function isTypeResponse(v: unknown): v is RawTypeResponse {
  return isRecord(v) && typeof v.name === 'string' && Array.isArray(v.pokemon) && v.pokemon.every(isTypeSlot);
}
