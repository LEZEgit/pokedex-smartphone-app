import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useRef, type ReactElement, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { tokens } from '@/theme/tokens';

import { columnsForWidth } from '../logic/columns';

import { EndOfList } from './EndOfList';
import { PokemonCard } from './PokemonCard';

export interface PokemonGridProps {
  items: readonly DexEntry[];
  /** Rendered in place of the grid rows when `items` is empty (e.g. the empty state). */
  ListEmptyComponent?: ReactElement | null;
  /** Space reserved under a floating (glass) header; content scrolls beneath it (FR-026). */
  topInset?: number;
  /** Optional external handle to the list (e.g. for scroll-to-top from the screen). */
  ref?: RefObject<FlashListRef<DexEntry> | null>;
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
export function PokemonGrid({ items, ListEmptyComponent, topInset = 0, ref }: PokemonGridProps) {
  const { width } = useWindowDimensions();
  const numColumns = columnsForWidth(width);
  const reducedMotion = useReducedMotion();
  const internalRef = useRef<FlashListRef<DexEntry>>(null);
  const listRef = ref ?? internalRef;

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
  }, [listRef, reducedMotion]);

  const footer = useCallback(
    () => (items.length > 0 ? <EndOfList onPress={scrollToTop} /> : null),
    [items.length, scrollToTop],
  );

  return (
    <FlashList
      key={numColumns}
      ref={listRef}
      testID="browse-grid"
      data={items}
      numColumns={numColumns}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListFooterComponent={footer}
      ListEmptyComponent={ListEmptyComponent}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingTop: styles.content.paddingVertical + topInset }]}
      scrollIndicatorInsets={{ top: topInset }}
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
