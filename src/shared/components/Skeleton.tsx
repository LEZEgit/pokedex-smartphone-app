import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/theme/useAppTheme';

export interface SkeletonProps {
  style?: StyleProp<ViewStyle>;
}

/** Loading placeholder with a UI-thread shimmer; static under reduced motion (FR-015, FR-025). */
export function Skeleton({ style }: SkeletonProps) {
  const { colors, tokens } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(withRepeat(withTiming(1, { duration: tokens.motion.shimmerDuration }), -1, true));
    return () => cancelAnimation(progress);
  }, [reducedMotion, progress, tokens.motion.shimmerDuration]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.skeleton, colors.skeletonHighlight]),
  }));

  return <Animated.View style={[{ borderRadius: tokens.radius.md }, style, animatedStyle]} />;
}
