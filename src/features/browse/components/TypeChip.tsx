import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TypeName } from '@/data/dex/types';
import { scaledText } from '@/theme/scaled';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { typeLabel } from '../logic/labels';

export { typeLabel };

/** Type name as text on the type's chip color: color is never the only indicator (FR-003). */
export const TypeChip = memo(function TypeChip({ type, size = 1 }: { type: TypeName; size?: number }) {
  const { typeColors } = useAppTheme();
  const c = typeColors[type];
  const styles = useMemo(() => sizedStyles(size), [size]);
  return (
    <View testID={`type-chip-${type}`} style={[styles.chip, { backgroundColor: c.chipBackground }]}>
      <Text style={[styles.label, { color: c.chipText }]}>{typeLabel(type)}</Text>
    </View>
  );
});

/** Chip styles at `size` × normal (the evolution stack renders larger cards, FR-032). */
function sizedStyles(size: number) {
  return StyleSheet.create({
    chip: {
      paddingHorizontal: tokens.spacing.sm * size,
      paddingVertical: tokens.spacing.xxs * size,
      borderRadius: tokens.radius.pill,
    },
    label: scaledText(tokens.typography.caption, size),
  });
}
