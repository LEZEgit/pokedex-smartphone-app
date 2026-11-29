import type { BrowseQuery } from '../../logic/applyBrowseQuery';
import {
  activeFilterCount,
  browseQueryReducer,
  canAddType,
  INITIAL_BROWSE_QUERY,
  type BrowseQueryAction,
} from '../BrowseQueryContext';

const run = (...actions: BrowseQueryAction[]): BrowseQuery =>
  actions.reduce(browseQueryReducer, INITIAL_BROWSE_QUERY);

describe('browseQueryReducer: filters (data-model.md BrowseQuery.types / .generation)', () => {
  it('toggleType adds and removes', () => {
    expect(run({ type: 'toggleType', typeName: 'fire' }).types).toEqual(['fire']);
    expect(run({ type: 'toggleType', typeName: 'fire' }, { type: 'toggleType', typeName: 'fire' }).types).toEqual(
      [],
    );
  });

  it('ignores a third type (FR-011) and returns the same state', () => {
    const two = run({ type: 'toggleType', typeName: 'fire' }, { type: 'toggleType', typeName: 'flying' });
    expect(browseQueryReducer(two, { type: 'toggleType', typeName: 'water' })).toBe(two);
    expect(two.types).toEqual(['fire', 'flying']);
  });

  it('removeType removes only that type', () => {
    const s = run(
      { type: 'toggleType', typeName: 'fire' },
      { type: 'toggleType', typeName: 'flying' },
      { type: 'removeType', typeName: 'fire' },
    );
    expect(s.types).toEqual(['flying']);
  });

  it('setGeneration sets and clears (null = all generations)', () => {
    expect(run({ type: 'setGeneration', generation: 3 }).generation).toBe(3);
    expect(run({ type: 'setGeneration', generation: 3 }, { type: 'setGeneration', generation: null }).generation).toBe(
      null,
    );
  });

  it('clearFilters keeps the search text', () => {
    const s = run(
      { type: 'setText', text: 'char' },
      { type: 'toggleType', typeName: 'fire' },
      { type: 'setGeneration', generation: 1 },
      { type: 'clearFilters' },
    );
    expect(s).toEqual({ text: 'char', types: [], generation: null, baseOnly: false });
  });

  it('clearAll clears text and filters', () => {
    const s = run({ type: 'setText', text: 'char' }, { type: 'toggleType', typeName: 'fire' }, { type: 'clearAll' });
    expect(s).toBe(INITIAL_BROWSE_QUERY);
  });

  it('derives activeFilterCount and canAddType', () => {
    expect(activeFilterCount(INITIAL_BROWSE_QUERY)).toBe(0);
    expect(canAddType(INITIAL_BROWSE_QUERY)).toBe(true);
    const s = run(
      { type: 'toggleType', typeName: 'fire' },
      { type: 'toggleType', typeName: 'flying' },
      { type: 'setGeneration', generation: 6 },
    );
    expect(activeFilterCount(s)).toBe(3);
    expect(canAddType(s)).toBe(false);
  });
});
