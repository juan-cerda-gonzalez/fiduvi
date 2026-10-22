// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // React Three Fiber JSX uses Three.js props (args, position, intensity...) unknown to the DOM rule.
    files: ['src/**/rendering/**/*.tsx', 'src/**/diagnostics/**/*.tsx', 'src/app/**/*.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
]);
