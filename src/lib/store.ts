import { neon } from '@neondatabase/serverless';

/**
 * What is kept for each user. The fingerprint is stored as a SourceAFIS template
 * (minutiae only, not an image). The photo is stored only as a salted SHA-512 hash.
 */
export interface UserRecord {
  username: string;
  template: Buffer;
  photoSalt: string;
  photoHash: string;
}

export interface Store {
  /** Returns false when the username is already taken. */
  create(user: UserRecord): Promise<boolean>;
  find(username: string): Promise<UserRecord | null>;
}

export type QueryFn = (text: string, params: unknown[]) => Promise<Record<string, unknown>[]>;

/** Keep in sync with db/schema.sql (a test checks that they match). */
export const SCHEMA_SQL = `CREATE TABLE IF NOT EXISTS biometric_users (
  id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username             TEXT        NOT NULL,
  username_key         TEXT        NOT NULL UNIQUE,
  fingerprint_template TEXT        NOT NULL,
  photo_salt           TEXT        NOT NULL,
  photo_hash           TEXT        NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

const INSERT_SQL = `INSERT INTO biometric_users (username, username_key, fingerprint_template, photo_salt, photo_hash)
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (username_key) DO NOTHING
RETURNING id`;

const SELECT_SQL = `SELECT username, fingerprint_template, photo_salt, photo_hash
FROM biometric_users
WHERE username_key = $1`;

const keyOf = (username: string) => username.toLowerCase();

/** Postgres-backed store. Works with Neon (over HTTP) or any function that runs a parameterised query. */
export function createPgStore(query: QueryFn): Store {
  let schemaReady: Promise<unknown> | null = null;
  const ensureSchema = () => (schemaReady ??= query(SCHEMA_SQL, []).catch((err) => {
    schemaReady = null;
    throw err;
  }));

  return {
    async create(user) {
      await ensureSchema();
      const rows = await query(INSERT_SQL, [
        user.username,
        keyOf(user.username),
        user.template.toString('base64'),
        user.photoSalt,
        user.photoHash,
      ]);
      return rows.length > 0;
    },
    async find(username) {
      await ensureSchema();
      const rows = await query(SELECT_SQL, [keyOf(username)]);
      const row = rows[0];
      if (!row) return null;
      return {
        username: String(row.username),
        template: Buffer.from(String(row.fingerprint_template), 'base64'),
        photoSalt: String(row.photo_salt),
        photoHash: String(row.photo_hash),
      };
    },
  };
}

/** Development-only store: lives in server memory and is lost on restart. */
function createMemoryStore(): Store {
  const g = globalThis as unknown as { __biometricUsers?: Map<string, UserRecord> };
  const users = (g.__biometricUsers ??= new Map());
  return {
    async create(user) {
      const key = keyOf(user.username);
      if (users.has(key)) return false;
      users.set(key, user);
      return true;
    },
    async find(username) {
      return users.get(keyOf(username)) ?? null;
    },
  };
}

let cached: Store | null = null;

export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (url) {
    const sql = neon(url);
    cached = createPgStore((text, params) => sql.query(text, params) as Promise<Record<string, unknown>[]>);
  } else if (process.env.NODE_ENV === 'production') {
    // Never fall back to memory in production: users would silently vanish.
    throw new Error('DATABASE_URL is not set');
  } else {
    console.warn('[store] DATABASE_URL not set: using a temporary in-memory store (development only).');
    cached = createMemoryStore();
  }
  return cached;
}
