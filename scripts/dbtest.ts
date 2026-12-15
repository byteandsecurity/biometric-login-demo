/**
 * Tests the SQL in db/schema.sql and src/lib/store.ts against an in-process Postgres (PGlite).
 *   npm run dbtest
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { createPgStore, SCHEMA_SQL } from '../src/lib/store';

const norm = (s: string) => s.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
let failures = 0;
const check = (label: string, ok: boolean) => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
};

async function main() {
  const file = readFileSync(join(process.cwd(), 'db/schema.sql'), 'utf8');
  check('db/schema.sql matches SCHEMA_SQL in store.ts', norm(file) === norm(SCHEMA_SQL));

  const db = new PGlite();
  const store = createPgStore(async (text, params) => (await db.query(text, params as unknown[])).rows as Record<string, unknown>[]);

  const user = { username: 'Stephanie_K', template: Buffer.from([1, 2, 3, 250, 251, 252]), photoSalt: 'ab'.repeat(16), photoHash: 'cd'.repeat(64) };
  check('create returns true for a new user', (await store.create(user)) === true);
  check('create returns false for a duplicate username', (await store.create(user)) === false);
  check('username uniqueness is case-insensitive', (await store.create({ ...user, username: 'STEPHANIE_k' })) === false);

  const found = await store.find('stephanie_k');
  check('find is case-insensitive and returns the record', found?.username === 'Stephanie_K');
  check('template round-trips byte for byte', found !== null && Buffer.compare(found.template, user.template) === 0);
  check('salt and hash round-trip', found?.photoSalt === user.photoSalt && found?.photoHash === user.photoHash);
  check('unknown user returns null', (await store.find('nobody')) === null);
  check('SQL injection attempt is treated as a plain (unknown) name', (await store.find("x' OR '1'='1")) === null);

  if (failures) process.exit(1);
  console.log('All database checks passed');
}
main();
