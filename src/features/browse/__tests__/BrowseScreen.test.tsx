import { fireEvent, render, screen } from '@testing-library/react-native';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex, type DexIndexResult } from '@/data/dex/useDexIndex';

import { BrowseScreen } from '../BrowseScreen';
import { PokemonGrid } from '../components/PokemonGrid';

jest.mock('@/data/dex/useDexIndex', () => ({ useDexIndex: jest.fn() }));
const mockUseDexIndex = useDexIndex as jest.MockedFunction<typeof useDexIndex>;

const entry = (number: number, name: string, types: DexEntry['types']): DexEntry => ({
  number,
  slug: name.toLowerCase(),
  name,
  types,
  generation: 1,
  searchKey: name.toLowerCase(),
});

const ENTRIES: DexEntry[] = [
  entry(1, 'Bulbasaur', ['grass', 'poison']),
  entry(2, 'Ivysaur', ['grass', 'poison']),
  entry(3, 'Venusaur', ['grass', 'poison']),
];

const setIndex = (result: DexIndexResult) => mockUseDexIndex.mockReturnValue(result);

describe('BrowseScreen states (FR-015, FR-017)', () => {
  it('shows the skeleton while the index loads', async () => {
    setIndex({ status: 'loading' });
    await render(<BrowseScreen />);
    const skeleton = screen.getByTestId('browse-skeleton');
    expect(skeleton.props.accessibilityLabel).toBe('Loading Pokémon');
    expect(screen.queryByTestId('browse-grid')).toBeNull();
  });

  it('shows a full-screen error whose Retry calls retry()', async () => {
    const retry = jest.fn();
    setIndex({ status: 'error', error: new Error('offline'), retry });
    await render(<BrowseScreen />);
    expect(screen.getByTestId('browse-error')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('browse-error-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the grid starting with #0001 when ready', async () => {
    setIndex({ status: 'ready', entries: ENTRIES });
    await render(<BrowseScreen />);
    expect(screen.getByTestId('browse-grid')).toBeTruthy();
    expect(await screen.findByTestId('pokemon-card-1')).toBeTruthy();
  });
});

describe('PokemonGrid end-of-list marker (US1-4)', () => {
  it('renders the end marker after the last card', async () => {
    await render(<PokemonGrid items={ENTRIES} />);
    expect(await screen.findByTestId('pokemon-card-3')).toBeTruthy();
    expect(screen.getByTestId('browse-end')).toBeTruthy();
  });
});
