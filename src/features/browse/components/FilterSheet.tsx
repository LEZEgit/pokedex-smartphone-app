import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GENERATIONS } from '@/data/dex/generations';
import { TYPE_NAMES, type GenerationId, type TypeName } from '@/data/dex/types';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { useVisiblePokemon } from '../hooks/useVisiblePokemon';
import { generationLongLabel, typeLabel } from '../logic/labels';
import { useBrowseQuery } from '../state/BrowseQueryContext';

export interface FilterSheetProps {
  onClose: () => void;
}

function TypeToggle({ type, selected, disabled, onPress }: {
  type: TypeName;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors, typeColors } = useAppTheme();
  const c = typeColors[type];
  return (
    <PressableScale
      testID={`filter-type-${type}`}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={typeLabel(type)}
      accessibilityState={{ checked: selected, disabled }}
      style={[
        styles.toggle,
        selected
          ? { backgroundColor: c.chipBackground, borderColor: c.chipBackground }
          : { borderColor: colors.border },
        disabled && styles.disabled,
      ]}>
      <View style={[styles.dot, { backgroundColor: selected ? c.chipText : c.base }]} />
      <Text style={[styles.toggleText, { color: selected ? c.chipText : colors.textPrimary }]}>
        {selected ? `✓ ${typeLabel(type)}` : typeLabel(type)}
      </Text>
    </PressableScale>
  );
}

function GenerationOption({ id, checked, onPress }: {
  id: GenerationId | null;
  checked: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const generation = id === null ? null : GENERATIONS.find((g) => g.id === id);
  const shortLabel = generation ? `${generation.label} · ${generation.region}` : 'All';
  return (
    <PressableScale
      testID={`filter-gen-${id ?? 'all'}`}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={id === null ? 'All generations' : generationLongLabel(id)}
      accessibilityState={{ checked }}
      style={[
        styles.toggle,
        checked ? { backgroundColor: colors.accent, borderColor: colors.accent } : { borderColor: colors.border },
      ]}>
      <Text style={[styles.toggleText, { color: checked ? colors.onAccent : colors.textPrimary }]}>{shortLabel}</Text>
    </PressableScale>
  );
}

/**
 * Filter sheet content (FR-011, FR-012, FR-014a, US3-3, US3-7). Selections apply immediately; the
 * grid behind updates live and the footer shows the live match count. The sheet background is
 * glass (provided by the route); controls inside are solid, so glass is never stacked on glass.
 */
export function FilterSheet({ onClose }: FilterSheetProps) {
  const { colors } = useAppTheme();
  const { query, canAddType, activeFilterCount, toggleType, setGeneration, clearFilters } = useBrowseQuery();
  const visible = useVisiblePokemon();
  const count = visible.status === 'ready' ? visible.items.length : 0;

  return (
    <>
      {/* Fixed header block + ScrollView as direct siblings (returned as a fragment, no wrapper):
          - the live count and "Show results" stay visible at any detent (the sheet bottom is
            off-screen at 60%) and never overlap the scrolling options;
          - on iOS, react-native-screens lays a sheet's ScrollView out below a header only in this
            exact shape (header first, `collapsable={false}`, ScrollView second); see research R14. */}
      <View collapsable={false} style={[styles.headerBlock, { borderBottomColor: colors.border }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
            Filters
          </Text>
          <PressableScale
            testID="filter-show-results"
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={`Show ${count} ${count === 1 ? 'result' : 'results'}`}
            style={[styles.show, { backgroundColor: colors.accent }]}>
            <Text style={[styles.showText, { color: colors.onAccent }]}>
              Show {count} {count === 1 ? 'result' : 'results'}
            </Text>
          </PressableScale>
        </View>
        <View style={styles.subheader}>
          <Text
            testID="filter-result-count"
            accessibilityLiveRegion="polite"
            style={[styles.count, { color: colors.textSecondary }]}>
            {count} Pokémon match
          </Text>
          {activeFilterCount > 0 && (
            <Pressable
              testID="filter-reset"
              onPress={clearFilters}
              accessibilityRole="button"
              accessibilityLabel="Reset filters"
              style={styles.reset}>
              <Text style={[styles.resetText, { color: colors.textPrimary }]}>Reset</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={[styles.section, styles.firstSection, { color: colors.textPrimary }]}>Types</Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>Pick up to two; both must match.</Text>
        <View style={styles.wrap}>
          {TYPE_NAMES.map((type) => {
            const selected = query.types.includes(type);
            return (
              <TypeToggle
                key={type}
                type={type}
                selected={selected}
                disabled={!selected && !canAddType}
                onPress={() => toggleType(type)}
              />
            );
          })}
        </View>
        {!canAddType && (
          <Text testID="filter-type-limit" style={[styles.hint, { color: colors.textSecondary }]}>
            Up to two types can be combined
          </Text>
        )}

        <Text style={[styles.section, { color: colors.textPrimary }]}>Generation</Text>
        <View style={styles.wrap}>
          <GenerationOption id={null} checked={query.generation === null} onPress={() => setGeneration(null)} />
          {GENERATIONS.map((g) => (
            <GenerationOption
              key={g.id}
              id={g.id}
              checked={query.generation === g.id}
              onPress={() => setGeneration(g.id)}
            />
          ))}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    paddingHorizontal: tokens.spacing.xl,
    paddingTop: tokens.spacing.xl,
    paddingBottom: tokens.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scroll: { flex: 1 },
  content: { padding: tokens.spacing.xl, paddingTop: tokens.spacing.sm, gap: tokens.spacing.sm },
  firstSection: { marginTop: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.spacing.md },
  subheader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: tokens.layout.minTouchTarget,
  },
  title: tokens.typography.heading,
  reset: {
    minHeight: tokens.layout.minTouchTarget,
    minWidth: tokens.layout.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  resetText: tokens.typography.label,
  section: { ...tokens.typography.title, marginTop: tokens.spacing.md },
  hint: tokens.typography.caption,
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.sm },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.xs,
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  disabled: { opacity: 0.4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  toggleText: tokens.typography.label,
  count: tokens.typography.body,
  show: {
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.xl,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showText: tokens.typography.label,
});
