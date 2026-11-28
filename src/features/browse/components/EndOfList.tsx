import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

/** Shown after #1025 (US1-4). */
export function EndOfList() {
  const { colors } = useAppTheme();
  return (
    <View testID="browse-end" accessible accessibilityLabel="End of Pokédex" style={styles.container}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>End of Pokédex</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: tokens.spacing.xl },
  text: tokens.typography.caption,
});
