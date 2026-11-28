// Global Jest setup (constitution Principle V: tests never hit the real network).
import '@shopify/flash-list/jestSetup';

// Native connectivity module: use the package's official Jest mock.
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// Fail loudly if any test reaches the real network.
beforeEach(() => {
  globalThis.fetch = jest.fn(() => {
    throw new Error('Real network access in tests is not allowed. Inject a fake PokeApiClient.');
  }) as unknown as typeof fetch;
});
