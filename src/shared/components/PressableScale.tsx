import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { tokens } from '@/theme/tokens';

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Press feedback on the UI thread (constitution Principle I), disabled under reduced motion
 * (FR-025), with a minimum touch target (FR-024).
 */
export function PressableScale({ style, children, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      {...rest}
      style={styles.hitArea}
      onPressIn={(e) => {
        if (!reducedMotion) {
          scale.set(withTiming(tokens.motion.pressScale, { duration: tokens.motion.pressInDuration }));
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reducedMotion) {
          scale.set(withTiming(1, { duration: tokens.motion.pressOutDuration }));
        }
        onPressOut?.(e);
      }}>
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = {
  hitArea: {
    minWidth: tokens.layout.minTouchTarget,
    minHeight: tokens.layout.minTouchTarget,
  },
} satisfies Record<string, ViewStyle>;
