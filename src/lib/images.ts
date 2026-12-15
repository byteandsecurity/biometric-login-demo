import sharp from 'sharp';
import {
  ACCEPTED_FORMATS,
  MAX_IMAGE_SIDE,
  MAX_UPLOAD_BYTES,
  MIN_FINGERPRINT_SIDE,
} from './config';

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

export interface GrayImage {
  width: number;
  height: number;
  /** 8-bit grayscale, 0 = black, row-major. */
  pixels: Uint8Array;
}

/** Reads an uploaded file into a Buffer after basic size checks. */
export async function readUpload(value: FormDataEntryValue | null, label: string): Promise<Buffer> {
  if (!(value instanceof File) || value.size === 0) {
    throw new InputError(`Please provide the ${label} image.`);
  }
  if (value.size > MAX_UPLOAD_BYTES) {
    throw new InputError(`The ${label} image is too large (limit ${MAX_UPLOAD_BYTES / 1024 / 1024} MB).`);
  }
  return Buffer.from(await value.arrayBuffer());
}

/** Confirms the bytes really are a supported image, whatever the filename says. */
export async function assertImage(buf: Buffer, label: string): Promise<{ width: number; height: number }> {
  try {
    const meta = await sharp(buf, { limitInputPixels: MAX_IMAGE_SIDE * MAX_IMAGE_SIDE * 4 }).metadata();
    if (!meta.format || !(ACCEPTED_FORMATS as readonly string[]).includes(meta.format)) {
      throw new InputError(`The ${label} must be a PNG, JPEG, TIFF or WebP image.`);
    }
    if (!meta.width || !meta.height) throw new InputError(`The ${label} image could not be read.`);
    return { width: meta.width, height: meta.height };
  } catch (err) {
    if (err instanceof InputError) throw err;
    throw new InputError(`The ${label} image could not be read.`);
  }
}

/** Decodes a fingerprint image to 8-bit grayscale (flattening any transparency onto white). */
export async function decodeFingerprint(buf: Buffer): Promise<GrayImage> {
  const { width, height } = await assertImage(buf, 'fingerprint');
  if (Math.min(width, height) < MIN_FINGERPRINT_SIDE || Math.max(width, height) > MAX_IMAGE_SIDE) {
    throw new InputError(
      `The fingerprint image must be between ${MIN_FINGERPRINT_SIDE} and ${MAX_IMAGE_SIDE} pixels on each side.`,
    );
  }
  const { data, info } = await sharp(buf, { limitInputPixels: MAX_IMAGE_SIDE * MAX_IMAGE_SIDE })
    .flatten({ background: '#ffffff' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, pixels: new Uint8Array(data) };
}
