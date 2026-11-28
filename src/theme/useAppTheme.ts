import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import type { TypeName } from '@/data/dex/types';

import { palettes, type ColorScheme, type Palette } from './palette';
import { tokens, type Tokens } from './tokens';
import { typeColors, type TypeColorSet } from './typeColors';

export interface AppTheme {
  scheme: ColorScheme;
  colors: Palette;
  tokens: Tokens;
  typeColors: Record<TypeName, TypeColorSet>;
}

/** Follows the system light/dark setting live, with no in-app override (FR-023). */
export function useAppTheme(): AppTheme {
  const system = useColorScheme();
  const scheme: ColorScheme = system === 'dark' ? 'dark' : 'light';
  return useMemo(
    () => ({ scheme, colors: palettes[scheme], tokens, typeColors: typeColors[scheme] }),
    [scheme],
  );
}
