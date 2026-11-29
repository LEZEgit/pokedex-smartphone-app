import type { FlashListRef } from '@shopify/flash-list';
import { router } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { EmptyState } from '@/shared/components/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { ActiveFilterChips } from './components/ActiveFilterChips';
import { BaseFormsToggle } from './components/BaseFormsToggle';
import { FilterButton } from './components/FilterButton';
import { GridSkeleton } from './components/GridSkeleton';
import { GridTransitionOverlay } from './components/GridTransitionOverlay';
import { PokemonGrid } from './components/PokemonGrid';
import { SearchBar } from './components/SearchBar';
import { sameNarrowing, useBaseFormsTransition } from './hooks/useBaseFormsTransition';
import { useVisiblePokemon } from './hooks/useVisiblePokemon';
import { cardRect, gridGeometry } from './logic/gridTransition';
import { describeQuery } from './logic/labels';
import { useBrowseQuery } from './state/BrowseQueryContext';
import { useLineTransition } from './state/LineTransitionContext';

/** The browse screen (route `/` re-exports this; never put tests in src/app/). */
export function BrowseScreen() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const visible = useVisiblePokemon();
  const { query, activeFilterCount, setText, setBaseOnly, clearAll } = useBrowseQuery();
  const line = useLineTransition();
  const gridRef = useRef<FlashListRef<DexEntry>>(null);

  // Floating glass layer: header height (0 outside a navigator, e.g. in tests) plus the measured
  // height of the controls under it. Content is inset by both and scrolls underneath (FR-026).
  const headerInset = useContext(HeaderHeightContext) ?? 0;
  const [controlsHeight, setControlsHeight] = useState(0);
  const contentInset = headerInset + controlsHeight;

  const baseForms = useBaseFormsTransition(visible, gridRef, contentInset);

  // New results start at the top; clearing returns the full grid at the top (US2-6). Keyed on the
  // query object, which only changes when search text, filters or the base-forms switch change.
  // The switch keeps the user's place instead (FR-030), so a change to it alone is skipped.
  const previousQuery = useRef(query);
  useEffect(() => {
    const previous = previousQuery.current;
    if (previous !== query) {
      previousQuery.current = query;
      if (!sameNarrowing(previous, query)) gridRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [query]);

  // The screen fills the window under the transparent header, so the grid's viewport coordinates
  // are window coordinates: the card's rect follows from the shared grid geometry (research R17).
  const openStack = (entry: DexEntry) => {
    const index = baseForms.items.findIndex((e) => e.number === entry.number);
    const scrollY = gridRef.current?.getAbsoluteLastScrollOffset() ?? 0;
    const rect = cardRect(index, gridGeometry(width, contentInset, true), scrollY);
    line.open({ base: entry.number, rect, windowWidth: width });
    router.push({ pathname: '/line/[base]', params: { base: String(entry.number) } });
  };

  // The switch waits for the deferred results to catch up and for any transition to finish (FR-030).
  const appliedBaseOnly = visible.status === 'ready' ? visible.query.baseOnly : query.baseOnly;
  const switchBusy = baseForms.busy || appliedBaseOnly !== query.baseOnly;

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
        <View style={[styles.container, baseForms.gridHidden && styles.hidden]}>
          <Animated.View style={[styles.container, baseForms.gridStyle]}>
            <PokemonGrid
              ref={gridRef}
              items={baseForms.items}
              topInset={contentInset}
              baseOnly={baseForms.baseOnly}
              entriesByNumber={baseForms.entriesByNumber}
              onOpenStack={openStack}
              hiddenNumber={line.hiddenNumber}
              ListEmptyComponent={
                <EmptyState
                  testID="browse-empty"
                  actionTestID="browse-empty-clear"
                  // Describe the query that produced these (empty) results, not the live one (T093).
                  message={`No Pokémon match ${describeQuery(visible.query)}.`}
                  // US4-9: the action also turns "Base forms only" off, so say "Clear all" then.
                  actionLabel={visible.query.baseOnly ? 'Clear all' : 'Clear search and filters'}
                  onAction={clearAll}
                />
              }
            />
          </Animated.View>
        </View>
      )}
      {baseForms.transition && (
        <GridTransitionOverlay
          // A new transition mounts a fresh overlay with its own progress value.
          key={`${baseForms.transition.direction}-${baseForms.transition.plan.anchorOffset}`}
          plan={baseForms.transition.plan}
          direction={baseForms.transition.direction}
          entriesByNumber={baseForms.entriesByNumber}
          onFinish={baseForms.finish}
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
          <View style={styles.optionsRow} pointerEvents="box-none">
            <BaseFormsToggle value={query.baseOnly} onValueChange={setBaseOnly} disabled={switchBusy} />
            <View style={styles.chips}>
              <ActiveFilterChips />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hidden: { opacity: 0 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.sm },
  searchField: { flex: 1 },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
  },
  chips: { flex: 1 },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: tokens.layout.gridPadding,
    paddingVertical: tokens.spacing.sm,
  },
});
