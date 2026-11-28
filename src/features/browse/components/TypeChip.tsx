import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TypeName } from '@/data/dex/types';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export function typeLabel(type: TypeName): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/** Type name as text on the type's chip color: color is never the only indicator (FR-003). */
export const TypeChip = memo(function TypeChip({ type }: { type: TypeName }) {
  const { typeColors } = useAppTheme();
  const c = typeColors[type];
  return (
    <View testID={`type-chip-${type}`} style={[styles.chip, { backgroundColor: c.chipBackground }]}>
      <Text style={[styles.label, { color: c.chipText }]}>{typeLabel(type)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xxs,
    borderRadius: tokens.radius.pill,
  },
  label: tokens.typography.caption,
});
