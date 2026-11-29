import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { BrowseScreen } from '../BrowseScreen';
import { BrowseQueryProvider } from '../state/BrowseQueryContext';
import { LineTransitionProvider } from '../state/LineTransitionContext';

jest.mock('@/data/dex/useDexIndex', () => ({ useDexIndex: jest.fn() }));
const mockUseDexIndex = useDexIndex as jest.MockedFunction<typeof useDexIndex>;

jest.mock('expo-router', () => ({
  __esModule: true,
  ...jest.requireActual('expo-router'),
  router: { push: jest.fn(), back: jest.fn() },
}));
const mockPush = router.push as jest.Mock;

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}));
const mockReducedMotion = useReducedMotion as jest.Mock;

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
  entry(4, 'Charmander', ['fire']),
  entry(5, 'Charmeleon', ['fire']),
  entry(25, 'Pikachu', ['electric']),
  entry(132, 'Ditto', ['normal']),
];

const renderScreen = () =>
  render(
    <BrowseQueryProvider>
      <LineTransitionProvider>
        <BrowseScreen />
      </LineTransitionProvider>
    </BrowseQueryProvider>,
  );

describe('BrowseScreen: base forms only (US4, FR-028–FR-031)', () => {
  beforeEach(() => {
    mockUseDexIndex.mockReturnValue({ status: 'ready', entries: ENTRIES });
    mockReducedMotion.mockReturnValue(false);
    mockPush.mockClear();
  });

  it('offers an accessible "Base forms only" switch, off by default', async () => {
    await renderScreen();
    const toggle = screen.getByTestId('browse-base-toggle');
    expect(toggle.props.accessibilityRole).toBe('switch');
    expect(toggle.props.accessibilityLabel).toBe('Base forms only');
    expect(toggle.props.accessibilityState).toMatchObject({ checked: false });
  });

  it('turning it on keeps only base forms and checks the switch (US4-1)', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));

    await waitFor(() => expect(screen.queryByTestId('pokemon-card-2')).toBeNull());
    expect(screen.getByTestId('pokemon-card-1')).toBeTruthy();
    expect(screen.getByTestId('pokemon-card-4')).toBeTruthy();
    expect(screen.getByTestId('pokemon-card-132')).toBeTruthy();
    expect(screen.queryByTestId('pokemon-card-25')).toBeNull(); // Pichu (#0172) is its base
    expect(screen.getByTestId('browse-base-toggle').props.accessibilityState).toMatchObject({ checked: true });
  });

  it('animates with an overlay and disables the switch until it finishes (FR-030)', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));

    // The overlay is hidden from screen readers (decorative), so include hidden elements.
    const hidden = { includeHiddenElements: true };
    expect(await screen.findByTestId('grid-transition-overlay', hidden)).toBeTruthy();
    expect(screen.getByTestId('browse-base-toggle').props.accessibilityState).toMatchObject({ disabled: true });

    await waitFor(() => expect(screen.queryByTestId('grid-transition-overlay', hidden)).toBeNull(), {
      timeout: 3000,
    });
    expect(screen.getByTestId('browse-base-toggle').props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('ends the transition at once when the search changes mid-animation (research R16, M3)', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));
    const hidden = { includeHiddenElements: true };
    expect(await screen.findByTestId('grid-transition-overlay', hidden)).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('browse-search'), 'char');
    await waitFor(() => expect(screen.queryByTestId('grid-transition-overlay', hidden)).toBeNull(), {
      timeout: 300, // well before the transition's own duration
    });
    expect(await screen.findByTestId('pokemon-card-4')).toBeTruthy();
  });

  it('uses no overlay under reduced motion (US4-10)', async () => {
    mockReducedMotion.mockReturnValue(true);
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));

    await waitFor(() => expect(screen.queryByTestId('pokemon-card-2')).toBeNull());
    expect(screen.queryByTestId('grid-transition-overlay', { includeHiddenElements: true })).toBeNull();
  });

  it('shows a stack hint on bases with evolutions and opens the evolution stack (FR-031)', async () => {
    mockReducedMotion.mockReturnValue(true);
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));
    await waitFor(() => expect(screen.queryByTestId('pokemon-card-2')).toBeNull());

    expect(screen.getByTestId('pokemon-card-1-stack')).toBeTruthy();
    const bulbasaur = screen.getByTestId('pokemon-card-1');
    expect(bulbasaur.props.accessibilityLabel).toMatch(/, 2 evolutions$/);
    expect(bulbasaur.props.accessibilityHint).toBe('Shows its evolution line');

    await act(async () => {
      fireEvent.press(bulbasaur);
    });
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({ pathname: '/line/[base]', params: { base: '1' } }),
    );
  });

  it('gives Pokémon that do not evolve no stack and no stack navigation', async () => {
    mockReducedMotion.mockReturnValue(true);
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));
    await waitFor(() => expect(screen.queryByTestId('pokemon-card-2')).toBeNull());

    expect(screen.queryByTestId('pokemon-card-132-stack')).toBeNull();
    await fireEvent.press(screen.getByTestId('pokemon-card-132'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('names the switch in the empty state, whose action turns it off (US4-9)', async () => {
    mockReducedMotion.mockReturnValue(true);
    await renderScreen();
    await fireEvent.press(screen.getByTestId('browse-base-toggle'));
    await fireEvent.changeText(screen.getByTestId('browse-search'), 'pikachu');

    expect(await screen.findByTestId('browse-empty')).toBeTruthy();
    expect(screen.getByText(/with Base forms only on/)).toBeTruthy();
    expect(screen.getByText('Clear all')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('browse-empty-clear'));
    expect(await screen.findByTestId('pokemon-card-25')).toBeTruthy();
    expect(screen.getByTestId('browse-base-toggle').props.accessibilityState).toMatchObject({ checked: false });
  });
});
