import { browseQueryReducer, INITIAL_BROWSE_QUERY } from '../BrowseQueryContext';

describe('browseQueryReducer (data-model.md BrowseQuery actions)', () => {
  it('starts with no search', () => {
    expect(INITIAL_BROWSE_QUERY).toEqual({ text: '', types: [], generation: null, baseOnly: false });
  });

  it('setText stores the raw text (whitespace is interpreted by applyBrowseQuery)', () => {
    const s = browseQueryReducer(INITIAL_BROWSE_QUERY, { type: 'setText', text: ' Char' });
    expect(s.text).toBe(' Char');
  });

  it('clearAll resets the search', () => {
    const s1 = browseQueryReducer(INITIAL_BROWSE_QUERY, { type: 'setText', text: 'pika' });
    expect(browseQueryReducer(s1, { type: 'clearAll' })).toEqual(INITIAL_BROWSE_QUERY);
  });

  it('returns the same state object when nothing changes', () => {
    expect(browseQueryReducer(INITIAL_BROWSE_QUERY, { type: 'clearAll' })).toBe(INITIAL_BROWSE_QUERY);
    const s1 = browseQueryReducer(INITIAL_BROWSE_QUERY, { type: 'setText', text: 'x' });
    expect(browseQueryReducer(s1, { type: 'setText', text: 'x' })).toBe(s1);
  });
});
