// Global Jest setup (constitution Principle V: tests never hit the real network).
import '@shopify/flash-list/jestSetup';

// Liquid Glass is native-only (iOS 26+). Tests render GlassView as a plain View carrying its props,
// and toggle availability per test via the mocked isLiquidGlassAvailable.
jest.mock('expo-glass-effect', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Passthrough = (props: object) => React.createElement(View, props);
  return {
    GlassView: Passthrough,
    GlassContainer: Passthrough,
    isLiquidGlassAvailable: jest.fn(() => false),
    isGlassEffectAPIAvailable: jest.fn(() => false),
  };
});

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
