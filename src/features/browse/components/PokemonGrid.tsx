import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, useRef, type ReactElement, type RefObject } from 'react';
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

const MVCP_DISABLED = { disabled: true } as const;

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

  // The space under the floating glass controls is a header item, not contentContainerStyle
  // padding: FlashList re-measures header size changes, but not padding changes, which left the grid
  // mis-laid (blank / under the header) after the chips row disappeared (found on device).
  const header = useMemo(() => <View style={{ height: topInset }} />, [topInset]);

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
      ListHeaderComponent={header}
      // FlashList v2 enables this chat-style anchoring by default: on a data change it keeps the
      // previously visible item in view, overriding our scroll-to-top and, after clearing filters,
      // leaving the grid scrolled to a stale (even blank) offset until touched. A filtered grid
      // must restart at the top instead (US2-6; reported on device, reproduced on the emulator).
      maintainVisibleContentPosition={MVCP_DISABLED}
      ListFooterComponent={footer}
      ListEmptyComponent={ListEmptyComponent}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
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
