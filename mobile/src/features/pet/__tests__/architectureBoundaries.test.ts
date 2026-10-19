import fs from 'fs';
import path from 'path';

import { SPECIES_IDS } from '../domain/petSpecies';

const PET_FEATURE_ROOT = path.resolve(__dirname, '..');

const SOURCE_FILE_PATTERN = /\.(ts|tsx)$/;
const IMPORT_PATTERN = /(?:from\s+|require\(\s*|import\(\s*)['"]([^'"]+)['"]/g;
const SPECIES_FOLDER_IMPORT = /(^|\/)species(\/|$)/;
const FORBIDDEN_RENDERING_IMPORT =
  /(^|\/)(storage|services|store|api|backend|business)(\/|$)|^@\/(storage|services|store)/;

function listSourceFiles(directory: string): string[] {
  if (!fs.existsSync(directory)) {
    return [];
  }
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : listSourceFiles(entryPath);
    }
    return SOURCE_FILE_PATTERN.test(entry.name) ? [entryPath] : [];
  });
}

function listImports(filePath: string): string[] {
  const content = fs.readFileSync(filePath, 'utf8');
  return Array.from(content.matchAll(IMPORT_PATTERN), (match) => match[1]);
}

function findViolations(folder: string, isForbidden: (specifier: string) => boolean): string[] {
  return listSourceFiles(path.join(PET_FEATURE_ROOT, folder)).flatMap((filePath) =>
    listImports(filePath)
      .filter(isForbidden)
      .map((specifier) => `${path.relative(PET_FEATURE_ROOT, filePath)} imports "${specifier}"`),
  );
}

describe('pet feature architecture boundaries', () => {
  it('contains source files to check in every layer', () => {
    expect(listSourceFiles(path.join(PET_FEATURE_ROOT, 'domain')).length).toBeGreaterThan(0);
    expect(listSourceFiles(path.join(PET_FEATURE_ROOT, 'rendering')).length).toBeGreaterThan(0);
  });

  it('keeps domain/ free of three and react-native imports', () => {
    const violations = findViolations(
      'domain',
      (specifier) => specifier === 'react-native' || specifier.startsWith('three'),
    );
    expect(violations).toEqual([]);
  });

  it('keeps rendering/ free of business logic, storage and service imports', () => {
    const violations = findViolations('rendering', (specifier) =>
      FORBIDDEN_RENDERING_IMPORT.test(specifier),
    );
    expect(violations).toEqual([]);
  });

  describe.each(['PetScene.tsx', 'PetCanvas.tsx'])('rendering/%s', (fileName) => {
    const filePath = path.join(PET_FEATURE_ROOT, 'rendering', fileName);

    it('exists', () => {
      expect(fs.existsSync(filePath)).toBe(true);
    });

    it('does not import any species-specific file', () => {
      const violations = listImports(filePath).filter((specifier) =>
        SPECIES_FOLDER_IMPORT.test(specifier),
      );
      expect(violations).toEqual([]);
    });

    it('does not refer to a species id literal', () => {
      const content = fs.readFileSync(filePath, 'utf8');
      const literals = SPECIES_IDS.filter((speciesId) =>
        new RegExp(`['"\`]${speciesId}['"\`]`).test(content),
      );
      expect(literals).toEqual([]);
    });
  });
});
