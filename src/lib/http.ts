import { NextResponse } from 'next/server';
import { InputError } from './images';

/** Turns a thrown error into a safe JSON response (details are logged, not returned). */
export function failure(err: unknown) {
  if (err instanceof InputError) {
    return NextResponse.json({ ok: false, message: err.message }, { status: 400 });
  }
  console.error('[api] unexpected error', err);
  return NextResponse.json(
    { ok: false, message: 'Something went wrong on the server. Please try again.' },
    { status: 500 },
  );
}
