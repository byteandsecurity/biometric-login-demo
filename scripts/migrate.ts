/**
 * Creates the table in your Neon database.
 *   DATABASE_URL="postgresql://..." npm run db:migrate
 * (The app also creates the table on first use, so this step is optional.)
 */
import { neon } from '@neondatabase/serverless';
import { SCHEMA_SQL } from '../src/lib/store';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL to your Neon connection string first.');
  process.exit(1);
}
neon(url)
  .query(SCHEMA_SQL, [])
  .then(() => console.log('Table biometric_users is ready.'))
  .catch((err) => {
    console.error('Migration failed:', err.message);
    process.exit(1);
  });
