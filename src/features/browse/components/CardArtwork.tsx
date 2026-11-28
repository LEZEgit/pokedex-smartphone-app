import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ARTWORK_LOAD_TIMEOUT_MS, artworkUrl } from '@/data/dex/artwork';
import { useReconnectEpoch } from '@/data/network/connectivity';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

interface ArtworkState {
  number: number;
  failed: boolean;
  loaded: boolean;
  /** Incremented per retry; remounting the <Image> cancels the previous native request. */
  attempt: number;
  /** Reconnect epoch in which the current attempt started. */
  epoch: number;
}

export interface ArtworkController {
  failed: boolean;
  attempt: number;
  onLoad: () => void;
  onError: () => void;
  retry: () => void;
}

const fresh = (number: number, epoch: number, attempt = 0): ArtworkState => ({
  number,
  failed: false,
  loaded: false,
  attempt,
  epoch,
});

/**
 * Per-card artwork state (FR-016, FR-018):
 * - keyed by dex number, so a recycled cell showing another Pokémon starts fresh, and failed
 *   artwork retries when it is shown again;
 * - an unfinished attempt (failed or stalled) from before the latest reconnect restarts
 *   automatically when the connection returns;
 * - a per-attempt watchdog turns a load that never settles into a visible, retryable failure.
 */
export function useArtworkState(number: number): ArtworkController {
  const epoch = useReconnectEpoch();
  const [state, setState] = useState<ArtworkState>(() => fresh(number, epoch));

  let current = state;
  if (current.number !== number) {
    current = fresh(number, epoch);
    setState(current);
  } else if (!current.loaded && current.epoch !== epoch) {
    current = fresh(number, epoch, current.attempt + 1);
    setState(current);
  }

  const { attempt, failed, loaded } = current;

  useEffect(() => {
    if (failed || loaded) return;
    const timer = setTimeout(() => {
      setState((s) =>
        s.number === number && s.attempt === attempt && !s.loaded ? { ...s, failed: true } : s,
      );
    }, ARTWORK_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [number, attempt, failed, loaded]);

  return {
    failed,
    attempt,
    onLoad: () =>
      setState((s) => (s.number === number && s.attempt === attempt ? { ...s, loaded: true } : s)),
    onError: () =>
      setState((s) => (s.number === number && s.attempt === attempt ? { ...s, failed: true } : s)),
    retry: () => setState((s) => fresh(number, epoch, s.attempt + 1)),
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
          onLoad={artwork.onLoad}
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
