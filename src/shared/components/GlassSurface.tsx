import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useMemo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useReduceTransparency } from '@/shared/hooks/useReduceTransparency';
import { withAlpha } from '@/theme/contrast';
import { useAppTheme } from '@/theme/useAppTheme';

export type GlassMode = 'native' | 'frosted' | 'opaque';

export interface GlassSurfaceProps extends ViewProps {
  /** Pressable controls get interactive glass (native glass reacts to touch). */
  interactive?: boolean;
  /** `panel` = large surfaces such as sheets: more opaque frosted fill (native glass unchanged). */
  variant?: 'control' | 'panel';
}

/** Which glass rendering applies right now (research R14). */
export function useGlassMode(): GlassMode {
  const reduceTransparency = useReduceTransparency();
  const nativeAvailable = useMemo(() => isLiquidGlassAvailable(), []);
  if (reduceTransparency) return 'opaque';
  return nativeAvailable ? 'native' : 'frosted';
}

/**
 * The one shared glass surface for the floating controls layer (constitution Principle I, FR-026):
 * native Liquid Glass on iOS 26+, a frosted translucent fill elsewhere (no blur), and an opaque
 * surface when Reduce Transparency is on (FR-027). Never place one inside another.
 */
export function GlassSurface({
  interactive = false,
  variant = 'control',
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const { colors, scheme } = useAppTheme();
  const mode = useGlassMode();

  if (mode === 'native') {
    return (
      <GlassView
        {...rest}
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme={scheme}
        style={style}>
        {children}
      </GlassView>
    );
  }

  const surface =
    mode === 'opaque'
      ? { backgroundColor: colors.surface, borderColor: colors.border }
      : {
          backgroundColor: withAlpha(
            colors.glassFill,
            variant === 'panel' ? colors.glassPanelAlpha : colors.glassAlpha,
          ),
          borderColor: colors.glassBorder,
        };

  return (
    <View {...rest} style={[styles.border, surface, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  border: { borderWidth: StyleSheet.hairlineWidth },
});
