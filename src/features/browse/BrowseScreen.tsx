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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {visible.status === 'loading' && <GridSkeleton />}
      {visible.status === 'error' && (
        <ErrorState
          testID="browse-error"
          retryTestID="browse-error-retry"
          title="Couldn't load the Pokédex"
          message="Check your internet connection and try again. Once it has loaded, the Pokédex works offline."
          onRetry={visible.retry}
        />
      )}
      {visible.status === 'ready' && <PokemonGrid items={visible.items} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
