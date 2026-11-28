import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useDexIndex } from '@/data/dex/useDexIndex';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

/**
 * Temporary checkpoint screen for Phase 2 (T041 spike + live data-layer check).
 * Replaced by a re-export of BrowseScreen in T053.
 */
export default function Index() {
  const { colors } = useAppTheme();
  const dex = useDexIndex();
  const status =
    dex.status === 'ready'
      ? `Dex index ready: ${dex.entries.length} Pokémon (first: ${dex.entries[0]?.name})`
      : dex.status === 'error'
        ? `Error: ${dex.error.message}`
        : 'Loading Dex index…';

  return (
    <View style={styles.container}>
      <Text style={[styles.body, { color: colors.textPrimary }]}>{status}</Text>
      <PressableScale
        onPress={() => router.push('/filters')}
        accessibilityRole="button"
        accessibilityLabel="Open filters sheet"
        style={[styles.button, { backgroundColor: colors.accent }]}>
        <Text style={[styles.buttonText, { color: colors.onAccent }]}>Open filters sheet</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: tokens.spacing.xl, gap: tokens.spacing.lg },
  body: { ...tokens.typography.body, textAlign: 'center' },
  button: {
    minHeight: tokens.layout.minTouchTarget,
    paddingHorizontal: tokens.spacing.xl,
    borderRadius: tokens.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: tokens.typography.label,
});
