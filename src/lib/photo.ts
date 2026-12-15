import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Photo ID check, following the project report: the image is Base64-encoded and
 * then hashed with SHA-512. Only the hash is stored, never the photo.
 *
 * Differences from the 2024 app: a random per-user salt is prepended before
 * hashing, and hashes are compared in constant time.
 *
 * Note: this is an exact-match integrity check. The same file passes; a
 * re-saved, cropped or re-compressed copy produces a different hash and fails.
 * It is not face recognition.
 */
export function hashPhoto(photo: Buffer, salt: string): string {
  const encoded = photo.toString('base64');
  return createHash('sha512').update(salt, 'utf8').update(encoded, 'utf8').digest('hex');
}

export function newSalt(): string {
  return randomBytes(16).toString('hex');
}

export function photoMatches(photo: Buffer, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPhoto(photo, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
