/**
 * Evolution-line lookups over the bundled, generated table (data-model.md `EvolutionLine`,
 * research R15). Pure and synchronous; no network (FR-034).
 */
import { EVOLUTION_LINES } from './evolutions.generated';

const lineByNumber = new Map<number, readonly number[]>();
for (const line of EVOLUTION_LINES) {
  for (const n of line) lineByNumber.set(n, line);
}

/** The whole evolution line containing dex number `n`, base first. A non-evolving Pokémon is `[n]`. */
export function lineOf(n: number): readonly number[] {
  return lineByNumber.get(n) ?? [n];
}

/** The base form of `n`'s line (the first stage, e.g. Pichu for Pikachu). */
export function baseOf(n: number): number {
  return lineOf(n)[0] ?? n;
}

/** True when `n` is the first stage of its line (including Pokémon that do not evolve). */
export function isBase(n: number): boolean {
  return baseOf(n) === n;
}

/** How many other members `n`'s line has (0 for Pokémon that do not evolve). */
export function evolutionCount(n: number): number {
  return lineOf(n).length - 1;
}
