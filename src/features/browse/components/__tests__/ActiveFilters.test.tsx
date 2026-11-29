import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { BrowseQueryProvider, useBrowseQuery } from '../../state/BrowseQueryContext';
import { ActiveFilterChips } from '../ActiveFilterChips';
import { FilterButton } from '../FilterButton';

/** Test harness: buttons to set filters, plus the components under test. */
function Harness({ onOpen = jest.fn() }: { onOpen?: () => void }) {
  const { query, toggleType, setGeneration, activeFilterCount } = useBrowseQuery();
  return (
    <>
      <Text testID="set-fire" onPress={() => toggleType('fire')}>fire</Text>
      <Text testID="set-flying" onPress={() => toggleType('flying')}>flying</Text>
      <Text testID="set-gen3" onPress={() => setGeneration(3)}>gen3</Text>
      <Text testID="state">{JSON.stringify(query)}</Text>
      <FilterButton count={activeFilterCount} onPress={onOpen} />
      <ActiveFilterChips />
    </>
  );
}

const renderHarness = (onOpen?: () => void) =>
  render(
    <BrowseQueryProvider>
      <Harness onOpen={onOpen} />
    </BrowseQueryProvider>,
  );

describe('FilterButton (FR-014a)', () => {
  it('labels the active filter count and opens the sheet', async () => {
    const onOpen = jest.fn();
    await renderHarness(onOpen);
    const button = screen.getByTestId('browse-filter-button');
    expect(button.props.accessibilityLabel).toBe('Filters');

    await fireEvent.press(screen.getByTestId('set-fire'));
    await fireEvent.press(screen.getByTestId('set-gen3'));
    expect(screen.getByTestId('browse-filter-button').props.accessibilityLabel).toBe('Filters, 2 active');

    await fireEvent.press(screen.getByTestId('browse-filter-button'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('ActiveFilterChips (FR-014)', () => {
  it('is hidden when no filters are active', async () => {
    await renderHarness();
    expect(screen.queryByTestId('active-filters-clear')).toBeNull();
  });

  it('shows one removable chip per filter, and removing one keeps the others', async () => {
    await renderHarness();
    await fireEvent.press(screen.getByTestId('set-fire'));
    await fireEvent.press(screen.getByTestId('set-flying'));
    await fireEvent.press(screen.getByTestId('set-gen3'));

    const fire = screen.getByTestId('active-filter-type-fire');
    expect(fire.props.accessibilityLabel).toBe('Remove Fire filter');
    expect(screen.getByTestId('active-filter-gen-3').props.accessibilityLabel).toBe('Remove Generation III filter');

    await fireEvent.press(fire);
    expect(screen.queryByTestId('active-filter-type-fire')).toBeNull();
    expect(screen.getByTestId('active-filter-type-flying')).toBeTruthy();
    expect(screen.getByTestId('active-filter-gen-3')).toBeTruthy();
  });

  it('"Clear all" clears every filter', async () => {
    await renderHarness();
    await fireEvent.press(screen.getByTestId('set-fire'));
    await fireEvent.press(screen.getByTestId('set-gen3'));
    await fireEvent.press(screen.getByTestId('active-filters-clear'));
    expect(screen.getByTestId('state')).toHaveTextContent('{"text":"","types":[],"generation":null,"baseOnly":false}');
    expect(screen.queryByTestId('active-filters-clear')).toBeNull();
  });
});
