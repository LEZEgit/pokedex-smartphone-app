import type { FlashListRef } from '@shopify/flash-list';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex, type DexIndexResult } from '@/data/dex/useDexIndex';

import { BrowseScreen } from '../BrowseScreen';
import { BrowseQueryProvider } from '../state/BrowseQueryContext';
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
    await render(
      <BrowseQueryProvider>
        <BrowseScreen />
      </BrowseQueryProvider>,
    );
    const skeleton = screen.getByTestId('browse-skeleton');
    expect(skeleton.props.accessibilityLabel).toBe('Loading Pokémon');
    expect(screen.queryByTestId('browse-grid')).toBeNull();
  });

  it('shows a full-screen error whose Retry calls retry()', async () => {
    const retry = jest.fn();
    setIndex({ status: 'error', error: new Error('offline'), retry });
    await render(
      <BrowseQueryProvider>
        <BrowseScreen />
      </BrowseQueryProvider>,
    );
    expect(screen.getByTestId('browse-error')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('browse-error-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the grid starting with #0001 when ready', async () => {
    setIndex({ status: 'ready', entries: ENTRIES });
    await render(
      <BrowseQueryProvider>
        <BrowseScreen />
      </BrowseQueryProvider>,
    );
    expect(screen.getByTestId('browse-grid')).toBeTruthy();
    expect(await screen.findByTestId('pokemon-card-1')).toBeTruthy();
  });
});

describe('PokemonGrid end-of-list marker (US1-4, FR-005, T086)', () => {
  it('renders the end marker after the last card', async () => {
    await render(<PokemonGrid items={ENTRIES} />);
    expect(await screen.findByTestId('pokemon-card-3')).toBeTruthy();
    expect(screen.getByTestId('browse-end')).toBeTruthy();
  });

  it('is an understated button that scrolls the grid back to the top', async () => {
    const listRef = createRef<FlashListRef<DexEntry>>();
    await render(<PokemonGrid items={ENTRIES} ref={listRef} />);
    await screen.findByTestId('pokemon-card-3');
    const scrollToOffset = jest.spyOn(listRef.current as FlashListRef<DexEntry>, 'scrollToOffset');

    const end = screen.getByTestId('browse-end');
    expect(end.props.accessibilityRole).toBe('button');
    expect(end.props.accessibilityLabel).toBe('End of Pokédex');
    expect(end.props.accessibilityHint).toBe('Scrolls back to the top');

    await fireEvent.press(end);
    expect(scrollToOffset).toHaveBeenCalledWith({ offset: 0, animated: true });
  });
});
