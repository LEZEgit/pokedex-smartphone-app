import type { FlashListRef } from '@shopify/flash-list';
import { router } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { DexEntry } from '@/data/dex/types';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { ActiveFilterChips } from './components/ActiveFilterChips';
import { FilterButton } from './components/FilterButton';
import { GridSkeleton } from './components/GridSkeleton';
import { PokemonGrid } from './components/PokemonGrid';
import { SearchBar } from './components/SearchBar';
import { useVisiblePokemon } from './hooks/useVisiblePokemon';
import { describeQuery } from './logic/labels';
import { useBrowseQuery } from './state/BrowseQueryContext';

/** The browse screen (route `/` re-exports this; never put tests in src/app/). */
export function BrowseScreen() {
  const { colors } = useAppTheme();
  const visible = useVisiblePokemon();
  const { query, activeFilterCount, setText, clearAll } = useBrowseQuery();
  const gridRef = useRef<FlashListRef<DexEntry>>(null);

  // Floating glass layer: header height (0 outside a navigator, e.g. in tests) plus the measured
  // height of the controls under it. Content is inset by both and scrolls underneath (FR-026).
  const headerInset = useContext(HeaderHeightContext) ?? 0;
  const [controlsHeight, setControlsHeight] = useState(0);
  const contentInset = headerInset + controlsHeight;

  // New results start at the top; clearing returns the full grid at the top (US2-6). Keyed on the
  // query object, which only changes when search text or filters actually change.
  const previousQuery = useRef(query);
  useEffect(() => {
    if (previousQuery.current !== query) {
      previousQuery.current = query;
      gridRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [query]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {visible.status === 'loading' && <GridSkeleton topInset={contentInset} />}
      {visible.status === 'error' && (
        <View style={[styles.container, { paddingTop: headerInset }]}>
          <ErrorState
            testID="browse-error"
            retryTestID="browse-error-retry"
            title="Couldn't load the Pokédex"
            message="Check your internet connection and try again. Once it has loaded, the Pokédex works offline."
            onRetry={visible.retry}
          />
        </View>
      )}
      {visible.status === 'ready' && (
        <PokemonGrid
          ref={gridRef}
          items={visible.items}
          topInset={contentInset}
          ListEmptyComponent={
            <EmptyState
              testID="browse-empty"
              actionTestID="browse-empty-clear"
              // Describe the query that produced these (empty) results, not the live one (T093).
              message={`No Pokémon match ${describeQuery(visible.query)}.`}
              actionLabel="Clear search and filters"
              onAction={clearAll}
            />
          }
        />
      )}
      {visible.status !== 'error' && (
        <View
          style={[styles.controls, { top: headerInset }]}
          pointerEvents="box-none"
          onLayout={(e) => setControlsHeight(e.nativeEvent.layout.height)}>
          <View style={styles.searchRow}>
            <View style={styles.searchField}>
              <SearchBar value={query.text} onChangeText={setText} onClear={() => setText('')} />
            </View>
            <FilterButton count={activeFilterCount} onPress={() => router.push('/filters')} />
          </View>
          <ActiveFilterChips />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.sm },
  searchField: { flex: 1 },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: tokens.layout.gridPadding,
    paddingVertical: tokens.spacing.sm,
  },
});
