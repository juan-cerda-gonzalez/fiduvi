const preset = require('jest-expo/jest-preset');

module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.glb$': '<rootDir>/src/test/glbAssetStub.js',
  },
  // Three.js ships its example loaders and utilities as ES modules, so they must be transformed.
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) =>
    pattern.startsWith('/node_modules/(?!(')
      ? pattern.replace('standard-navigation))', 'standard-navigation|three/examples))')
      : pattern,
  ),
  testPathIgnorePatterns: ['/node_modules/'],
  // The first test of a suite pays for lazy module loading, which exceeds 5 s in parallel full runs.
  testTimeout: 30000,
};
