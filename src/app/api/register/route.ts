import { NextResponse } from 'next/server';
import { USERNAME_PATTERN } from '@/lib/config';
import { enrolFingerprint } from '@/lib/fingerprint';
import { failure } from '@/lib/http';
import { assertImage, InputError, readUpload } from '@/lib/images';
import { buildPipeline } from '@/lib/pipeline';
import { hashPhoto, newSalt } from '@/lib/photo';
import { getStore } from '@/lib/store';

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const form = await request.formData();

    const username = String(form.get('username') ?? '').trim();
    if (!USERNAME_PATTERN.test(username)) {
      throw new InputError('Usernames must be 3 to 32 characters: letters, numbers, dots, underscores or hyphens.');
    }
    const fingerprint = await readUpload(form.get('fingerprint'), 'fingerprint');
    const photo = await readUpload(form.get('photo'), 'photo ID');
    await assertImage(photo, 'photo ID');

    // Fingerprint "scan": extract minutiae and build the template to store.
    const enrolled = await enrolFingerprint(fingerprint);

    // Photo ID: Base64 -> salted SHA-512. Only the hash is kept.
    const photoSalt = newSalt();
    const photoHash = hashPhoto(photo, photoSalt);

    const created = await getStore().create({
      username,
      template: enrolled.bytes,
      photoSalt,
      photoHash,
    });
    if (!created) {
      return NextResponse.json({ ok: false, message: 'That username is already taken.' }, { status: 409 });
    }

    const pipeline = await buildPipeline(fingerprint);
    return NextResponse.json({
      ok: true,
      message: 'Registration successful.',
      stored: {
        minutiae: enrolled.minutiae,
        templateBytes: enrolled.bytes.length,
        photoHashPreview: `${photoHash.slice(0, 24)}…`,
      },
      pipeline,
    });
  } catch (err) {
    return failure(err);
  }
}
