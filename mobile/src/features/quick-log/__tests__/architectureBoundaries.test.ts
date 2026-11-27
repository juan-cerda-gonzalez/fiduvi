import fs from 'fs';
import path from 'path';

import { listImports, listSourceFiles } from '@/test/utils/sourceFiles';

const FEATURE_ROOT = path.resolve(__dirname, '..');
const PERSISTENCE_OR_NETWORK = /async-storage|supabase|expo-sqlite|expo-secure-store|axios|@\/services/;

describe('quick log architecture boundaries', () => {
  const domainFiles = listSourceFiles(path.join(FEATURE_ROOT, 'domain'));
  const allFiles = listSourceFiles(FEATURE_ROOT);

  it('contains domain and UI source files', () => {
    expect(domainFiles.length).toBeGreaterThan(0);
    expect(listSourceFiles(path.join(FEATURE_ROOT, 'components')).length).toBeGreaterThan(0);
  });

  it('keeps domain/ free of react, react-native and expo imports', () => {
    const violations = domainFiles.flatMap((filePath) =>
      listImports(filePath)
        .filter((specifier) => /^(react|react-native|expo)/.test(specifier))
        .map((specifier) => `${path.relative(FEATURE_ROOT, filePath)} imports "${specifier}"`),
    );
    expect(violations).toEqual([]);
  });

  it('never persists or sends entries (no storage, Supabase or network imports, no fetch)', () => {
    const violations = allFiles.flatMap((filePath) => {
      const source = fs.readFileSync(filePath, 'utf8');
      const badImports = listImports(filePath).filter((specifier) => PERSISTENCE_OR_NETWORK.test(specifier));
      const usesFetch = /\bfetch\s*\(/.test(source) ? ['fetch('] : [];
      return [...badImports, ...usesFetch].map((item) => `${path.relative(FEATURE_ROOT, filePath)}: ${item}`);
    });
    expect(violations).toEqual([]);
  });

  it('never logs to the console', () => {
    const violations = allFiles.filter((filePath) => /\bconsole\./.test(fs.readFileSync(filePath, 'utf8')));
    expect(violations.map((filePath) => path.relative(FEATURE_ROOT, filePath))).toEqual([]);
  });
});
