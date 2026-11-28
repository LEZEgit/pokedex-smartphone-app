// Global Jest setup (constitution Principle V: tests never hit the real network).
import '@shopify/flash-list/jestSetup';


// Fail loudly if any test reaches the real network.
beforeEach(() => {
  globalThis.fetch = jest.fn(() => {
    throw new Error('Real network access in tests is not allowed. Inject a fake PokeApiClient.');
  }) as unknown as typeof fetch;
});
