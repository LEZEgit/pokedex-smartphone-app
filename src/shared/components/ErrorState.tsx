import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { PressableScale } from './PressableScale';

export interface ErrorStateProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry: () => void;
  testID?: string;
  retryTestID?: string;
}

/** Full-screen, plain-language error with a one-tap Retry (FR-017, SC-006). */
export function ErrorState({
  title,
  message,
  retryLabel = 'Retry',
  onRetry,
  testID,
  retryTestID,
}: ErrorStateProps) {
  const { colors } = useAppTheme();
  return (
    <View testID={testID} style={styles.container} accessibilityRole="alert">
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      <PressableScale
        testID={retryTestID}
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={retryLabel}
        style={[styles.button, { backgroundColor: colors.accent }]}>
        <Text style={[styles.buttonText, { color: colors.onAccent }]}>{retryLabel}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: tokens.spacing.xl,
    gap: tokens.spacing.md,
  },
  title: { ...tokens.typography.title, textAlign: 'center' },
  message: { ...tokens.typography.body, textAlign: 'center' },
  button: {
    marginTop: tokens.spacing.sm,
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.xl,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: tokens.typography.label,
});
