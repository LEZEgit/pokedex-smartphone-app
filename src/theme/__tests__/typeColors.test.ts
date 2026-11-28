import { TYPE_NAMES } from '@/data/dex/types';

import { contrastRatio } from '../contrast';
import { palettes, type ColorScheme } from '../palette';
import { MIN_TEXT_CONTRAST, typeColors } from '../typeColors';

const SCHEMES: ColorScheme[] = ['light', 'dark'];

describe('type colors meet 4.5:1 contrast in both themes (SC-005, research R11)', () => {
  for (const scheme of SCHEMES) {
    describe(scheme, () => {
      it.each(TYPE_NAMES)('%s: card text on card tint', (type) => {
        const c = typeColors[scheme][type];
        expect(contrastRatio(c.onCardText, c.cardTint)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      });

      it.each(TYPE_NAMES)('%s: chip text on chip background', (type) => {
        const c = typeColors[scheme][type];
        expect(contrastRatio(c.chipText, c.chipBackground)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      });
    });
  }
});

describe('palette text and icons meet 4.5:1 (constitution Principle II incl. iconography)', () => {
  const roles = ['textPrimary', 'textSecondary', 'icon', 'error'] as const;
  const surfaces = ['background', 'surface'] as const;

  for (const scheme of SCHEMES) {
    for (const role of roles) {
      for (const surface of surfaces) {
        it(`${scheme}: ${role} on ${surface}`, () => {
          const p = palettes[scheme];
          expect(contrastRatio(p[role], p[surface])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
        });
      }
    }

    it(`${scheme}: onAccent on accent`, () => {
      const p = palettes[scheme];
      expect(contrastRatio(p.onAccent, p.accent)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });
  }
});

describe('type colors stay recognizably distinct', () => {
  it('derives a unique card tint per type in each theme', () => {
    for (const scheme of SCHEMES) {
      const tints = new Set(TYPE_NAMES.map((t) => typeColors[scheme][t].cardTint));
      expect(tints.size).toBe(TYPE_NAMES.length);
    }
  });
});
