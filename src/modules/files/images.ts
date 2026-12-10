import "server-only";
import sharp from "sharp";

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ACCEPT = "image/png,image/jpeg,image/webp";

/** Identify an image by its magic bytes — never trust the file name or the browser's MIME type (v1 §18.1). */
export function sniffImageType(bytes: Uint8Array): "png" | "jpeg" | "webp" | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  ) {
    return "webp";
  }
  return null;
}

/**
 * Re-encode an uploaded avatar to a 256×256 WebP.
 * Re-encoding strips all metadata (EXIF, including GPS location) and neutralizes malformed files.
 */
export async function processAvatar(bytes: Uint8Array): Promise<Uint8Array> {
  const output = await sharp(bytes, { limitInputPixels: 40_000_000, failOn: "error" })
    .rotate() // apply EXIF orientation before metadata is dropped
    .resize(256, 256, { fit: "cover", position: "attention" })
    .webp({ quality: 85 })
    .toBuffer();
  return new Uint8Array(output);
}
