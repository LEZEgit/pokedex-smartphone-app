import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, type ReactElement, type Ref } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { DexEntry } from '@/data/dex/types';
import { tokens } from '@/theme/tokens';

import { columnsForWidth } from '../logic/columns';

import { EndOfList } from './EndOfList';
import { PokemonCard } from './PokemonCard';

export interface PokemonGridProps {
  items: readonly DexEntry[];
  /** Rendered in place of the grid rows when `items` is empty (e.g. the empty state). */
  ListEmptyComponent?: ReactElement | null;
  ref?: Ref<FlashListRef<DexEntry>>;
}

const keyExtractor = (item: DexEntry) => String(item.number);

const renderItem: ListRenderItem<DexEntry> = ({ item }) => (
  <View style={styles.cell}>
    <PokemonCard entry={item} />
  </View>
);

/**
 * Recycling grid for 120fps scrolling (research R8, FR-001, FR-004, FR-022).
 * Fixed-height cells, stable keys, module-level render callbacks (no per-render closures).
 */
export function PokemonGrid({ items, ListEmptyComponent, ref }: PokemonGridProps) {
  const { width } = useWindowDimensions();
  const numColumns = columnsForWidth(width);
  const footer = useCallback(() => (items.length > 0 ? <EndOfList /> : null), [items.length]);

  return (
    <FlashList
      key={numColumns}
      ref={ref}
      testID="browse-grid"
      data={items}
      numColumns={numColumns}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListFooterComponent={footer}
      ListEmptyComponent={ListEmptyComponent}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    />
  );
}

const half = tokens.layout.gridGap / 2;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: tokens.layout.gridPadding - half,
    paddingVertical: tokens.layout.gridPadding - half,
  },
  cell: { padding: half },
});
