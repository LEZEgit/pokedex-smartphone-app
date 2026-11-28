import { StyleSheet, Text, TextInput, View } from 'react-native';

import { GlassSurface } from '@/shared/components/GlassSurface';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
}

/** Decorative magnifier drawn with views (no icon dependency, Principle VI). */
function SearchIcon({ color }: { color: string }) {
  return (
    <View style={styles.icon} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.iconLens, { borderColor: color }]} />
      <View style={[styles.iconHandle, { backgroundColor: color }]} />
    </View>
  );
}

/** Glass search pill (FR-007, FR-008, FR-026; contracts/ui-browse.md). */
export function SearchBar({ value, onChangeText, onClear }: SearchBarProps) {
  const { colors, scheme } = useAppTheme();
  return (
    <GlassSurface style={styles.pill}>
      <SearchIcon color={colors.icon} />
      <TextInput
        testID="browse-search"
        value={value}
        onChangeText={onChangeText}
        placeholder="Search by name or number"
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel="Search Pokémon by name or number"
        accessibilityRole="search"
        autoCorrect={false}
        autoCapitalize="none"
        spellCheck={false}
        returnKeyType="search"
        keyboardAppearance={scheme}
        clearButtonMode="never"
        style={[styles.input, { color: colors.textPrimary }]}
      />
      {value.length > 0 && (
        <PressableScale
          testID="browse-search-clear"
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clear}>
          <Text style={[styles.clearGlyph, { color: colors.icon }]}>✕</Text>
        </PressableScale>
      )}
    </GlassSurface>
  );
}

const ICON = 18;

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: tokens.layout.minTouchTarget,
    borderRadius: tokens.radius.pill,
    paddingLeft: tokens.spacing.md,
  },
  icon: { width: ICON, height: ICON, marginRight: tokens.spacing.sm },
  iconLens: {
    width: ICON * 0.72,
    height: ICON * 0.72,
    borderRadius: ICON,
    borderWidth: 2,
  },
  iconHandle: {
    position: 'absolute',
    width: 2,
    height: ICON * 0.4,
    right: ICON * 0.12,
    bottom: 0,
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }],
  },
  input: {
    flex: 1,
    ...tokens.typography.body,
    paddingVertical: tokens.spacing.sm,
  },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: tokens.layout.minTouchTarget,
    height: tokens.layout.minTouchTarget,
  },
  clearGlyph: tokens.typography.label,
});
