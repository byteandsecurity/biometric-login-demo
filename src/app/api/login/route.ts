import { NextResponse } from 'next/server';
import { DEMO_DETAILS, MATCH_THRESHOLD, USERNAME_PATTERN } from '@/lib/config';
import { extractTemplate, scoreAgainst } from '@/lib/fingerprint';
import { failure } from '@/lib/http';
import { assertImage, InputError, readUpload } from '@/lib/images';
import { buildPipeline } from '@/lib/pipeline';
import { hashPhoto, photoMatches } from '@/lib/photo';
import { getStore } from '@/lib/store';

export const maxDuration = 30;

const DUMMY_SALT = '0'.repeat(32);

export async function POST(request: Request) {
  try {
    const form = await request.formData();

    const username = String(form.get('username') ?? '').trim();
    if (!USERNAME_PATTERN.test(username)) {
      throw new InputError('Please enter the username you registered with.');
    }
    const fingerprint = await readUpload(form.get('fingerprint'), 'fingerprint');
    const photo = await readUpload(form.get('photo'), 'photo ID');
    await assertImage(photo, 'photo ID');

    // Do the same work whether or not the user exists, so timing does not reveal it.
    const probe = await extractTemplate(fingerprint);
    const user = await getStore().find(username);

    let score = 0;
    let fingerprintPassed = false;
    let photoPassed = false;
    if (user) {
      score = scoreAgainst(probe.template, user.template);
      fingerprintPassed = score >= MATCH_THRESHOLD;
      photoPassed = photoMatches(photo, user.photoSalt, user.photoHash);
    } else {
      hashPhoto(photo, DUMMY_SALT);
    }

    // Layered authentication: BOTH factors must pass.
    const granted = Boolean(user) && fingerprintPassed && photoPassed;

    const pipeline = await buildPipeline(fingerprint);
    return NextResponse.json(
      {
        ok: granted,
        message: granted ? 'Login successful.' : 'Login failed.',
        ...(DEMO_DETAILS && {
          details: {
            fingerprint: { score: Math.round(score * 10) / 10, threshold: MATCH_THRESHOLD, passed: fingerprintPassed },
            photo: { passed: photoPassed },
          },
        }),
        pipeline,
      },
      { status: granted ? 200 : 401 },
    );
  } catch (err) {
    return failure(err);
  }
}
