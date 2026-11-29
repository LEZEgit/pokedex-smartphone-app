import type { BrowseQuery } from '../../logic/applyBrowseQuery';
import {
  activeFilterCount,
  browseQueryReducer,
  INITIAL_BROWSE_QUERY,
  type BrowseQueryAction,
} from '../BrowseQueryContext';

const run = (...actions: BrowseQueryAction[]): BrowseQuery =>
  actions.reduce(browseQueryReducer, INITIAL_BROWSE_QUERY);

describe('browseQueryReducer: base forms only (data-model.md BrowseQuery.baseOnly, FR-028)', () => {
  it('setBaseOnly turns the switch on and off', () => {
    expect(run({ type: 'setBaseOnly', on: true }).baseOnly).toBe(true);
    expect(run({ type: 'setBaseOnly', on: true }, { type: 'setBaseOnly', on: false }).baseOnly).toBe(false);
  });

  it('returns the same object when nothing changes', () => {
    expect(browseQueryReducer(INITIAL_BROWSE_QUERY, { type: 'setBaseOnly', on: false })).toBe(INITIAL_BROWSE_QUERY);
    const on = run({ type: 'setBaseOnly', on: true });
    expect(browseQueryReducer(on, { type: 'setBaseOnly', on: true })).toBe(on);
  });

  it('clearFilters keeps it; clearAll resets it (US4-9)', () => {
    const s = run({ type: 'setBaseOnly', on: true }, { type: 'toggleType', typeName: 'fire' });
    expect(browseQueryReducer(s, { type: 'clearFilters' }).baseOnly).toBe(true);
    expect(browseQueryReducer(s, { type: 'clearAll' }).baseOnly).toBe(false);
  });

  it('is not counted as an active filter', () => {
    expect(activeFilterCount(run({ type: 'setBaseOnly', on: true }))).toBe(0);
  });
});
