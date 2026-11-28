import { normalize } from '@/data/dex/normalize';
import type { DexEntry } from '@/data/dex/types';

/** data-model.md `BrowseQuery` (US2: search text; US3 adds types and generation). */
export interface BrowseQuery {
  /** Raw user input. Whitespace-only counts as empty. */
  text: string;
}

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

/**
 * Pure filter over the Dex index (FR-007–FR-009, FR-013). Keeps dex order. Returns the input
 * array unchanged when nothing is active, so memoized consumers do not re-render.
 */
export function applyBrowseQuery(entries: readonly DexEntry[], query: BrowseQuery): readonly DexEntry[] {
  const search = parseSearch(query.text);
  if (search.kind === 'none') return entries;
  if (search.kind === 'number') return entries.filter((e) => e.number === search.value);
  return entries.filter((e) => e.searchKey.includes(search.key));
}
