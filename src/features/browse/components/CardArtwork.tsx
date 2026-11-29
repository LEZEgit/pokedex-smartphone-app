import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ARTWORK_LOAD_TIMEOUT_MS, artworkSource } from '@/data/dex/artwork';
import { useReconnectEpoch } from '@/data/network/connectivity';
import { GlassSurface } from '@/shared/components/GlassSurface';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

/**
 * `status` is a single field so "loaded" and "failed" can never both be true. (Android may
 * re-request an image that is already on screen; if that re-request fails, the card must become
 * `failed` and lose `loaded`, or the reconnect rule would skip it.)
 */
type ArtworkStatus = 'loading' | 'loaded' | 'failed';

interface ArtworkState {
  number: number;
  status: ArtworkStatus;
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
  status: 'loading',
  attempt,
  epoch,
});

/**
 * Per-card artwork state (FR-016, FR-018):
 * - keyed by dex number, so a recycled cell showing another Pokémon starts fresh, and failed
 *   artwork retries when it is shown again;
 * - any attempt that is not showing artwork (failed or still loading) and started before the
 *   latest reconnect restarts automatically when the connection returns;
 * - a per-attempt watchdog turns a load that never settles into a visible, retryable failure.
 */
export function useArtworkState(number: number): ArtworkController {
  const epoch = useReconnectEpoch();
  const [state, setState] = useState<ArtworkState>(() => fresh(number, epoch));

  let current = state;
  if (current.number !== number) {
    current = fresh(number, epoch);
    setState(current);
  } else if (current.status !== 'loaded' && current.epoch !== epoch) {
    current = fresh(number, epoch, current.attempt + 1);
    setState(current);
  }

  const { attempt, status } = current;

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => {
      setState((s) =>
        s.number === number && s.attempt === attempt && s.status === 'loading'
          ? { ...s, status: 'failed' }
          : s,
      );
    }, ARTWORK_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [number, attempt, status]);

  const settle = (next: ArtworkStatus) =>
    setState((s) => (s.number === number && s.attempt === attempt ? { ...s, status: next } : s));

  return {
    failed: status === 'failed',
    attempt,
    onLoad: () => settle('loaded'),
    onError: () => settle('failed'),
    retry: () => setState((s) => fresh(number, epoch, s.attempt + 1)),
  };
}

export interface CardArtworkProps {
  number: number;
  name: string;
  artwork: ArtworkController;
  /** Fade the artwork in when it loads (default). Off for transition snapshots (T117). */
  fade?: boolean;
}

/** Lazy, cached official artwork with placeholder and tap-to-retry (research R7, FR-016). */
export function CardArtwork({ number, name, artwork, fade = true }: CardArtworkProps) {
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
          <GlassSurface interactive style={styles.retryGlass}>
            <Text style={[styles.retryGlyph, { color: colors.textPrimary }]}>↻</Text>
            <Text style={[styles.retryLabel, { color: colors.textPrimary }]}>Tap to retry</Text>
          </GlassSurface>
        </Pressable>
      ) : (
        <Image
          key={artwork.attempt}
          testID={`pokemon-card-${number}-artwork`}
          source={artworkSource(number)}
          recyclingKey={String(number)}
          // Memory tier: artwork already shown renders at once when a card remounts (e.g. during the
          // base-forms transition) instead of reloading from disk and fading in again (T117).
          cachePolicy="memory-disk"
          contentFit="contain"
          transition={reducedMotion || !fade ? null : tokens.motion.fadeIn}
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
  retryGlass: {
    alignItems: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.lg,
  },
  retryGlyph: tokens.typography.title,
  retryLabel: tokens.typography.caption,
});
