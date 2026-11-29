import { useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { cardAccessibilityLabel, PokemonCard } from '../components/PokemonCard';
import { GRID_CELL_INSET, gridGeometry } from '../logic/gridTransition';

const { carouselPeek, carouselVisiblePeeks, minTouchTarget } = tokens.layout;
const { stackScaleStep, stackDimStep } = tokens.motion;

/** The peeks slide out during the second half of the entrance, after the fly-in (research R17). */
export function peekPhase(entrance: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (entrance - 0.5) * 2));
}

/**
 * Height of the invisible tap zones just above and below the front card (FR-032, T121): at least a
 * touch target, and tall enough to cover every visible stacked edge on that side.
 */
export function stackTapZoneHeight(): number {
  return Math.max(minTouchTarget, carouselVisiblePeeks * carouselPeek + tokens.spacing.sm);
}

export type StackTap = 'front' | 'previous' | 'next' | 'close';

/**
 * What a tap at window point (`x`, `y`) means (FR-032, FR-033, T125): on the front card → its own
 * press feedback; in the zone just above / below it → the previous / next card, if there is one;
 * anywhere else → close the stack.
 */
export function classifyStackTap(
  x: number,
  y: number,
  { metrics, width, index, total }: { metrics: StackMetrics; width: number; index: number; total: number },
): StackTap {
  const left = (width - metrics.cardWidth) / 2;
  if (x < left || x > left + metrics.cardWidth) return 'close';
  const top = metrics.slotTop;
  const bottom = top + metrics.cardHeight;
  const zone = stackTapZoneHeight();
  if (y >= top && y <= bottom) return 'front';
  if (y >= top - zone && y < top && index > 0) return 'previous';
  if (y > bottom && y <= bottom + zone && index < total - 1) return 'next';
  return 'close';
}

/** Size and placement of the stack's cards for a window of `width` × `height` (FR-032, T118). */
export interface StackMetrics {
  /** Size factor relative to a grid card (cards are rendered at this size, not transformed). */
  scale: number;
  /** Size of a grid card, which the fly-in starts from. */
  gridCardWidth: number;
  cardWidth: number;
  cardHeight: number;
  /** Scroll distance between two cards. */
  step: number;
  /** Top of the centred front-card slot. */
  slotTop: number;
}

/**
 * The front card is about `stackCardHeightFraction` of the screen height, no wider than
 * `stackCardMaxWidthFraction` of the width, and shrunk if needed so it plus the visible peeks above
 * and below fit in `stackFitFraction` of the height. Never smaller than a grid card.
 */
export function stackMetrics(width: number, height: number): StackMetrics {
  const { cardHeight, stackCardHeightFraction, stackCardMaxWidthFraction, stackFitFraction } = tokens.layout;
  const gridCardWidth = gridGeometry(width, 0, true).cellWidth - 2 * GRID_CELL_INSET;
  const fit = (height * stackFitFraction - 2 * carouselVisiblePeeks * carouselPeek) / cardHeight;
  const scale = Math.max(
    1,
    Math.min((height * stackCardHeightFraction) / cardHeight, (width * stackCardMaxWidthFraction) / gridCardWidth, fit),
  );
  const large = cardHeight * scale;
  return {
    scale,
    gridCardWidth,
    cardWidth: gridCardWidth * scale,
    cardHeight: large,
    step: large - carouselPeek,
    slotTop: (height - large) / 2,
  };
}

export interface EvolutionCarouselProps {
  members: readonly DexEntry[];
  /** Front card index (0 = base). Owned by the screen so closing can reshuffle to the base. */
  index: number;
  onIndexChange: (index: number) => void;
  /** Scroll to a card (programmatic: taps on peeking cards, accessibility actions). */
  onRequestIndex: (index: number) => void;
  /** Close the stack: the screen-reader Close action (taps are classified by the screen, T125). */
  onClose: () => void;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  /** The native scroll offset (cards add it back so they stay put while the content scrolls). */
  scrollY: SharedValue<number>;
  /**
   * Where the stack visually is, in scroll units (front index × step). Follows the scroll offset,
   * except while `restacking`: then the screen animates it back to the base on its own, so the
   * reshuffle never depends on the native scroll view (which may still be settling; T126).
   */
  stackY: SharedValue<number>;
  restacking: SharedValue<boolean>;
  /** 0 = every card hidden behind the front card, 1 = peeks fully out (open/close choreography). */
  entrance: SharedValue<number>;
  metrics: StackMetrics;
  viewportHeight: number;
  /** Reduced motion: the edges start in place; the screen only fades the stack in and out (FR-025). */
  reducedMotion: boolean;
}

