import type { Generation, GenerationId } from './types';

/** data-model.md `Generation` ranges (research R5): fixed historical facts. */
export const GENERATIONS: readonly Generation[] = [
  { id: 1, label: 'I', region: 'Kanto', first: 1, last: 151 },
  { id: 2, label: 'II', region: 'Johto', first: 152, last: 251 },
  { id: 3, label: 'III', region: 'Hoenn', first: 252, last: 386 },
  { id: 4, label: 'IV', region: 'Sinnoh', first: 387, last: 493 },
  { id: 5, label: 'V', region: 'Unova', first: 494, last: 649 },
  { id: 6, label: 'VI', region: 'Kalos', first: 650, last: 721 },
  { id: 7, label: 'VII', region: 'Alola', first: 722, last: 809 },
  { id: 8, label: 'VIII', region: 'Galar', first: 810, last: 905 },
  { id: 9, label: 'IX', region: 'Paldea', first: 906, last: 1025 },
];

export function generationOf(dexNumber: number): GenerationId {
  if (Number.isInteger(dexNumber)) {
    for (const g of GENERATIONS) {
      if (dexNumber >= g.first && dexNumber <= g.last) return g.id;
    }
  }
  throw new RangeError(`Dex number out of range: ${dexNumber}`);
}

export function getGeneration(id: GenerationId): Generation {
  const g = GENERATIONS.find((x) => x.id === id);
  if (!g) throw new RangeError(`Unknown generation: ${id}`);
  return g;
}
