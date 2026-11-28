// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', '.expo/*'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // Constitution Principle III: no `any`, explicit or implicit.
      '@typescript-eslint/no-explicit-any': 'error',
      // Constitution Principle IV: all network access goes through the data layer.
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Use the data layer (src/data/). Only src/data/pokeapi/client.ts may call fetch.',
        },
      ],
    },
  },
  {
    files: ['src/data/pokeapi/client.ts'],
    rules: {
      'no-restricted-globals': 'off',
    },
  },
]);
