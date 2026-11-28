import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { artworkUrl } from '@/data/dex/artwork';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

interface ArtworkState {
  number: number;
  failed: boolean;
  attempt: number;
}

export interface ArtworkController {
  failed: boolean;
  attempt: number;
  onError: () => void;
  retry: () => void;
}

/**
 * Per-card artwork state keyed by dex number. When a recycled cell shows another Pokémon the
 * state resets, so failed artwork retries automatically when it is shown again (FR-018).
 */
export function useArtworkState(number: number): ArtworkController {
  const [state, setState] = useState<ArtworkState>({ number, failed: false, attempt: 0 });
  let current = state;
  if (state.number !== number) {
    current = { number, failed: false, attempt: 0 };
    setState(current);
  }
  return {
    failed: current.failed,
    attempt: current.attempt,
    onError: () => setState((s) => (s.number === number ? { ...s, failed: true } : s)),
    retry: () => setState((s) => ({ number, failed: false, attempt: s.attempt + 1 })),
  };
}

export interface CardArtworkProps {
  number: number;
  name: string;
  textColor: string;
  artwork: ArtworkController;
}

/** Lazy, disk-cached official artwork with placeholder and tap-to-retry (research R7, FR-016). */
export function CardArtwork({ number, name, textColor, artwork }: CardArtworkProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();

  return (
    <View style={styles.area}>
      <View style={[styles.disc, { backgroundColor: colors.artworkDisc }]} />
      {artwork.failed ? (
        <Pressable
          testID={`pokemon-card-${number}-retry`}
          onPress={artwork.retry}
          accessibilityRole="button"
          accessibilityLabel="Artwork unavailable, tap to retry"
          style={styles.retry}>
          <Text style={[styles.retryGlyph, { color: textColor }]}>↻</Text>
          <Text style={[styles.retryLabel, { color: textColor }]}>Tap to retry</Text>
        </Pressable>
      ) : (
        <Image
          key={artwork.attempt}
          testID={`pokemon-card-${number}-artwork`}
          source={{ uri: artworkUrl(number) }}
          recyclingKey={String(number)}
          cachePolicy="disk"
          contentFit="contain"
          transition={reducedMotion ? null : tokens.motion.fadeIn}
          onError={artwork.onError}
          accessible={false}
          accessibilityLabel={`${name} artwork`}
          style={styles.image}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disc: {
    position: 'absolute',
    width: '78%',
    aspectRatio: 1,
    borderRadius: tokens.radius.pill,
  },
  image: { width: '100%', height: '100%' },
  retry: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: tokens.layout.minTouchTarget,
    minHeight: tokens.layout.minTouchTarget,
    padding: tokens.spacing.sm,
  },
  retryGlyph: tokens.typography.heading,
  retryLabel: tokens.typography.caption,
});
