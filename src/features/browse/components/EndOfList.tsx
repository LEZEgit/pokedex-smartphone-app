import { StyleSheet, Text } from 'react-native';

import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export interface EndOfListProps {
  onPress: () => void;
}

/**
 * Shown after #1025 (US1-4). Understated: the same secondary "End of Pokédex" text, with only the
 * subtle PressableScale feedback; tapping scrolls the grid back to the first card (FR-005, T086).
 * Not a glass control: it sits inside the content.
 */
export function EndOfList({ onPress }: EndOfListProps) {
  const { colors } = useAppTheme();
  return (
    <PressableScale
      testID="browse-end"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="End of Pokédex"
      accessibilityHint="Scrolls back to the top"
      style={styles.container}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>End of Pokédex</Text>
    </PressableScale>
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
  text: tokens.typography.caption,
});
