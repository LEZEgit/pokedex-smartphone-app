import { fireEvent, render, screen } from '@testing-library/react-native';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { BrowseScreen } from '../BrowseScreen';
import { BrowseQueryProvider } from '../state/BrowseQueryContext';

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
  entry(4, 'Charmander', ['fire']),
  entry(5, 'Charmeleon', ['fire']),
  entry(25, 'Pikachu', ['electric']),
];

const renderScreen = () =>
  render(
    <BrowseQueryProvider>
      <BrowseScreen />
    </BrowseQueryProvider>,
  );

describe('BrowseScreen search (US2, FR-007–FR-010, FR-019)', () => {
  beforeEach(() => mockUseDexIndex.mockReturnValue({ status: 'ready', entries: ENTRIES }));

  it('has an accessible search field', async () => {
    await renderScreen();
    const input = screen.getByTestId('browse-search');
    expect(input.props.accessibilityLabel).toBe('Search Pokémon by name or number');
    expect(input.props.autoCorrect).toBe(false);
    expect(input.props.returnKeyType).toBe('search');
  });

  it('narrows the grid as the user types', async () => {
    await renderScreen();
    expect(await screen.findByTestId('pokemon-card-1')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('browse-search'), 'char');
    expect(await screen.findByTestId('pokemon-card-4')).toBeTruthy();
    expect(screen.getByTestId('pokemon-card-5')).toBeTruthy();
    expect(screen.queryByTestId('pokemon-card-1')).toBeNull();
    expect(screen.queryByTestId('pokemon-card-25')).toBeNull();
  });

  it('shows an empty state naming the search, whose action restores the full grid', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('browse-search'), 'zzz');

    const empty = await screen.findByTestId('browse-empty');
    expect(empty).toBeTruthy();
    expect(screen.getByText(/zzz/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('browse-empty-clear'));
    expect(await screen.findByTestId('pokemon-card-1')).toBeTruthy();
    expect(screen.getByTestId('browse-search').props.value).toBe('');
  });

  it('shows a clear button only when there is text, and it empties the field', async () => {
    await renderScreen();
    expect(screen.queryByTestId('browse-search-clear')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('browse-search'), 'pika');
    const clear = screen.getByTestId('browse-search-clear');
    expect(clear.props.accessibilityLabel).toBe('Clear search');

    await fireEvent.press(clear);
    expect(screen.getByTestId('browse-search').props.value).toBe('');
    expect(await screen.findByTestId('pokemon-card-1')).toBeTruthy();
  });
});
