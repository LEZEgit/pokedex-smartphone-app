import type { TypeName } from '@/data/dex/types';
import { TYPE_NAMES } from '@/data/dex/types';

import { shiftUntilContrast } from './contrast';
import { palettes, type ColorScheme } from './palette';

/** WCAG AA for normal text (constitution Principle II). */
export const MIN_TEXT_CONTRAST = 4.5;

/** Signature base color per type: defined once, reused everywhere (constitution Principle I). */
export const TYPE_BASE_COLORS: Record<TypeName, string> = {
  bug: '#A6B91A',
  dark: '#705746',
  dragon: '#6F35FC',
  electric: '#F7D02C',
  fairy: '#D685AD',
  fighting: '#C22E28',
  fire: '#EE8130',
  flying: '#A98FF3',
  ghost: '#735797',
  grass: '#7AC74C',
  ground: '#E2BF65',
  ice: '#96D9D6',
  normal: '#A8A77A',
  poison: '#A33EA1',
  psychic: '#F95587',
  rock: '#B6A136',
  steel: '#B7B7CE',
  water: '#6390F0',
};

export interface TypeColorSet {
  base: string;
  /** Card background tinted by the primary type. */
  cardTint: string;
  /** Text drawn directly on `cardTint`. */
  onCardText: string;
  chipBackground: string;
  chipText: string;
}

const CHIP_TEXT = '#FFFFFF';

function derive(scheme: ColorScheme, base: string): TypeColorSet {
  const p = palettes[scheme];
  const onCardText = p.textPrimary;
  const cardTint =
    scheme === 'light'
      ? // Light: a soft pastel of the type color under dark text.
        shiftUntilContrast(base, '#FFFFFF', onCardText, MIN_TEXT_CONTRAST, 0.7)
      : // Dark: a deep, muted type color under light text.
        shiftUntilContrast(base, p.surface, onCardText, MIN_TEXT_CONTRAST, 0.6);
  // Chips: the type color darkened just enough for white text.
  const chipBackground = shiftUntilContrast(base, '#000000', CHIP_TEXT, MIN_TEXT_CONTRAST, 0);
  return { base, cardTint, onCardText, chipBackground, chipText: CHIP_TEXT };
}

function buildScheme(scheme: ColorScheme): Record<TypeName, TypeColorSet> {
  const out = {} as Record<TypeName, TypeColorSet>;
  for (const type of TYPE_NAMES) out[type] = derive(scheme, TYPE_BASE_COLORS[type]);
  return out;
}

/** Derived once at module load; deterministic. */
export const typeColors: Record<ColorScheme, Record<TypeName, TypeColorSet>> = {
  light: buildScheme('light'),
  dark: buildScheme('dark'),
};
