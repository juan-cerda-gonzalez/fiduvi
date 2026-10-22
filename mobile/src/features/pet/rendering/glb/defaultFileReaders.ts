import { File } from 'expo-file-system';
import { FileLoader } from 'three';

import type { FileReader, FileReadStrategyName } from './readLocalFile';

/**
 * The three ways a bundled asset can be read in Expo Go. None is assumed to work: each one is
 * tried in order and its result is recorded (see `readLocalFile`).
 */
export const DEFAULT_FILE_READERS: Readonly<Record<FileReadStrategyName, FileReader>> = {
  /** SDK 57 `File` API. */
  'expo-file-system': (uri) => new File(uri).arrayBuffer(),

  fetch: async (uri) => {
    const response = await fetch(uri);
    return response.arrayBuffer();
  },

  /**
   * `@react-three/fiber/native` patches `FileLoader.load` to read through
   * `expo-file-system/legacy`, so this works only after that package has been imported.
   */
  'three-file-loader': (uri) =>
    new Promise<ArrayBuffer>((resolve, reject) => {
      const loader = new FileLoader();
      loader.setResponseType('arraybuffer');
      loader.load(uri, (data) => resolve(data as ArrayBuffer), undefined, reject);
    }),
};
