import { composite, contrastRatio, withAlpha } from '../contrast';
import { palettes, type ColorScheme } from '../palette';
import { MIN_TEXT_CONTRAST } from '../typeColors';

const SCHEMES: ColorScheme[] = ['light', 'dark'];
/** The extreme backdrops anything can scroll under the glass (constitution Principle II). */
const BACKDROPS = ['#FFFFFF', '#000000'] as const;
const ROLES = ['textPrimary', 'textSecondary', 'icon'] as const;

describe('composite / withAlpha', () => {
  it('blends a fill over a backdrop by alpha', () => {
    expect(composite('#FFFFFF', 1, '#000000')).toBe('#FFFFFF');
    expect(composite('#FFFFFF', 0, '#000000')).toBe('#000000');
    expect(composite('#FFFFFF', 0.5, '#000000')).toBe('#808080');
  });

  it('formats rgba for React Native', () => {
    expect(withAlpha('#FF8000', 0.5)).toBe('rgba(255, 128, 0, 0.5)');
  });
});

describe('text and icons on frosted glass meet 4.5:1 over any backdrop (FR-027)', () => {
  for (const scheme of SCHEMES) {
    for (const backdrop of BACKDROPS) {
      for (const role of ROLES) {
        it(`${scheme}: ${role} on glass over ${backdrop}`, () => {
          const p = palettes[scheme];
          for (const alpha of [p.glassAlpha, p.glassPanelAlpha]) {
            const surface = composite(p.glassFill, alpha, backdrop);
            expect(contrastRatio(p[role], surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
          }
        });
      }
    }
  }

  it('keeps the glass actually translucent', () => {
    for (const scheme of SCHEMES) {
      expect(palettes[scheme].glassAlpha).toBeGreaterThan(0.5);
      expect(palettes[scheme].glassAlpha).toBeLessThan(1);
    }
  });
});
