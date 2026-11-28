import { EMPTY_QUERY } from '../../logic/applyBrowseQuery';
import { effectiveQuery } from '../useVisiblePokemon';

/** T093: clearing must never show "No Pokémon match “”" while the deferred query catches up. */
describe('effectiveQuery (T093)', () => {
  it('uses the live (cleared) query immediately, skipping the stale deferred one', () => {
    const live = EMPTY_QUERY;
    const deferred = { ...EMPTY_QUERY, text: 'zzz' };
    expect(effectiveQuery(live, deferred)).toBe(live);
  });

  it('uses the deferred query while a search or filter is active (keeps typing responsive)', () => {
    const live = { ...EMPTY_QUERY, text: 'char' };
    const deferred = { ...EMPTY_QUERY, text: 'cha' };
    expect(effectiveQuery(live, deferred)).toBe(deferred);
  });
});
