import { tokens } from '@/theme/tokens';

import { columnsForWidth } from '../columns';

describe('columnsForWidth (FR-004, minCardWidth = 180)', () => {
  it('uses the 180 pt token', () => {
    expect(tokens.layout.minCardWidth).toBe(180);
  });

  it.each([
    [200, 2], // tiny screens clamp to the 2-column minimum
    [360, 2], // small Android phone
    [430, 2], // large phone
    [744, 4], // iPad mini portrait
    [834, 4], // iPad Air/Pro 11" portrait
    [1024, 5], // iPad Pro 12.9" portrait
    [2000, 6], // clamps to the maximum
  ])('%i pt → %i columns', (width, cols) => {
    expect(columnsForWidth(width)).toBe(cols);
  });
});
