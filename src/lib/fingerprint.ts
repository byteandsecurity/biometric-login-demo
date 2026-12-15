import { FingerprintImage, FingerprintMatcher, FingerprintTemplate } from 'nodeafis';
import { FINGERPRINT_DPI, MIN_ENROL_MINUTIAE } from './config';
import { decodeFingerprint, InputError } from './images';

export interface ExtractedTemplate {
  template: FingerprintTemplate;
  minutiae: number;
}

/**
 * "Scans" an uploaded fingerprint image: SourceAFIS extracts the minutiae
 * (ridge endings and bifurcations) and builds a compact template from them.
 */
export async function extractTemplate(upload: Buffer): Promise<ExtractedTemplate> {
  const gray = await decodeFingerprint(upload);
  const image = FingerprintImage.fromRaw(gray.width, gray.height, gray.pixels, { dpi: FINGERPRINT_DPI });
  const template = FingerprintTemplate.fromImage(image);
  const minutiae = template.inner.minutiae.length;
  return { template, minutiae };
}

/** Extraction for enrolment: rejects prints that are too poor to match reliably later. */
export async function enrolFingerprint(upload: Buffer): Promise<{ bytes: Buffer; minutiae: number }> {
  const { template, minutiae } = await extractTemplate(upload);
  if (minutiae < MIN_ENROL_MINUTIAE) {
    throw new InputError(
      'That fingerprint image is too faint or too small to register. Try a clearer, larger scan.',
    );
  }
  return { bytes: Buffer.from(template.toByteArray()), minutiae };
}

/** Similarity between a freshly extracted probe and a stored template. */
export function scoreAgainst(probe: FingerprintTemplate, storedTemplate: Uint8Array): number {
  const candidate = new FingerprintTemplate(storedTemplate);
  return new FingerprintMatcher(probe).match(candidate);
}
