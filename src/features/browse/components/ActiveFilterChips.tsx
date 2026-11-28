import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { getGeneration } from '@/data/dex/generations';
import { GlassSurface } from '@/shared/components/GlassSurface';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { typeLabel } from '../logic/labels';
import { useBrowseQuery } from '../state/BrowseQueryContext';

function Chip({ testID, label, text, dotColor, onPress }: {
  testID: string;
  label: string;
  text: string;
  dotColor?: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <PressableScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <GlassSurface interactive style={styles.chip}>
        {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
        <Text style={[styles.text, { color: colors.textPrimary }]}>{text}</Text>
      </GlassSurface>
    </PressableScale>
  );
}

/** Removable glass chips for the active filters, plus "Clear all" (FR-014, FR-026). */
export function ActiveFilterChips() {
  const { typeColors } = useAppTheme();
  const { query, activeFilterCount, removeType, setGeneration, clearFilters } = useBrowseQuery();
  if (activeFilterCount === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}>
      {query.types.map((type) => (
        <Chip
          key={type}
          testID={`active-filter-type-${type}`}
          label={`Remove ${typeLabel(type)} filter`}
          text={`${typeLabel(type)}  ✕`}
          dotColor={typeColors[type].base}
          onPress={() => removeType(type)}
        />
      ))}
      {query.generation !== null && (
        <Chip
          testID={`active-filter-gen-${query.generation}`}
          label={`Remove Generation ${getGeneration(query.generation).label} filter`}
          text={`Gen ${getGeneration(query.generation).label}  ✕`}
          onPress={() => setGeneration(null)}
        />
      )}
      <Chip testID="active-filters-clear" label="Clear all filters" text="Clear all" onPress={clearFilters} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: tokens.spacing.sm, paddingTop: tokens.spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.xs,
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.pill,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: tokens.typography.label,
});
