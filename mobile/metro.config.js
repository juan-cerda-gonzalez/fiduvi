const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle GLB pet models as assets. The Expo defaults are extended, never replaced.
config.resolver.assetExts = [...config.resolver.assetExts, 'glb'];

// React Three Fiber (native) does `require('three')` and GLTFLoader does `import 'three'`; Metro
// resolves them to two different builds ("Multiple instances of Three.js"). The R3F patches for
// TextureLoader and FileLoader then never reach the GLB loader and embedded textures fail to decode.
// Pin the bare module to one file. Subpaths and every other module use the default resolution.
const THREE_MODULE_FILE = path.resolve(__dirname, 'node_modules', 'three', 'build', 'three.module.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return { type: 'sourceFile', filePath: THREE_MODULE_FILE };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
