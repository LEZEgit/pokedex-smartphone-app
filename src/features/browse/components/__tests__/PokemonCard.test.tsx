import { fireEvent, render, screen } from '@testing-library/react-native';

import type { DexEntry } from '@/data/dex/types';

import { PokemonCard } from '../PokemonCard';

const pikachu: DexEntry = {
  number: 25,
  slug: 'pikachu',
  name: 'Pikachu',
  types: ['electric'],
  generation: 1,
  searchKey: 'pikachu',
};

const charizard: DexEntry = {
  number: 6,
  slug: 'charizard',
  name: 'Charizard',
  types: ['fire', 'flying'],
  generation: 1,
  searchKey: 'charizard',
};

describe('PokemonCard', () => {
  it('shows the formatted number, name and one chip per type in order', async () => {
    await render(<PokemonCard entry={charizard} />);
    expect(screen.getByText('#0006')).toBeTruthy();
    expect(screen.getByText('Charizard')).toBeTruthy();
    const chips = screen.getAllByTestId(/^type-chip-/);
    expect(chips.map((c) => c.props.testID)).toEqual(['type-chip-fire', 'type-chip-flying']);
    expect(screen.getByText('Fire')).toBeTruthy();
    expect(screen.getByText('Flying')).toBeTruthy();
  });

  it('has the accessibility label and role from contracts/ui-browse.md', async () => {
    await render(<PokemonCard entry={charizard} />);
    const card = screen.getByTestId('pokemon-card-6');
    expect(card.props.accessibilityRole).toBe('button');
    expect(card.props.accessibilityLabel).toBe('Charizard, number 6, Fire and Flying type');
  });

  it('labels single-type Pokémon correctly', async () => {
    await render(<PokemonCard entry={pikachu} />);
    expect(screen.getByTestId('pokemon-card-25').props.accessibilityLabel).toBe(
      'Pikachu, number 25, Electric type',
    );
  });

  it('shows a retry placeholder when artwork fails, and re-requests it on press (FR-018)', async () => {
    await render(<PokemonCard entry={pikachu} />);
    const artwork = screen.getByTestId('pokemon-card-25-artwork');
    await fireEvent(artwork, 'error', { nativeEvent: { error: 'network' } });

    expect(screen.queryByTestId('pokemon-card-25-artwork')).toBeNull();
    const retry = screen.getByTestId('pokemon-card-25-retry');
    expect(retry.props.accessibilityLabel).toBe('Artwork unavailable, tap to retry');
    // Number, name and type stay visible while artwork is unavailable.
    expect(screen.getByText('#0025')).toBeTruthy();
    expect(screen.getByText('Pikachu')).toBeTruthy();
    expect(screen.getByText('Electric')).toBeTruthy();

    await fireEvent.press(retry);
    expect(screen.getByTestId('pokemon-card-25-artwork')).toBeTruthy();
    expect(screen.queryByTestId('pokemon-card-25-retry')).toBeNull();
  });

  it('announces unavailable artwork and lets the card itself retry (screen-reader path)', async () => {
    await render(<PokemonCard entry={pikachu} />);
    await fireEvent(screen.getByTestId('pokemon-card-25-artwork'), 'error', { nativeEvent: { error: 'network' } });
    const card = screen.getByTestId('pokemon-card-25');
    expect(card.props.accessibilityLabel).toBe('Pikachu, number 25, Electric type, artwork unavailable');
    await fireEvent.press(card);
    expect(screen.getByTestId('pokemon-card-25-artwork')).toBeTruthy();
  });
});
