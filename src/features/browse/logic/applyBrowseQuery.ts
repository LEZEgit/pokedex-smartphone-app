import { isBase } from '@/data/dex/evolutions';
import { normalize } from '@/data/dex/normalize';
import type { DexEntry, GenerationId, TypeName } from '@/data/dex/types';

/** data-model.md `BrowseQuery`. Session-only UI state. */
export interface BrowseQuery {
  /** Raw user input. Whitespace-only counts as empty. */
  text: string;
  /** 0–2 unique types, AND-combined (FR-011). */
  types: readonly TypeName[];
  /** `null` = all generations (FR-012). */
  generation: GenerationId | null;
  /** data-model.md `BrowseQuery.baseOnly`: "Base forms only" switch (FR-028). Not a filter chip. */
  baseOnly: boolean;
}

export const EMPTY_QUERY: BrowseQuery = { text: '', types: [], generation: null, baseOnly: false };

export type ParsedSearch =
  | { kind: 'none' }
  | { kind: 'number'; value: number }
  | { kind: 'name'; key: string };

const DEX_NUMBER = /^#?(\d+)$/;

/** Interpret search text (data-model.md "applyBrowseQuery" rule 1, research R4). */
export function parseSearch(text: string): ParsedSearch {
  const trimmed = text.trim();
  const numeric = DEX_NUMBER.exec(trimmed);
  if (numeric?.[1] !== undefined) return { kind: 'number', value: Number.parseInt(numeric[1], 10) };
  const key = normalize(trimmed);
  return key === '' ? { kind: 'none' } : { kind: 'name', key };
}

/** True when any search text, filter or the base-forms switch narrows the grid. */
export function isQueryActive(query: BrowseQuery): boolean {
  return (
    parseSearch(query.text).kind !== 'none' ||
    query.types.length > 0 ||
    query.generation !== null ||
    query.baseOnly
  );
}

/**
 * Pure filter over the Dex index (FR-007–FR-013, FR-029). An entry is kept when it matches the
 * search (rule 1), has every selected type in either slot (rule 2), is in the selected generation
 * (rule 3), and is a base form when "Base forms only" is on (rule 4). Keeps dex order. Returns the
 * input array unchanged when nothing is active.
 */
export function applyBrowseQuery(entries: readonly DexEntry[], query: BrowseQuery): readonly DexEntry[] {
  if (!isQueryActive(query)) return entries;
  const search = parseSearch(query.text);
  const { types, generation, baseOnly } = query;
  return entries.filter(
    (e) =>
      (search.kind === 'none' ||
        (search.kind === 'number' ? e.number === search.value : e.searchKey.includes(search.key))) &&
      types.every((t) => e.types.includes(t)) &&
      (generation === null || e.generation === generation) &&
      (!baseOnly || isBase(e.number)),
  );
}
