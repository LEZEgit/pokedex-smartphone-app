import { StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '@/shared/components/GlassSurface';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export interface FilterButtonProps {
  count: number;
  onPress: () => void;
}

/** Decorative "sliders" glyph drawn with views (no icon dependency, Principle VI). */
function SlidersIcon({ color }: { color: string }) {
  const knobs = [0.65, 0.3, 0.55];
  return (
    <View style={styles.icon} accessible={false} importantForAccessibility="no-hide-descendants">
      {knobs.map((x, i) => (
        <View key={i} style={styles.track}>
          <View style={[styles.line, { backgroundColor: color }]} />
          <View style={[styles.knob, { left: `${x * 100}%`, borderColor: color }]} />
        </View>
      ))}
    </View>
  );
}

/** Glass filter button with an active-count badge (FR-014a, FR-026). */
export function FilterButton({ count, onPress }: FilterButtonProps) {
  const { colors } = useAppTheme();
  return (
    <PressableScale
      testID="browse-filter-button"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Filters, ${count} active` : 'Filters'}>
      <GlassSurface interactive style={styles.button}>
        <SlidersIcon color={colors.icon} />
      </GlassSurface>
      {count > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.accent }]} pointerEvents="none">
          <Text style={[styles.badgeText, { color: colors.onAccent }]}>{count}</Text>
        </View>
      )}
    </PressableScale>
  );
}

const SIZE = tokens.layout.minTouchTarget;
const BADGE = 18;

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 18, height: 16, justifyContent: 'space-between' },
  track: { height: 4, justifyContent: 'center' },
  line: { height: 2, borderRadius: 1 },
  knob: {
    position: 'absolute',
    width: 6,
    height: 6,
    marginLeft: -3,
    borderRadius: 3,
    borderWidth: 2,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...tokens.typography.caption, lineHeight: BADGE },
});
