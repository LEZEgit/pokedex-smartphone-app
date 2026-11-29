import { StyleSheet, Switch, Text } from 'react-native';

import { GlassSurface } from '@/shared/components/GlassSurface';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export interface BaseFormsToggleProps {
  value: boolean;
  onValueChange: (on: boolean) => void;
  /** True while the grid transition runs (FR-030). */
  disabled?: boolean;
}

/**
 * "Base forms only" switch on a glass pill (FR-028, FR-026). The whole pill is one accessible
 * switch; the inner native Switch is visual only, so screen readers announce a single control.
 */
export function BaseFormsToggle({ value, onValueChange, disabled = false }: BaseFormsToggleProps) {
  const { colors } = useAppTheme();
  const toggle = () => {
    if (!disabled) onValueChange(!value);
  };

  return (
    <PressableScale
      testID="browse-base-toggle"
      onPress={toggle}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel="Base forms only"
      accessibilityState={{ checked: value, disabled }}>
      <GlassSurface interactive style={[styles.pill, disabled && styles.disabled]}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Base forms only</Text>
        <Switch
          value={value}
          onValueChange={toggle}
          disabled={disabled}
          trackColor={{ true: colors.accent, false: colors.border }}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={styles.switch}
        />
      </GlassSurface>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    minHeight: tokens.layout.minTouchTarget,
    paddingLeft: tokens.spacing.md,
    paddingRight: tokens.spacing.xs,
    borderRadius: tokens.radius.pill,
  },
  disabled: { opacity: tokens.opacity.disabled },
  // No lineHeight: on iOS extra line height is added above the glyphs, which pushed the label below
  // the switch's centre. Natural line height + explicit centring keeps both on one axis.
  label: {
    fontSize: tokens.typography.label.fontSize,
    fontWeight: tokens.typography.label.fontWeight,
    alignSelf: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  switch: { alignSelf: 'center' },
});
