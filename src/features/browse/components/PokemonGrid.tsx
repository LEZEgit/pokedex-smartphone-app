import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, useRef, type ReactElement, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { evolutionCount, lineOf } from '@/data/dex/evolutions';
import type { DexEntry } from '@/data/dex/types';
import { useAppTheme } from '@/theme/useAppTheme';

import { columnsForWidth } from '../logic/columns';
import { GRID_CELL_INSET, GRID_CONTENT_PADDING, STACK_HINT_HEIGHT } from '../logic/gridTransition';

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
  /** "Base forms only" mode (US4): taller rows with stacked-card hints on bases with evolutions. */
  baseOnly?: boolean;
  /** Every Pokémon by number, for the stack-hint tints of the next line members. */
  entriesByNumber?: ReadonlyMap<number, DexEntry>;
  /** Base-only mode: a stacked base card was tapped (FR-031). */
  onOpenStack?: (entry: DexEntry) => void;
  /** The card currently shown by the evolution stack, hidden in the grid. */
  hiddenNumber?: number | null;
}

const keyExtractor = (item: DexEntry) => String(item.number);

const MVCP_DISABLED = { disabled: true } as const;

/** Full mode: module-level render callback, no per-render closures (research R8). */
const renderItem: ListRenderItem<DexEntry> = ({ item }) => (
  <View style={styles.cell}>
    <PokemonCard entry={item} />
  </View>
);

/**
 * Recycling grid for 120fps scrolling (research R8, FR-001, FR-004, FR-022).
 * Fixed-height cells, stable keys. Cell sizes come from the same constants the base-forms
 * transition planner uses (`gridGeometry`), so planned rects match the real grid.
 */
export function PokemonGrid({
  items,
  ListEmptyComponent,
  topInset = 0,
  ref,
  baseOnly = false,
  entriesByNumber,
  onOpenStack,
  hiddenNumber = null,
}: PokemonGridProps) {
  const { width } = useWindowDimensions();
  const { typeColors } = useAppTheme();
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

  // Base-only mode: tints of the next (up to two) members of each base's line (FR-031).
  const stackTints = useMemo(() => {
    const tints = new Map<number, string[]>();
    if (!baseOnly || !entriesByNumber) return tints;
    for (const { number } of items) {
      const next = lineOf(number)
        .slice(1, 3)
        .map((n) => entriesByNumber.get(n))
        .filter((e): e is DexEntry => e !== undefined)
        .map((e) => typeColors[e.types[0]].cardTint);
      if (next.length > 0) tints.set(number, next);
    }
    return tints;
  }, [baseOnly, entriesByNumber, items, typeColors]);

  const renderBaseOnlyItem = useCallback<ListRenderItem<DexEntry>>(
    ({ item }) => (
      <View style={[styles.cell, styles.cellStacked]}>
        <PokemonCard
          entry={item}
          stackTints={stackTints.get(item.number)}
          evolutions={evolutionCount(item.number)}
          onOpenStack={onOpenStack}
          hidden={item.number === hiddenNumber}
        />
      </View>
    ),
    [stackTints, onOpenStack, hiddenNumber],
  );

  return (
    <FlashList
      key={numColumns}
      ref={listRef}
      testID="browse-grid"
      data={items}
      numColumns={numColumns}
      keyExtractor={keyExtractor}
      renderItem={baseOnly ? renderBaseOnlyItem : renderItem}
      extraData={baseOnly ? hiddenNumber : undefined}
      ListHeaderComponent={header}
      // FlashList v2 enables this chat-style anchoring by default: on a data change it keeps the
      // previously visible item in view, overriding our scroll-to-top and, after clearing filters,
      // leaving the grid scrolled to a stale (even blank) offset until touched. A filtered grid
      // must restart at the top instead (US2-6; reported on device, reproduced on the emulator).
      // The base-forms switch sets its own anchor offset instead (research R16).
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

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: GRID_CONTENT_PADDING,
    paddingVertical: GRID_CONTENT_PADDING,
  },
  cell: { padding: GRID_CELL_INSET },
  // Room for the stacked-card edges under every base-only row, so all rows keep one fixed height.
  cellStacked: { paddingBottom: GRID_CELL_INSET + STACK_HINT_HEIGHT },
});
