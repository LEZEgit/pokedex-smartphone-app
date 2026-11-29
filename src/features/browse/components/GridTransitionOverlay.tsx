import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { DexEntry } from '@/data/dex/types';
import { tokens } from '@/theme/tokens';

import type { PlannedCard, TransitionPlan } from '../logic/gridTransition';

import { PokemonCard } from './PokemonCard';

export interface GridTransitionOverlayProps {
  plan: TransitionPlan;
  direction: 'collapse' | 'expand';
  entriesByNumber: ReadonlyMap<number, DexEntry>;
  /** Called on the JS thread when the animation has finished. */
  onFinish: () => void;
}

/** Extra time after `collapseDuration` before the fallback ends a transition (ms). */
const FINISH_GRACE_MS = 150;

/** 0 before `start`, 1 after `end`, linear in between. */
function phase(p: number, start: number, end: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (p - start) / (end - start)));
}

function lerp(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

function easeInOut(t: number): number {
  'worklet';
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Movement window per role (research R16): bases lift first (0–0.3) and glide to their new place;
 * evolved cards tuck under (collapse) or slide out from (expand) their base in the middle; cards
 * without an on-screen base fade out early or fade in late.
 */
function movementWindow(card: PlannedCard, collapse: boolean): readonly [number, number] {
  if (card.role === 'base') return collapse ? [0.15, 1] : [0, 0.85];
  if (card.role === 'tucked') return collapse ? [0.2, 0.8] : [0.25, 1];
  return card.toOpacity > card.fromOpacity ? [0.55, 1] : [0, 0.4];
}

function OverlayCard({
  card,
  entry,
  collapse,
  progress,
}: {
  card: PlannedCard;
  entry: DexEntry;
  collapse: boolean;
  progress: SharedValue<number>;
}) {
  const [start, end] = movementWindow(card, collapse);
  const { from, to, fromOpacity, toOpacity, fromScale, toScale, role } = card;
  const lift = tokens.motion.collapseLift;

  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const t = easeInOut(phase(p, start, end));
    // Bases float up during the first third and settle back as they land (US4-2).
    const rise = role === 'base' ? lift * (phase(p, 0, 0.3) - phase(p, 0.8, 1)) : 0;
    return {
      opacity: lerp(fromOpacity, toOpacity, t),
      transform: [
        { translateX: lerp(from.x, to.x, t) },
        { translateY: lerp(from.y, to.y, t) - rise },
        { scale: lerp(fromScale, toScale, t) },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.card, { width: from.width, zIndex: role === 'base' ? 2 : role === 'tucked' ? 1 : 0 }, style]}>
      <PokemonCard entry={entry} instantArtwork />
    </Animated.View>
  );
}

/**
 * Short-lived layer of card snapshots that animates the base-forms switch (research R16, FR-030).
 * The real grid is hidden underneath while this runs; dim + shrink stands in for blur (no blur
 * library, constitution constraint). Not rendered at all under reduced motion.
 */
export function GridTransitionOverlay({ plan, direction, entriesByNumber, onFinish }: GridTransitionOverlayProps) {
  const progress = useSharedValue(0);
  const collapse = direction === 'collapse';

  useEffect(() => {
    let done = false;
    const finishOnce = () => {
      if (done) return;
      done = true;
      onFinish();
    };
    progress.set(
      withTiming(1, { duration: tokens.motion.collapseDuration, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(finishOnce);
      }),
    );
    // Safety net: if the animation is interrupted and never reports completion, still end the
    // transition shortly after its expected duration so the switch is never stuck disabled.
    const fallback = setTimeout(finishOnce, tokens.motion.collapseDuration + FINISH_GRACE_MS);
    return () => {
      done = true;
      clearTimeout(fallback);
    };
    // Runs once per overlay instance; a new transition mounts a new overlay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      testID="grid-transition-overlay"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {plan.cards.map((card) => {
        const entry = entriesByNumber.get(card.number);
        return entry ? (
          <OverlayCard key={card.number} card={card} entry={entry} collapse={collapse} progress={progress} />
        ) : null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: 0, top: 0 },
});
