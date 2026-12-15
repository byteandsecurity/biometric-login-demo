/**
 * Quick end-to-end check of the biometric code, no server or database needed.
 *   npm run selftest [outputDir]
 * Optionally writes the pipeline stage images to outputDir for inspection.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { enrolFingerprint, extractTemplate, scoreAgainst } from '../src/lib/fingerprint';
import { hashPhoto, newSalt, photoMatches } from '../src/lib/photo';
import { buildPipeline } from '../src/lib/pipeline';
import { MATCH_THRESHOLD } from '../src/lib/config';

const dir = join(process.cwd(), 'public/samples/fingerprints');
const load = (name: string) => readFileSync(join(dir, name));
const a1 = load('finger-A-impression-1.png');
const a2 = load('finger-A-impression-2.png');
const b1 = load('finger-B-impression-1.png');

async function main() {
  const enrolled = await enrolFingerprint(a1);
  console.log(`Enrolled finger A: ${enrolled.minutiae} minutiae, template ${enrolled.bytes.length} bytes`);

  const results: Array<[string, Buffer]> = [
    ['same finger, same image', a1],
    ['same finger, second impression', a2],
    ['different finger', b1],
  ];
  let failures = 0;
  for (const [label, img] of results) {
    const probe = (await extractTemplate(img)).template;
    const score = scoreAgainst(probe, enrolled.bytes);
    const accepted = score >= MATCH_THRESHOLD;
    const expected = label !== 'different finger';
    const ok = accepted === expected;
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: score ${score.toFixed(1)} -> ${accepted ? 'accept' : 'reject'}`);
  }

  const photo = Buffer.from('pretend-this-is-an-id-photo');
  const salt = newSalt();
  const hash = hashPhoto(photo, salt);
  const checks: Array<[string, boolean, boolean]> = [
    ['photo: identical file', photoMatches(photo, salt, hash), true],
    ['photo: different file', photoMatches(Buffer.from('another'), salt, hash), false],
    ['photo: wrong salt', photoMatches(photo, newSalt(), hash), false],
  ];
  for (const [label, got, want] of checks) {
    if (got !== want) failures++;
    console.log(`${got === want ? 'PASS' : 'FAIL'}  ${label}`);
  }

  const t0 = Date.now();
  const pipeline = await buildPipeline(a1);
  console.log(`Pipeline: ${pipeline.stages.length} stages, ${pipeline.endings} endings, ${pipeline.bifurcations} bifurcations (${Date.now() - t0} ms)`);
  const out = process.argv[2];
  if (out) {
    mkdirSync(out, { recursive: true });
    for (const s of pipeline.stages) {
      writeFileSync(join(out, `${s.id}.png`), Buffer.from(s.image.split(',')[1], 'base64'));
    }
    console.log('Stage images written to', out);
  }
  if (failures) {
    console.error(`${failures} check(s) failed`);
    process.exit(1);
  }
  console.log('All checks passed');
}
main();
