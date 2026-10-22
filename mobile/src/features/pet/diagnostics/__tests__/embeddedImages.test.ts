/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';

import { encodeBase64, extractEmbeddedImages } from '../embeddedImages';

const FOX_GLB = path.resolve(
  __dirname,
  '../../../../../assets/models/pets/provisional/pet_provisional_fox.glb',
);

function readFox(): ArrayBuffer {
  const file = fs.readFileSync(FOX_GLB);
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
}

describe('encodeBase64', () => {
  it.each([
    ['', ''],
    ['f', 'Zg=='],
    ['fo', 'Zm8='],
    ['foo', 'Zm9v'],
    ['foobar', 'Zm9vYmFy'],
  ])('encodes %p like Buffer', (text, expected) => {
    expect(encodeBase64(new Uint8Array(Buffer.from(text)))).toBe(expected);
  });

  it('matches Buffer for binary data larger than one chunk', () => {
    const bytes = Uint8Array.from({ length: 70000 }, (_, index) => (index * 31) % 256);
    expect(encodeBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });
});

describe('extractEmbeddedImages', () => {
  it('extracts the PNG embedded in the provisional fox GLB', () => {
    const images = extractEmbeddedImages(readFox());

    expect(images).toHaveLength(1);
    expect(images[0].mimeType).toBe('image/png');
    expect(images[0].bytes).toBeGreaterThan(100);
    // base64 of the PNG signature 0x89 'PNG'
    expect(images[0].base64.startsWith('iVBORw0KGgo')).toBe(true);
  });

  it('returns the same bytes that are stored in the file', () => {
    const [image] = extractEmbeddedImages(readFox());
    const decoded = Buffer.from(image.base64, 'base64');
    expect(decoded.length).toBe(image.bytes);
    expect(decoded.subarray(1, 4).toString('ascii')).toBe('PNG');
  });

  it('returns an empty list for a buffer that is not a GLB', () => {
    expect(extractEmbeddedImages(new ArrayBuffer(64))).toEqual([]);
  });
});
