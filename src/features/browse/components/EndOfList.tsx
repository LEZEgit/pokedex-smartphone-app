import { Pressable, StyleSheet, Text } from 'react-native';

import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export interface EndOfListProps {
  onPress: () => void;
}

/**
 * Shown after #1025 (US1-4). An understated button: plain secondary text that scrolls the grid
 * back to the first card (FR-005, T086). Not a glass control: it sits inside the content.
 */
export function EndOfList({ onPress }: EndOfListProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      testID="browse-end"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="End of Pokédex"
      accessibilityHint="Scrolls back to the top"
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>End of Pokédex · Back to top ↑</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    minHeight: tokens.layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: tokens.spacing.lg,
    marginVertical: tokens.spacing.md,
  },
  pressed: { opacity: 0.6 },
  text: tokens.typography.caption,
});
