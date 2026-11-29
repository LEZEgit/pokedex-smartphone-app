import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { evolutionCount, isBase, lineOf } from '@/data/dex/evolutions';
import { MAX_DEX_NUMBER, type DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { useLineTransition } from '../state/LineTransitionContext';

import { classifyStackTap, EvolutionCarousel, stackMetrics } from './EvolutionCarousel';

/** The fly between the grid and the centre takes the first 60% of the entrance (research R17). */
function flyPhase(entrance: number): number {
  'worklet';
  return Math.min(1, entrance / 0.6);
}

/** A base with evolutions, as a dex number, or null for anything else (FR-033, H4). */
function parseBase(param: string | string[] | undefined): number | null {
  const n = Number(Array.isArray(param) ? param[0] : param);
  return Number.isInteger(n) && n >= 1 && n <= MAX_DEX_NUMBER && isBase(n) && evolutionCount(n) > 0 ? n : null;
}

const close = () => router.back();

/** A touch that moves less than this (pt) and lasts less than TAP_MAX_MS counts as a tap. */
const TAP_SLOP = 10;
const TAP_MAX_MS = 500;

/**
 * `/line/[base]`: the evolution stack over a dimmed grid (US4-4…7, FR-032, FR-033, research R17).
 * Opening flies the tapped base card from its grid spot to the centre, growing from the grid card's
 * size to a large card (rendered large and scaled down during the fly, so it stays sharp), then its
 * evolutions slide out beneath it. Every way out (a tap outside the cards, Android back, the
 * screen-reader Close action, VoiceOver escape) goes through `router.back()`, which
 * `usePreventRemove` holds until the return animation has played: reshuffle to the base in a fixed
 * time, tuck the others behind it, fly it back to its grid spot (or fade if that spot is stale),
 * then let the navigation continue. Reduced motion: fades only.
 */
export function EvolutionLineScreen() {
  const { base: baseParam } = useLocalSearchParams<{ base: string }>();
  const index = useDexIndex();
  const line = useLineTransition();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { colors } = useAppTheme();

  const base = parseBase(baseParam);
  const members = useMemo<readonly DexEntry[]>(() => {
    if (index.status !== 'ready' || base === null) return [];
    const byNumber = new Map(index.entries.map((e) => [e.number, e] as const));
    return lineOf(base)
      .map((n) => byNumber.get(n))
      .filter((e): e is DexEntry => e !== undefined);
  }, [index, base]);
  const usable = members.length > 1;

  const [front, setFront] = useState(0);
  const [allowRemove, setAllowRemove] = useState(false);
  const closing = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Geometry: the front card is centred, so its centre is the screen centre (T118).
  const metrics = stackMetrics(width, height);
  const origin = line.origin;
  const originRect = origin && origin.base === base && origin.windowWidth === width ? origin.rect : null;
  const fly = originRect !== null && !reducedMotion;
  const dx = fly ? originRect.x + originRect.width / 2 - width / 2 : 0;
  const dy = fly ? originRect.y + originRect.height / 2 - height / 2 : 0;
  const startScale = fly ? originRect.width / metrics.cardWidth : 1;
  const duration = reducedMotion ? tokens.motion.fadeIn : tokens.motion.carouselDuration;

  const entrance = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const stackY = useSharedValue(0);
  const restacking = useSharedValue(false);
  const contentOpacity = useSharedValue(1);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  // Not openable (bad link, or the Pokédex is not loaded yet, e.g. Android restored the app here):
  // go straight back; the grid shows its own loading or error state (spec edge case, H4).
  useEffect(() => {
    if (!usable) {
      line.clear();
      router.back();
    }
    // Only when usability changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usable]);

  // Open: backdrop in, card flies to the centre and grows, evolutions slide out beneath it.
  useEffect(() => {
    if (usable) entrance.set(withTiming(1, { duration }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usable]);

  const goTo = (i: number) => {
    setFront(i);
    scrollRef.current?.scrollTo({ y: i * metrics.step, animated: !reducedMotion });
  };

  const startClose = (done: () => void) => {
    if (closing.current) return;
    closing.current = true;
    const restackMs = front === 0 || reducedMotion ? 0 : tokens.motion.carouselRestack;
    // The reshuffle moves the stack's visual position, not the native scroll view, which may
    // still be settling after a swipe and would override a programmatic scroll (T126).
    restacking.set(true);
    if (front > 0) {
      if (reducedMotion) {
        stackY.set(0);
      } else if (front <= 2) {
        stackY.set(withTiming(0, { duration: restackMs }));
      } else {
        // Far from the base: cross-fade to it instead of shuffling past every card (FR-033, M1).
        contentOpacity.set(
          withSequence(withTiming(0, { duration: restackMs / 2 }), withTiming(1, { duration: restackMs / 2 })),
        );
        later(() => stackY.set(0), restackMs / 2);
      }
    }
    later(() => {
      setFront(0);
      entrance.set(withTiming(0, { duration }));
      later(() => {
        line.clear(); // the grid card reappears exactly where the flying card lands
        setAllowRemove(true);
        done();
      }, duration);
    }, restackMs);
  };

  usePreventRemove(usable && !allowRemove, ({ repeat }) => startClose(repeat));

  // Taps are classified from raw touches, which reach this root view whatever the scroll view's
  // responder logic decides. React Native's ScrollView claims the first touch while it believes a
  // momentum scroll is unfinished, which after a swipe swallowed the first tap (T125).
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTouchStart = (e: GestureResponderEvent) => {
    const { pageX, pageY, timestamp } = e.nativeEvent;
    touchStart.current = e.nativeEvent.touches.length > 1 ? null : { x: pageX, y: pageY, t: timestamp };
  };
  const onTouchEnd = (e: GestureResponderEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || closing.current) return;
    const { pageX, pageY, timestamp } = e.nativeEvent;
    const still = Math.abs(pageX - start.x) < TAP_SLOP && Math.abs(pageY - start.y) < TAP_SLOP;
    if (!still || timestamp - start.t > TAP_MAX_MS) return;
    const tap = classifyStackTap(pageX, pageY, { metrics, width, index: front, total: members.length });
    if (tap === 'previous') goTo(front - 1);
    else if (tap === 'next') goTo(front + 1);
    else if (tap === 'close') close();
  };

  const backdropStyle = useAnimatedStyle(() => ({ opacity: entrance.get() * tokens.opacity.scrim }));
  const stackStyle = useAnimatedStyle(() => {
    const e = entrance.get();
    const t = 1 - flyPhase(e);
    return {
      opacity: (fly ? 1 : e) * contentOpacity.get(),
      transform: [{ translateX: t * dx }, { translateY: t * dy }, { scale: 1 + (startScale - 1) * t }],
    };
  });

  if (!usable) return null;

  return (
    <View
      testID="line-screen"
      style={StyleSheet.absoluteFill}
      onAccessibilityEscape={close}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => (touchStart.current = null)}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, backdropStyle]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, stackStyle]}>
        <EvolutionCarousel
          members={members}
          index={front}
          onIndexChange={setFront}
          onRequestIndex={goTo}
          onClose={close}
          scrollRef={scrollRef}
          scrollY={scrollY}
          stackY={stackY}
          restacking={restacking}
          entrance={entrance}
          metrics={metrics}
          viewportHeight={height}
          reducedMotion={reducedMotion}
        />
      </Animated.View>
    </View>
  );
}
