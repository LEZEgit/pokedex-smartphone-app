import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { DexEntry } from '@/data/dex/types';
import { relativeLuminance } from '@/theme/contrast';

import { PokemonCard } from '../PokemonCard';

const charmander: DexEntry = {
  number: 4,
  slug: 'charmander',
  name: 'Charmander',
  types: ['fire'],
  generation: 1,
  searchKey: 'charmander',
};

const TINT = '#F4A261';

describe('PokemonCard stacked-cards hint (FR-031, T127)', () => {
  it('shades each edge darker than its tint, deeper edges darker still', async () => {
    await render(<PokemonCard entry={charmander} stackTints={[TINT, TINT]} evolutions={2} onOpenStack={() => {}} />);
    const stack = screen.getByTestId('pokemon-card-4-stack', { includeHiddenElements: true });
    const edges = (stack.children as unknown as { props: { style: unknown } }[]).map(
      (edge) => StyleSheet.flatten(edge.props.style as never) as { backgroundColor: string },
    );

    expect(edges).toHaveLength(2);
    const [first, second] = edges.map((e) => relativeLuminance(e.backgroundColor));
    expect(first).toBeLessThan(relativeLuminance(TINT));
    expect(second).toBeLessThan(first as number);
  });
});
