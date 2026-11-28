import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ARTWORK_LOAD_TIMEOUT_MS } from '@/data/dex/artwork';
import type { DexEntry } from '@/data/dex/types';
import { reportConnectivity, resetConnectivityForTests } from '@/data/network/connectivity';

import { PokemonCard } from '../PokemonCard';

const eevee: DexEntry = {
  number: 133,
  slug: 'eevee',
  name: 'Eevee',
  types: ['normal'],
  generation: 1,
  searchKey: 'eevee',
};

const ARTWORK = 'pokemon-card-133-artwork';
const RETRY = 'pokemon-card-133-retry';

// Fresh objects per call: expo-image mutates the event it receives.
const loadEvent = () => ({
  nativeEvent: { cacheType: 'none', source: { url: 'x', width: 475, height: 475, mediaType: 'image/png' } },
});
const errorEvent = () => ({ nativeEvent: { error: 'network' } });

describe('artwork recovery (FR-018, research R7/R7b)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetConnectivityForTests();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('treats a download that never loads or fails as failed after the watchdog timeout', async () => {
    await render(<PokemonCard entry={eevee} />);
    expect(screen.getByTestId(ARTWORK)).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(ARTWORK_LOAD_TIMEOUT_MS - 1);
    });
    expect(screen.queryByTestId(RETRY)).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByTestId(RETRY)).toBeTruthy();
    expect(screen.queryByTestId(ARTWORK)).toBeNull();
  });

  it('never shows the retry placeholder once the artwork has loaded', async () => {
    await render(<PokemonCard entry={eevee} />);
    await fireEvent(screen.getByTestId(ARTWORK), 'load', loadEvent());
    await act(async () => {
      jest.advanceTimersByTime(ARTWORK_LOAD_TIMEOUT_MS * 2);
    });
    expect(screen.queryByTestId(RETRY)).toBeNull();
  });

  it('retries failed artwork automatically when the connection returns', async () => {
    await render(<PokemonCard entry={eevee} />);
    await act(async () => reportConnectivity(false));
    await fireEvent(screen.getByTestId(ARTWORK), 'error', errorEvent());
    expect(screen.getByTestId(RETRY)).toBeTruthy();

    await act(async () => reportConnectivity(true));
    expect(screen.getByTestId(ARTWORK)).toBeTruthy();
    expect(screen.queryByTestId(RETRY)).toBeNull();
  });

  it('restarts a stalled (still loading) download when the connection returns', async () => {
    await render(<PokemonCard entry={eevee} />);
    await act(async () => reportConnectivity(false));
    await act(async () => reportConnectivity(true));
    // The restarted attempt gets a fresh watchdog: nothing fails before the full timeout.
    await act(async () => {
      jest.advanceTimersByTime(ARTWORK_LOAD_TIMEOUT_MS - 1);
    });
    expect(screen.queryByTestId(RETRY)).toBeNull();
  });

  it('recovers when an already-loaded image later errors (Android re-request) and the connection returns', async () => {
    await render(<PokemonCard entry={eevee} />);
    // Shown from cache first…
    await fireEvent(screen.getByTestId(ARTWORK), 'load', loadEvent());
    await act(async () => reportConnectivity(false));
    // …then Android re-requests the displayed image while offline, and it fails.
    await fireEvent(screen.getByTestId(ARTWORK), 'error', errorEvent());
    expect(screen.getByTestId(RETRY)).toBeTruthy();

    await act(async () => reportConnectivity(true));
    expect(screen.getByTestId(ARTWORK)).toBeTruthy();
    expect(screen.queryByTestId(RETRY)).toBeNull();
  });

  it('does not retry on a reconnect that happened before the failure', async () => {
    await render(<PokemonCard entry={eevee} />);
    await act(async () => reportConnectivity(false));
    await act(async () => reportConnectivity(true));
    await fireEvent(screen.getByTestId(ARTWORK), 'error', errorEvent());
    expect(screen.getByTestId(RETRY)).toBeTruthy();
    // Repeated "online" reports without going offline are not a reconnect.
    await act(async () => reportConnectivity(true));
    expect(screen.getByTestId(RETRY)).toBeTruthy();
  });
});
