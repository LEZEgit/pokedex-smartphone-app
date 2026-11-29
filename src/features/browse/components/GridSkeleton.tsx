import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Skeleton } from '@/shared/components/Skeleton';
import { tokens } from '@/theme/tokens';

import { columnsForWidth } from '../logic/columns';

/** A screenful of card-sized placeholders using the real grid math, so nothing shifts (FR-015). */
export function GridSkeleton({ topInset = 0 }: { topInset?: number }) {
  const { width, height } = useWindowDimensions();
  const columns = columnsForWidth(width);
  const { cardHeight, gridGap } = tokens.layout;
  const rows = Math.ceil(height / (cardHeight + gridGap));
  const cells = Array.from({ length: rows * columns }, (_, i) => i);

  return (
    <View
      testID="browse-skeleton"
      accessible
      accessibilityLabel="Loading Pokémon"
      accessibilityState={{ busy: true }}
      style={[styles.container, { paddingTop: styles.container.paddingVertical + topInset }]}>
      {cells.map((i) => (
        <View key={i} style={[styles.cell, { width: `${100 / columns}%` }]}>
          <Skeleton style={styles.card} />
        </View>
      ))}
    </View>
  );
}

const half = tokens.layout.gridGap / 2;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: tokens.layout.gridPadding - half,
    paddingVertical: tokens.layout.gridPadding - half,
    overflow: 'hidden',
    flex: 1,
  },
  cell: { padding: half },
  card: { height: tokens.layout.cardHeight, borderRadius: tokens.radius.card },
});
