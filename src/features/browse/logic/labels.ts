import { getGeneration } from '@/data/dex/generations';
import type { GenerationId, TypeName } from '@/data/dex/types';

import { parseSearch, type BrowseQuery } from './applyBrowseQuery';

/** "fire" → "Fire". */
export function typeLabel(type: TypeName): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/** 3 → "Generation III – Hoenn" (accessibility label, contracts/ui-browse.md). */
export function generationLongLabel(id: GenerationId): string {
  const g = getGeneration(id);
  return `Generation ${g.label} – ${g.region}`;
}

/** Human description of what is narrowing the grid, for the empty state (FR-019). */
export function describeQuery(query: BrowseQuery): string {
  const parts: string[] = [];
  if (parseSearch(query.text).kind !== 'none') parts.push(`“${query.text.trim()}”`);
  if (query.types.length > 0) parts.push(`${query.types.map(typeLabel).join(' + ')} type`);
  if (query.generation !== null) parts.push(`Generation ${getGeneration(query.generation).label}`);
  const described = parts.join(', ');
  // US4-9: say that the switch is on, since it can be why nothing matches.
  return query.baseOnly ? `${described} with Base forms only on` : described;
}
