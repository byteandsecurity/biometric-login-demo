/**
 * Central settings for the biometric login demo.
 *
 * MATCH_THRESHOLD: SourceAFIS similarity score needed to accept a fingerprint.
 * SourceAFIS documents a score of 40 as roughly a 0.01% false match rate, so 40
 * is applied directly to the raw score (the 2024 Android app divided the score
 * by 10 before comparing to 40, which made its effective threshold about 10x
 * stricter than intended).
 */
export const MATCH_THRESHOLD = 40;

/** Largest accepted upload, per image. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/** Fingerprint sensor resolution assumed for uploaded images (SourceAFIS default). */
export const FINGERPRINT_DPI = 500;

/** Image size limits (pixels) for fingerprint uploads. */
export const MIN_FINGERPRINT_SIDE = 150;
export const MAX_IMAGE_SIDE = 2000;

/** A template with fewer minutiae than this is too poor to enrol. */
export const MIN_ENROL_MINUTIAE = 12;

/** Username rule: 3-32 chars, letters, digits, dot, underscore, hyphen. */
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,32}$/;

/** Image formats accepted for uploads (detected from file contents, not the filename). */
export const ACCEPTED_FORMATS = ['png', 'jpeg', 'tiff', 'webp'] as const;

/**
 * When true (the default) the login response explains which factor passed.
 * That is helpful in a demo but would leak information in a real system;
 * set DEMO_DETAILS=false to return only success or failure.
 */
export const DEMO_DETAILS = process.env.DEMO_DETAILS !== 'false';
