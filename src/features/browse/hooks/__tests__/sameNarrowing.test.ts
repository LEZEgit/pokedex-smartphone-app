import { EMPTY_QUERY } from '../../logic/applyBrowseQuery';
import { sameNarrowing } from '../useBaseFormsTransition';

// The browse screen scrolls to the top when search text or filters change (US2-6), but keeps the
// user's place when only "Base forms only" flips (FR-030). `sameNarrowing` is that gate.
describe('sameNarrowing (FR-030 vs US2-6)', () => {
  it('ignores the base-forms switch, so toggling it keeps the scroll position', () => {
    expect(sameNarrowing(EMPTY_QUERY, { ...EMPTY_QUERY, baseOnly: true })).toBe(true);
    expect(
      sameNarrowing({ ...EMPTY_QUERY, text: 'char', types: ['fire'] }, { ...EMPTY_QUERY, text: 'char', types: ['fire'], baseOnly: true }),
    ).toBe(true);
  });

  it('detects search and filter changes, which return the grid to the top', () => {
    expect(sameNarrowing(EMPTY_QUERY, { ...EMPTY_QUERY, text: 'c' })).toBe(false);
    expect(sameNarrowing(EMPTY_QUERY, { ...EMPTY_QUERY, types: ['fire'] })).toBe(false);
    expect(sameNarrowing({ ...EMPTY_QUERY, types: ['fire', 'flying'] }, { ...EMPTY_QUERY, types: ['flying', 'fire'] })).toBe(false);
    expect(sameNarrowing(EMPTY_QUERY, { ...EMPTY_QUERY, generation: 1 })).toBe(false);
  });
});
