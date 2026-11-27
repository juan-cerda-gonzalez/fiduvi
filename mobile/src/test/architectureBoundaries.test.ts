import path from 'path';

import { findImportViolations, listSourceFiles } from './utils/sourceFiles';

const SRC_ROOT = path.resolve(__dirname, '..');

describe('app architecture boundaries', () => {
  it('scans the shared UI folder', () => {
    expect(listSourceFiles(path.join(SRC_ROOT, 'components', 'ui')).length).toBeGreaterThan(0);
  });

  it('keeps components/ui free of expo-router and of feature modules', () => {
    const violations = findImportViolations(
      SRC_ROOT,
      path.join('components', 'ui'),
      (specifier) => specifier.startsWith('expo-router') || specifier.startsWith('@/features/'),
    );
    expect(violations).toEqual([]);
  });

  it('keeps the pet feature free of routes, navigation, quick log and pet profile imports', () => {
    const violations = findImportViolations(SRC_ROOT, path.join('features', 'pet'), (specifier) =>
      /^@\/(app|components\/navigation|features\/quick-log|features\/pet-profile)(\/|$)/.test(specifier),
    );
    expect(violations).toEqual([]);
  });
});