function StackCard({
  entry,
  position,
  total,
  baseName,
  scrollY,
  stackY,
  entrance,
  metrics,
  reducedMotion,
}: {
  entry: DexEntry;
  position: number;
  total: number;
  baseName: string;
  scrollY: SharedValue<number>;
  stackY: SharedValue<number>;
  entrance: SharedValue<number>;
  metrics: StackMetrics;
  reducedMotion: boolean;
}) {
  const { colors, typeColors } = useAppTheme();
  const { step, slotTop, cardHeight } = metrics;
  const radius = tokens.radius.card * metrics.scale;

  // r = 0: the front card. r > 0: later members, stacked below it. r < 0: members already passed,
  // stacked above it so they stay in sight (T120). Each step back peeks out by `carouselPeek`,
  // shrinks by `stackScaleStep` and dims by `stackDimStep`; beyond the visible count a card waits
  // hidden behind the last visible one.
  const cardStyle = useAnimatedStyle(() => {
    const s = scrollY.get();
    // Reduced motion: edges are in place from the start (no slide-out), FR-025 / T078.
    const e = reducedMotion ? 1 : peekPhase(entrance.get());
    const r = position - stackY.get() / step;
    const distance = Math.abs(r);
    const behind = Math.min(distance, carouselVisiblePeeks);
    const scale = 1 - behind * stackScaleStep * e;
    // Shift so the strip that shows beyond the front card is exactly `carouselPeek` tall, even
    // though the card behind is scaled down around its centre.
    const shift = behind * carouselPeek * e + (cardHeight * (1 - scale)) / 2;
    const y = slotTop + (r >= 0 ? shift : -shift);
    const opacity = distance > carouselVisiblePeeks ? Math.max(0, 1 - (distance - carouselVisiblePeeks)) : 1;
    // Inside the scroll content: add the scroll offset back so cards stay put while it scrolls.
    return {
      opacity,
      zIndex: Math.round(1000 - distance * 10),
      transform: [{ translateY: s + y }, { scale }],
    };
  });

  const scrimStyle = useAnimatedStyle(() => {
    const r = position - stackY.get() / step;
    const behind = Math.min(Math.abs(r), carouselVisiblePeeks);
    return { opacity: behind * stackDimStep * (reducedMotion ? 1 : peekPhase(entrance.get())) };
  });

  // Cards behind show only their tinted edge: a cover in the card's own tint hides the content,
  // fading out as the card comes to the front (T121).
  const coverStyle = useAnimatedStyle(() => {
    const r = position - stackY.get() / step;
    return { opacity: Math.min(Math.abs(r), 1) };
  });

  return (
    <Animated.View style={[styles.card, { width: metrics.cardWidth }, cardStyle]}>
      <PokemonCard
        entry={entry}
        size={metrics.scale}
        testID={`line-card-${entry.number}`}
        labelSuffix={`, ${position + 1} of ${total} in the ${baseName} evolution line`}
        // Press feedback only (FR-006; feature 002 adds navigation). Moving between cards and
        // closing are classified from raw touches by the screen (T125).
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.layer,
          { backgroundColor: typeColors[entry.types[0]].cardTint, borderRadius: radius },
          coverStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.layer, { backgroundColor: colors.shade, borderRadius: radius }, scrimStyle]}
      />
    </Animated.View>
  );
}

/**
 * Vertical evolution stack (FR-032, research R17): a scroll view with snapping provides momentum
 * and accessibility scrolling; each card's position, scale and dimming are derived from the scroll
 * offset on the UI thread. Swiping up advances to the next card (owner decision 2026-11-30).
 * Tapping anywhere outside the cards closes the stack; there is no Close button (T119).
 */
export function EvolutionCarousel({
  members,
  index,
  onIndexChange,
  onRequestIndex,
  onClose,
  scrollRef,
  scrollY,
  stackY,
  restacking,
  entrance,
  metrics,
  viewportHeight,
  reducedMotion,
}: EvolutionCarouselProps) {
  const [settled, setSettled] = useState(true);
  const total = members.length;
  const baseName = members[0]?.name ?? '';
  const front = members[index];

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.set(e.contentOffset.y);
      if (!restacking.get()) stackY.set(e.contentOffset.y);
    },
  });

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    const action = e.nativeEvent.actionName;
    if (action === 'increment') onRequestIndex(Math.min(total - 1, index + 1));
    if (action === 'decrement') onRequestIndex(Math.max(0, index - 1));
    if (action === 'close') onClose();
  };

  return (
    <Animated.ScrollView
      ref={scrollRef}
      testID="line-carousel"
      accessible
      accessibilityRole="adjustable"
      // An adjustable control groups its children, so it announces the front card itself.
      accessibilityLabel={`${front ? `${cardAccessibilityLabel(front)}. ` : ''}${baseName} evolution line`}
      accessibilityValue={{ text: `${index + 1} of ${total}` }}
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
        { name: 'close', label: 'Close evolution line' },
      ]}
      onAccessibilityAction={onAccessibilityAction}
      style={StyleSheet.absoluteFill}
      contentContainerStyle={{ height: viewportHeight + (total - 1) * metrics.step }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      snapToInterval={metrics.step}
      // One card per swipe, however hard the gesture (T122).
      disableIntervalMomentum
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
      onScrollBeginDrag={() => setSettled(false)}
      onMomentumScrollEnd={(e) => {
        setSettled(true);
        onIndexChange(Math.round(e.nativeEvent.contentOffset.y / metrics.step));
      }}>
      <View style={[styles.column, { width: metrics.cardWidth }]} pointerEvents={settled ? 'box-none' : 'none'}>
        {/* Rendered last-to-first as a fallback order; zIndex keeps the front card on top. */}
        {[...members].reverse().map((entry) => {
          const position = members.indexOf(entry);
          return (
            <StackCard
              key={entry.number}
              entry={entry}
              position={position}
              total={total}
              baseName={baseName}
              scrollY={scrollY}
              stackY={stackY}
              entrance={entrance}
              metrics={metrics}
              reducedMotion={reducedMotion}
            />
          );
        })}
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'center', height: '100%' },
  card: { position: 'absolute', left: 0, top: 0 },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
