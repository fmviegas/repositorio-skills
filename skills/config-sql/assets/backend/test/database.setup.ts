import pg from 'pg';
import { migrate } from '../src/database/migrate.js';
import { testDatabaseUrl } from './database-url.js';

/** Recria o banco de testes e aplica as migrações, uma vez antes de todos os testes. */
export default async function setup() {
  const url = testDatabaseUrl(process.env.DATABASE_URL);
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  const server = new URL(url);
  server.pathname = '/postgres';

  const client = new pg.Client({ connectionString: server.toString() });
  await client.connect().catch((cause: unknown) => {
    throw new Error(
      'O banco não responde. Suba-o com: npm run db:start -w apps/backend',
      { cause },
    );
  });
  try {
    const id = client.escapeIdentifier(name);
    await client.query(`DROP DATABASE IF EXISTS ${id} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${id}`);
  } finally {
    await client.end();
  }
  await migrate(url);
}
