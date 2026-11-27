import fs from 'fs';
import path from 'path';

const SOURCE_FILE_PATTERN = /\.(ts|tsx)$/;
const IMPORT_PATTERN = /(?:from\s+|import\s+|require\(\s*|import\(\s*)['"]([^'"]+)['"]/g;

/** Every TypeScript file under a directory, without the `__tests__` folders. */
export function listSourceFiles(directory: string): string[] {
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

/** Module specifiers imported, re-exported or required by a source file. */
export function listImports(filePath: string): string[] {
  return Array.from(fs.readFileSync(filePath, 'utf8').matchAll(IMPORT_PATTERN), (match) => match[1]);
}

/** Forbidden imports of the files under `root/folder`, as readable messages. */
export function findImportViolations(
  root: string,
  folder: string,
  isForbidden: (specifier: string) => boolean,
): string[] {
  return listSourceFiles(path.join(root, folder)).flatMap((filePath) =>
    listImports(filePath)
      .filter(isForbidden)
      .map((specifier) => `${path.relative(root, filePath)} imports "${specifier}"`),
  );
}
