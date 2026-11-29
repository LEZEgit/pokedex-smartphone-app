import { tokens } from '../tokens';

describe('US4 tokens (T106)', () => {
  it('keeps the stacked edges thin (a deck, not a row of footers; T121)', () => {
    expect(tokens.layout.carouselPeek).toBeLessThan(tokens.layout.minTouchTarget);
  });

  it('makes cards less rounded than large surfaces (T123)', () => {
    expect(tokens.radius.card).toBeLessThan(tokens.radius.lg);
  });

  it('keeps the base-forms transition within SC-008 (0.6 s)', () => {
    expect(tokens.motion.collapseDuration).toBeLessThanOrEqual(600);
  });

  it('keeps closing the stack (reshuffle + fly back) within SC-008 (0.6 s)', () => {
    expect(tokens.motion.carouselRestack + tokens.motion.carouselDuration).toBeLessThanOrEqual(600);
    expect(tokens.motion.carouselDuration).toBeLessThanOrEqual(600);
  });

  it('dims and shrinks rather than hiding evolved cards', () => {
    expect(tokens.motion.collapsedDim).toBeGreaterThan(0);
    expect(tokens.motion.collapsedDim).toBeLessThan(1);
    expect(tokens.motion.collapsedScale).toBeGreaterThan(0);
    expect(tokens.motion.collapsedScale).toBeLessThan(1);
  });
});
