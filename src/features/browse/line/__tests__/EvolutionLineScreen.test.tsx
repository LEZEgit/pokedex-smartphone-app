import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import type { DexEntry } from '@/data/dex/types';
import { useDexIndex } from '@/data/dex/useDexIndex';

import { classifyStackTap, stackMetrics, stackTapZoneHeight } from '../EvolutionCarousel';
import { EvolutionLineScreen } from '../EvolutionLineScreen';

jest.mock('@/data/dex/useDexIndex', () => ({ useDexIndex: jest.fn() }));
const mockUseDexIndex = useDexIndex as jest.MockedFunction<typeof useDexIndex>;

// Not inside a navigator in tests: stub the navigation hooks the screen uses.
jest.mock('expo-router', () => ({
  __esModule: true,
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: jest.fn(),
  usePreventRemove: jest.fn(),
}));
const mockBack = router.back as jest.Mock;
const mockPush = router.push as jest.Mock;
const mockParams = useLocalSearchParams as jest.Mock;

// Reduced motion on: open/close are plain fades, so behaviour is immediate and deterministic.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => true),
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
  entry(25, 'Pikachu', ['electric']),
  entry(132, 'Ditto', ['normal']),
];

const hidden = { includeHiddenElements: true };

// Jest's window is 750 × 1334; taps land at points derived from the same stack geometry.
const WINDOW = { width: 750, height: 1334 };
const M = stackMetrics(WINDOW.width, WINDOW.height);
const ZONE = stackTapZoneHeight();
const POINTS = {
  front: { x: WINDOW.width / 2, y: WINDOW.height / 2 },
  above: { x: WINDOW.width / 2, y: M.slotTop - ZONE / 2 },
  below: { x: WINDOW.width / 2, y: M.slotTop + M.cardHeight + ZONE / 2 },
  corner: { x: 8, y: 8 },
  beside: { x: 4, y: WINDOW.height / 2 },
};

/** A raw touch on the stack screen: still and short = a tap; `dy` moves it (a drag, not a tap). */
async function touch(point: { x: number; y: number }, dy = 0) {
  const root = screen.getByTestId('line-screen');
  await fireEvent(root, 'touchStart', { nativeEvent: { pageX: point.x, pageY: point.y, timestamp: 1000, touches: [{}] } });
  await fireEvent(root, 'touchEnd', { nativeEvent: { pageX: point.x, pageY: point.y + dy, timestamp: 1080, touches: [] } });
}

const value = () => screen.getByTestId('line-carousel').props.accessibilityValue;

