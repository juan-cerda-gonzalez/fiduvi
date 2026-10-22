const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const CHUNK_BYTES = 3 * 8192;

/** Base64 without `btoa` or `Buffer`, so it behaves the same in Hermes and in Jest. */
export function encodeBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let start = 0; start < bytes.length; start += CHUNK_BYTES) {
    const end = Math.min(start + CHUNK_BYTES, bytes.length);
    let chunk = '';
    for (let index = start; index < end; index += 3) {
      const b0 = bytes[index];
      const b1 = index + 1 < end ? bytes[index + 1] : 0;
      const b2 = index + 2 < end ? bytes[index + 2] : 0;
      chunk += BASE64_ALPHABET[b0 >> 2];
      chunk += BASE64_ALPHABET[((b0 & 3) << 4) | (b1 >> 4)];
      chunk += index + 1 < end ? BASE64_ALPHABET[((b1 & 15) << 2) | (b2 >> 6)] : '=';
      chunk += index + 2 < end ? BASE64_ALPHABET[b2 & 63] : '=';
    }
    parts.push(chunk);
  }
  return parts.join('');
}

export type EmbeddedImage = {
  readonly mimeType: string;
  readonly bytes: number;
  readonly base64: string;
};

type GlbJson = {
  images?: { mimeType?: string; bufferView?: number }[];
  bufferViews?: { byteOffset?: number; byteLength: number }[];
};

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

/**
 * Extracts the images embedded in a GLB. The diagnostics screen shows them with React Native
 * `Image`, which checks that the PNG itself decodes independently of three.js. Returns an empty
 * list for anything that is not a GLB.
 */
export function extractEmbeddedImages(buffer: ArrayBuffer): EmbeddedImage[] {
  if (buffer.byteLength < 20) {
    return [];
  }
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== GLB_MAGIC) {
    return [];
  }

  let json: GlbJson | undefined;
  let binOffset = -1;
  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (type === JSON_CHUNK) {
      json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, dataStart, length))) as GlbJson;
    } else if (type === BIN_CHUNK) {
      binOffset = dataStart;
    }
    offset = dataStart + length;
  }
  if (json === undefined || binOffset < 0) {
    return [];
  }

  const bufferViews = json.bufferViews ?? [];
  return (json.images ?? []).flatMap((image) => {
    const bufferView = image.bufferView === undefined ? undefined : bufferViews[image.bufferView];
    if (bufferView === undefined) {
      return [];
    }
    const bytes = new Uint8Array(buffer, binOffset + (bufferView.byteOffset ?? 0), bufferView.byteLength);
    return [{ mimeType: image.mimeType ?? 'image/png', bytes: bytes.length, base64: encodeBase64(bytes) }];
  });
}
