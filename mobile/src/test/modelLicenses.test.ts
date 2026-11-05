/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';

type LicenseRecord = {
  file: string;
  author: string;
  source: string;
  license: string;
  commercialUseVerified: boolean;
  provisional: boolean;
  generatedByAiModelService: boolean;
  limitations?: string;
};

const PETS_DIR = path.resolve(__dirname, '..', '..', 'assets', 'models', 'pets');
const records = JSON.parse(
  fs.readFileSync(path.join(PETS_DIR, 'licenses.json'), 'utf8'),
) as Record<string, LicenseRecord>;

function listGlbFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listGlbFiles(entryPath);
    }
    return entry.name.endsWith('.glb')
      ? [path.relative(PETS_DIR, entryPath).split(path.sep).join('/')]
      : [];
  });
}

describe('pet model licenses', () => {
  const glbFiles = listGlbFiles(PETS_DIR);

  it('finds the bundled models', () => {
    expect(glbFiles.length).toBeGreaterThan(0);
  });

  it.each(glbFiles)('has a complete license record for %s', (file) => {
    const record = Object.values(records).find((candidate) => candidate.file === file);
    expect(record).toBeDefined();
    expect(record?.author.trim()).not.toBe('');
    expect(record?.source.trim()).not.toBe('');
    expect(record?.license.trim()).not.toBe('');
    expect(record?.commercialUseVerified).toBe(true);
    expect(record?.generatedByAiModelService).toBe(false);
  });

  it('points every record to an existing file', () => {
    Object.values(records).forEach((record) =>
      expect(fs.existsSync(path.join(PETS_DIR, record.file))).toBe(true),
    );
  });

  it('records the professional fox with its generator, reference and provisional state', () => {
    const record = records['pet-fox'] as LicenseRecord & { generator?: string; reference?: string };
    expect(record).toBeDefined();
    expect(record.file).toBe('fox/pet_fox.glb');
    expect(record.generatedByAiModelService).toBe(false);
    expect(record.commercialUseVerified).toBe(true);
    expect(typeof record.provisional).toBe('boolean');
    expect(record.generator).toMatch(/Blender 5\.2/);
    expect(record.reference).toContain('docs/reference/pet-004/');
    expect(record.limitations?.trim()).not.toBe('');
  });

  it('labels provisional models and states their limitations', () => {
    Object.values(records)
      .filter((record) => record.file.startsWith('provisional/'))
      .forEach((record) => {
        expect(record.provisional).toBe(true);
        expect(record.limitations).toMatch(/not .*professional/i);
      });
  });
});
