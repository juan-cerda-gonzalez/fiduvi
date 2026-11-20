import { readFileSync } from 'fs';
import { join } from 'path';

const NODE_MODULES_DIR = join(__dirname, '..', '..', 'node_modules');

function installedVersion(packageName: string): string {
  const manifestPath = join(NODE_MODULES_DIR, packageName, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { version: string };
  return manifest.version;
}

describe('platform versions', () => {
  it('keeps three pinned to the device-verified 0.170.0', () => {
    expect(installedVersion('three')).toBe('0.170.0');
  });

  it('runs on Expo SDK 58', () => {
    expect(installedVersion('expo')).toMatch(/^58\./);
  });
});
