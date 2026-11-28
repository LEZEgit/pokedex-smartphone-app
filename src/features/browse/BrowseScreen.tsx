import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorState } from '@/shared/components/ErrorState';
import { useAppTheme } from '@/theme/useAppTheme';

import { GridSkeleton } from './components/GridSkeleton';
import { PokemonGrid } from './components/PokemonGrid';
import { useVisiblePokemon } from './hooks/useVisiblePokemon';

/** The browse screen (route `/` re-exports this; never put tests in src/app/). */
export function BrowseScreen() {
  const { colors } = useAppTheme();
  const visible = useVisiblePokemon();
  // Height of the floating glass header (0 outside a navigator, e.g. in tests).
  const headerInset = useContext(HeaderHeightContext) ?? 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {visible.status === 'loading' && <GridSkeleton topInset={headerInset} />}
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
      {visible.status === 'ready' && <PokemonGrid items={visible.items} topInset={headerInset} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
