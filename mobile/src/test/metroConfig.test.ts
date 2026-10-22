/**
 * @jest-environment node
 */
import path from 'path';

type Resolution = { type: string; filePath?: string };
type ResolveRequest = (context: unknown, moduleName: string, platform: string | null) => Resolution;
type MetroConfig = { resolver: { assetExts: string[]; resolveRequest?: ResolveRequest } };

const MOBILE_ROOT = path.resolve(__dirname, '..', '..');

describe('metro.config.js', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const config = require(path.join(MOBILE_ROOT, 'metro.config.js')) as MetroConfig;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getDefaultConfig } = require('expo/metro-config') as {
    getDefaultConfig: (root: string) => MetroConfig;
  };
  const defaults = getDefaultConfig(MOBILE_ROOT).resolver.assetExts;

  it('bundles glb files as assets', () => {
    expect(config.resolver.assetExts).toContain('glb');
  });

  it('keeps every Expo default asset extension', () => {
    expect(config.resolver.assetExts).toEqual(expect.arrayContaining(defaults));
  });

  it('lists glb once', () => {
    expect(config.resolver.assetExts.filter((extension) => extension === 'glb')).toHaveLength(1);
  });

  describe('single three instance', () => {
    const fallbackResult: Resolution = { type: 'sourceFile', filePath: 'default-resolution' };
    const context = { resolveRequest: () => fallbackResult };

    it('pins the bare three module to the ES module build for every platform', () => {
      const resolveRequest = config.resolver.resolveRequest as ResolveRequest;

      const resolution = resolveRequest(context, 'three', 'ios');

      expect(resolution.type).toBe('sourceFile');
      expect(resolution.filePath?.split(path.sep).join('/')).toMatch(/three\/build\/three\.module\.js$/);
    });

    it('leaves three subpaths and other modules to the default resolver', () => {
      const resolveRequest = config.resolver.resolveRequest as ResolveRequest;

      expect(resolveRequest(context, 'three/examples/jsm/loaders/GLTFLoader.js', 'ios')).toBe(fallbackResult);
      expect(resolveRequest(context, 'react', 'ios')).toBe(fallbackResult);
    });
  });
});
