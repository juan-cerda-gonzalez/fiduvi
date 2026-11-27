import fs from 'fs';
import path from 'path';

import { listSourceFiles } from './utils/sourceFiles';

const SRC_ROOT = path.resolve(__dirname, '..');
const HEX_COLOR_LITERAL = /['"`]#[0-9A-Fa-f]{3,8}['"`]/;
const FONT_SIZE_LITERAL = /fontSize:\s*\d/;

function styledFolders(): string[] {
  const featureComponentFolders = fs
    .readdirSync(path.join(SRC_ROOT, 'features'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(SRC_ROOT, 'features', entry.name, 'components'));
  return [path.join(SRC_ROOT, 'app'), path.join(SRC_ROOT, 'components'), ...featureComponentFolders];
}

function findLiterals(pattern: RegExp): string[] {
  return styledFolders()
    .flatMap(listSourceFiles)
    .filter((filePath) => pattern.test(fs.readFileSync(filePath, 'utf8')))
    .map((filePath) => path.relative(SRC_ROOT, filePath));
}

describe('design token usage', () => {
  it('scans the shared components folder', () => {
    expect(listSourceFiles(path.join(SRC_ROOT, 'components')).length).toBeGreaterThan(0);
  });

  it('keeps hex color literals out of screens and components', () => {
    expect(findLiterals(HEX_COLOR_LITERAL)).toEqual([]);
  });

  it('keeps numeric fontSize literals out of screens and components', () => {
    expect(findLiterals(FONT_SIZE_LITERAL)).toEqual([]);
  });
});
