import { fireEvent, render, screen } from '@testing-library/react-native';

import { TYPE_NAMES, type DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { BrowseQueryProvider } from '../../state/BrowseQueryContext';
import { FilterSheet } from '../FilterSheet';

jest.mock('@/data/dex/useDexIndex', () => ({ useDexIndex: jest.fn() }));
const mockUseDexIndex = useDexIndex as jest.MockedFunction<typeof useDexIndex>;

const entry = (number: number, name: string, types: DexEntry['types'], generation: DexEntry['generation']): DexEntry => ({
  number,
  slug: name.toLowerCase(),
  name,
  types,
  generation,
  searchKey: name.toLowerCase(),
});

const ENTRIES: DexEntry[] = [
  entry(4, 'Charmander', ['fire'], 1),
  entry(6, 'Charizard', ['fire', 'flying'], 1),
  entry(25, 'Pikachu', ['electric'], 1),
  entry(255, 'Torchic', ['fire'], 3),
];

const renderSheet = (onClose = jest.fn()) =>
  render(
    <BrowseQueryProvider>
      <FilterSheet onClose={onClose} />
    </BrowseQueryProvider>,
  );

describe('FilterSheet (FR-011, FR-012, FR-014a; contracts/ui-browse.md)', () => {
  beforeEach(() => mockUseDexIndex.mockReturnValue({ status: 'ready', entries: ENTRIES }));

  it('shows all 18 types as checkboxes', async () => {
    await renderSheet();
    for (const type of TYPE_NAMES) {
      const chip = screen.getByTestId(`filter-type-${type}`);
      expect(chip.props.accessibilityRole).toBe('checkbox');
      expect(chip.props.accessibilityState).toMatchObject({ checked: false, disabled: false });
    }
  });

  it('allows two types, then disables the rest and shows the limit hint', async () => {
    await renderSheet();
    expect(screen.queryByTestId('filter-type-limit')).toBeNull();

    await fireEvent.press(screen.getByTestId('filter-type-fire'));
    await fireEvent.press(screen.getByTestId('filter-type-flying'));

    expect(screen.getByTestId('filter-type-fire').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('filter-type-water').props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId('filter-type-limit')).toBeTruthy();

    // A selected type can still be removed.
    expect(screen.getByTestId('filter-type-fire').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('offers All + 9 generations as radios with region labels', async () => {
    await renderSheet();
    const all = screen.getByTestId('filter-gen-all');
    expect(all.props.accessibilityRole).toBe('radio');
    expect(all.props.accessibilityState).toMatchObject({ checked: true });
    for (let g = 1; g <= 9; g++) expect(screen.getByTestId(`filter-gen-${g}`)).toBeTruthy();
    expect(screen.getByTestId('filter-gen-3').props.accessibilityLabel).toBe('Generation III – Hoenn');

    await fireEvent.press(screen.getByTestId('filter-gen-3'));
    expect(screen.getByTestId('filter-gen-3').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('filter-gen-all').props.accessibilityState).toMatchObject({ checked: false });
  });

  it('updates the live result count as filters change', async () => {
    await renderSheet();
    expect(screen.getByTestId('filter-result-count')).toHaveTextContent('4 Pokémon match');

    await fireEvent.press(screen.getByTestId('filter-type-fire'));
    expect(screen.getByTestId('filter-result-count')).toHaveTextContent('3 Pokémon match');

    await fireEvent.press(screen.getByTestId('filter-gen-3'));
    expect(screen.getByTestId('filter-result-count')).toHaveTextContent('1 Pokémon match');
    expect(screen.getByTestId('filter-show-results')).toHaveTextContent('Show 1 result');
  });

  it('closes via "Show results"', async () => {
    const onClose = jest.fn();
    await renderSheet(onClose);
    await fireEvent.press(screen.getByTestId('filter-show-results'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
