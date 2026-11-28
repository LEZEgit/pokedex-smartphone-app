import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/**
 * Connectivity signal for the data layer (research R7b).
 * - `reconnectEpoch` increments each time the device goes offline → online. Work that was started
 *   in an older epoch and never finished (failed or stalled artwork) restarts (FR-018).
 * - TanStack Query's onlineManager follows the same signal, so queries pause offline and the index
 *   retries on reconnect.
 */
let online = true;
let reconnectEpoch = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

/** Feed a connectivity observation. Exported for tests; the app feeds it from NetInfo. */
export function reportConnectivity(isOnline: boolean): void {
  if (isOnline && !online) {
    reconnectEpoch += 1;
    online = true;
    emit();
  } else if (!isOnline && online) {
    online = false;
    emit();
  }
}

export function resetConnectivityForTests(): void {
  online = true;
  reconnectEpoch = 0;
  emit();
}

export function getReconnectEpoch(): number {
  return reconnectEpoch;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReconnectEpoch(): number {
  return useSyncExternalStore(subscribe, getReconnectEpoch, getReconnectEpoch);
}

/** `isInternetReachable` is null while unknown; only an explicit false counts as offline. */
function isOnline(state: NetInfoState): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

let started = false;

/** Start listening to the OS connectivity signal. Idempotent; returns a stop function. */
export function startConnectivityMonitoring(): () => void {
  if (started) return () => {};
  started = true;
  const stopArtwork = NetInfo.addEventListener((state) => reportConnectivity(isOnline(state)));
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnline(state))),
  );
  return () => {
    stopArtwork();
    started = false;
  };
}
