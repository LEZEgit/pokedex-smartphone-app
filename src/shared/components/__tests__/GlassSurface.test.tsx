import { render, screen, waitFor } from '@testing-library/react-native';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';

import { withAlpha } from '@/theme/contrast';
import { palettes } from '@/theme/palette';

import { GlassSurface } from '../GlassSurface';

const mockGlassAvailable = isLiquidGlassAvailable as jest.MockedFunction<typeof isLiquidGlassAvailable>;
const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe('GlassSurface (FR-026, FR-027, research R14)', () => {
  beforeEach(() => {
    mockGlassAvailable.mockReturnValue(false);
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false);
  });
  afterEach(() => jest.restoreAllMocks());

  it('renders the frosted fallback (translucent fill + highlight border) without native glass', async () => {
    await render(
      <GlassSurface testID="g">
        <Text>Hi</Text>
      </GlassSurface>,
    );
    const p = palettes.light;
    expect(flat('g').backgroundColor).toBe(withAlpha(p.glassFill, p.glassAlpha));
    expect(flat('g').borderColor).toBe(p.glassBorder);
    expect(screen.getByText('Hi')).toBeTruthy();
  });

  it('renders native Liquid Glass where available, interactive for controls', async () => {
    mockGlassAvailable.mockReturnValue(true);
    await render(<GlassSurface testID="g" interactive />);
    const host = screen.getByTestId('g');
    expect(host.props.glassEffectStyle).toBe('regular');
    expect(host.props.isInteractive).toBe(true);
  });

  it('renders opaque when Reduce Transparency is on, even where native glass exists', async () => {
    mockGlassAvailable.mockReturnValue(true);
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(true);
    await render(<GlassSurface testID="g" />);
    await waitFor(() => expect(flat('g').backgroundColor).toBe(palettes.light.surface));
    expect(screen.getByTestId('g').props.glassEffectStyle).toBeUndefined();
  });
});
