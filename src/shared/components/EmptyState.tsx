import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

export interface EmptyStateProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
  testID?: string;
  actionTestID?: string;
}

/** "Nothing matched" with a single recovery action (FR-019, SC-006). */
export function EmptyState({ message, actionLabel, onAction, testID, actionTestID }: EmptyStateProps) {
  const { colors } = useAppTheme();
  return (
    <View testID={testID} style={styles.container}>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      <PressableScale
        testID={actionTestID}
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}>
        <GlassSurface interactive style={styles.button}>
          <Text style={[styles.buttonText, { color: colors.textPrimary }]}>{actionLabel}</Text>
        </GlassSurface>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: tokens.spacing.xxl,
    paddingHorizontal: tokens.spacing.xl,
    gap: tokens.spacing.lg,
  },
  message: { ...tokens.typography.body, textAlign: 'center' },
  button: {
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.xl,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: tokens.typography.label,
});
