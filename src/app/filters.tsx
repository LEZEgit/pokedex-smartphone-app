import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FilterSheet } from '@/features/browse/components/FilterSheet';
import { GlassSurface, useGlassMode } from '@/shared/components/GlassSurface';
import { tokens } from '@/theme/tokens';

/**
 * `/filters`: native form sheet over the browse screen (research R9). On iOS 26+ the system sheet
 * itself is Liquid Glass (the route's content background is transparent); elsewhere the shared
 * glass surface draws the frosted (or, with Reduce Transparency, opaque) background (FR-026).
 */
export default function FiltersRoute() {
  const mode = useGlassMode();
  const sheet = <FilterSheet onClose={() => router.back()} />;
  if (mode === 'native') return <View style={styles.fill}>{sheet}</View>;
  return (
    <GlassSurface variant="panel" style={[styles.fill, styles.frostedSheet]}>
      {sheet}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  frostedSheet: {
    borderWidth: 0,
    borderTopLeftRadius: tokens.radius.lg,
    borderTopRightRadius: tokens.radius.lg,
  },
});