describe('EvolutionLineScreen (US4-4…7, FR-032, FR-033)', () => {
  beforeEach(() => {
    mockUseDexIndex.mockReturnValue({ status: 'ready', entries: ENTRIES });
    mockParams.mockReturnValue({ base: '1' });
    mockReducedMotion.mockReturnValue(true);
    mockBack.mockClear();
    mockPush.mockClear();
  });

  it('shows the whole line with the base card first, labelled by position', async () => {
    await render(<EvolutionLineScreen />);
    const cards = [1, 2, 3].map((n) => screen.getByTestId(`line-card-${n}`, hidden));
    expect(cards[0]?.props.accessibilityLabel).toMatch(/Bulbasaur.*1 of 3 in the Bulbasaur evolution line$/);
    expect(cards[1]?.props.accessibilityLabel).toMatch(/Ivysaur.*2 of 3 in the Bulbasaur evolution line$/);
    expect(cards[2]?.props.accessibilityLabel).toMatch(/Venusaur.*3 of 3/);
    expect(screen.getByTestId('line-carousel').props.accessibilityValue).toEqual({ text: '1 of 3' });
  });

  it('moves the front card with the adjustable next/previous actions', async () => {
    await render(<EvolutionLineScreen />);
    const carousel = screen.getByTestId('line-carousel');
    expect(carousel.props.accessibilityRole).toBe('adjustable');

    await fireEvent(carousel, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('line-carousel').props.accessibilityValue).toEqual({ text: '2 of 3' });
    await fireEvent(carousel, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    await fireEvent(carousel, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } }); // stays at the end
    expect(screen.getByTestId('line-carousel').props.accessibilityValue).toEqual({ text: '3 of 3' });
    await fireEvent(carousel, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(screen.getByTestId('line-carousel').props.accessibilityValue).toEqual({ text: '2 of 3' });
  });

  it('brings the next card forward with one tap below the front card (US4-5)', async () => {
    await render(<EvolutionLineScreen />);
    await touch(POINTS.below);
    expect(value()).toEqual({ text: '2 of 3' });
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('gives the front card press feedback only, with no navigation (US4-6)', async () => {
    await render(<EvolutionLineScreen />);
    await fireEvent.press(screen.getByTestId('line-card-1', hidden));
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
    expect(screen.getByTestId('line-carousel').props.accessibilityValue).toEqual({ text: '1 of 3' });
  });

  it('keeps passed cards in sight: one tap above the front card brings the previous one back (US4-5)', async () => {
    await render(<EvolutionLineScreen />);
    await touch(POINTS.below);
    await touch(POINTS.below);
    expect(value()).toEqual({ text: '3 of 3' });
    expect(screen.getByTestId('line-card-1', hidden)).toBeTruthy(); // still rendered, above the front card
    await touch(POINTS.above);
    expect(value()).toEqual({ text: '2 of 3' });
    await touch(POINTS.above);
    expect(value()).toEqual({ text: '1 of 3' });
  });

  it('ignores drags and taps on the front card', async () => {
    await render(<EvolutionLineScreen />);
    await touch(POINTS.below, 60); // a drag that started below the card
    await touch(POINTS.front);
    expect(value()).toEqual({ text: '1 of 3' });
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('moves one card per swipe however hard the gesture (T122)', async () => {
    await render(<EvolutionLineScreen />);
    expect(screen.getByTestId('line-carousel').props.disableIntervalMomentum).toBe(true);
  });

  it('closes with one tap outside the cards; there is no Close button (FR-033, T119)', async () => {
    await render(<EvolutionLineScreen />);
    expect(screen.queryByTestId('line-close', hidden)).toBeNull();
    await touch(POINTS.corner);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('closes with ONE tap even when a non-base card is in front (T125)', async () => {
    await render(<EvolutionLineScreen />);
    await touch(POINTS.below);
    expect(value()).toEqual({ text: '2 of 3' });
    await touch(POINTS.beside);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('offers screen readers a "Close evolution line" action (FR-033)', async () => {
    await render(<EvolutionLineScreen />);
    const carousel = screen.getByTestId('line-carousel');
    expect(carousel.props.accessibilityActions).toContainEqual({ name: 'close', label: 'Close evolution line' });
    await fireEvent(carousel, 'accessibilityAction', { nativeEvent: { actionName: 'close' } });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it.each([['abc'], ['25'], ['132'], ['0']])('goes straight back for an invalid or non-stack base %p', async (base) => {
    mockParams.mockReturnValue({ base });
    await render(<EvolutionLineScreen />);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('line-carousel')).toBeNull();
  });

  it.each([
    [{ status: 'loading' } as const],
    [{ status: 'error', error: new Error('offline'), retry: () => {} } as const],
  ])('goes straight back when the Pokédex is not ready (%p)', async (result) => {
    mockUseDexIndex.mockReturnValue(result);
    await render(<EvolutionLineScreen />);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('line-carousel')).toBeNull();
  });
});

describe('stack tap zones (T121, FR-024)', () => {
  it('are at least a touch target tall and cover the visible stacked edges', () => {
    expect(stackTapZoneHeight()).toBeGreaterThanOrEqual(44);
    expect(stackTapZoneHeight()).toBeGreaterThanOrEqual(3 * 12);
  });
});

describe('stackMetrics (T118)', () => {
  it('makes the front card about half the height of an iPhone screen, centred', () => {
    const m = stackMetrics(390, 844);
    expect(m.cardHeight / 844).toBeGreaterThanOrEqual(0.5);
    expect(m.cardHeight / 844).toBeLessThanOrEqual(0.6);
    expect(m.cardWidth).toBeLessThanOrEqual(390 * 0.92);
    expect(m.slotTop).toBeCloseTo((844 - m.cardHeight) / 2);
    expect(m.scale).toBeCloseTo(m.cardWidth / m.gridCardWidth);
  });

  it('shrinks the card on short screens so the peeks above and below still fit', () => {
    const m = stackMetrics(375, 667);
    expect(m.cardHeight + 2 * 3 * 12).toBeLessThanOrEqual(667);
    expect(m.scale).toBeGreaterThanOrEqual(1);
  });
});

describe('classifyStackTap (T125)', () => {
  const at = (point: { x: number; y: number }, index: number) =>
    classifyStackTap(point.x, point.y, { metrics: M, width: WINDOW.width, index, total: 3 });

  it('maps the front card, the zones above/below and everything else', () => {
    expect(at(POINTS.front, 1)).toBe('front');
    expect(at(POINTS.above, 1)).toBe('previous');
    expect(at(POINTS.below, 1)).toBe('next');
    expect(at(POINTS.corner, 1)).toBe('close');
    expect(at(POINTS.beside, 1)).toBe('close');
  });

  it('treats a zone with no card on that side as empty space', () => {
    expect(at(POINTS.above, 0)).toBe('close');
    expect(at(POINTS.below, 2)).toBe('close');
  });
});
