import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

/**
 * T041 spike placeholder: proves the native form sheet opens and dismisses (swipe down,
 * tap outside, button) on Android and iOS. Replaced by the real FilterSheet in T072.
 */
export default function FiltersSheet() {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Filters (spike)</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Try: swipe down, tap the dimmed area above, or press the button.
      </Text>
      <PressableScale
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Close filters"
        style={[styles.button, { backgroundColor: colors.accent }]}>
        <Text style={[styles.buttonText, { color: colors.onAccent }]}>Close</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: tokens.spacing.xl, gap: tokens.spacing.md },
  title: tokens.typography.title,
  body: tokens.typography.body,
  button: {
    minHeight: tokens.layout.minTouchTarget,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: tokens.typography.label,
});
