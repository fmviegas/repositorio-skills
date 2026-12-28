/**
 * Aplica as migrações que faltam: `npm run db:migrate`. Com `--status`, só mostra quais são.
 *
 * Cada arquivo de `migrations/` roda uma vez, na ordem do nome, numa transação própria. O Node
 * roda este arquivo direto, sem build: por isso ele não importa outros arquivos do projeto. Em
 * produção, depois do build: `node dist/database/migrate.js`.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

/** A mesma pasta, a partir de `src/database` e de `dist/database`. */
const FOLDER = path.resolve(import.meta.dirname, '../../migrations');
const NAME = /^\d{4}_[a-z0-9_]+\.sql$/;
/** Um número qualquer: impede duas migrações ao mesmo tempo. */
const LOCK = 7_201_943;

interface Migration {
  readonly name: string;
  readonly sql: string;
  readonly checksum: string;
}

export function readMigrations(folder = FOLDER): Migration[] {
  const names = readdirSync(folder)
    .filter((name) => name.endsWith('.sql'))
    .sort();
  const numbers = new Set<string>();
  return names.map((name) => {
    if (!NAME.test(name)) {
      throw new Error(
        `${name}: o nome tem de ser como 0001_create_products.sql.`,
      );
    }
    const number = name.slice(0, 4);
    if (numbers.has(number)) {
      throw new Error(`há mais de uma migração com o número ${number}.`);
    }
    numbers.add(number);
    // O git pode trocar o fim de linha: o mesmo SQL tem de dar o mesmo resultado.
    const sql = readFileSync(path.join(folder, name), 'utf8')
      .replace(/^\uFEFF/, '')
      .replaceAll('\r\n', '\n');
    const checksum = createHash('sha256').update(sql).digest('hex');
    return { name, sql, checksum };
  });
}

/** As que faltam aplicar. Recusa um histórico que não bate com os arquivos. */
export function pendingMigrations(
  migrations: readonly Migration[],
  applied: ReadonlyMap<string, string>,
): Migration[] {
  const names = new Set(migrations.map(({ name }) => name));
  const missing = [...applied.keys()].filter((name) => !names.has(name));
  if (missing.length > 0) {
    throw new Error(
      `o banco tem migrações sem arquivo: ${missing.join(', ')}.`,
    );
  }
  const last = [...applied.keys()].sort().at(-1) ?? '';
  return migrations.filter(({ name, checksum }) => {
    const done = applied.get(name);
    if (done === undefined) {
      if (name < last) {
        throw new Error(
          `${name} vem antes de uma já aplicada. Dê a ela o próximo número.`,
        );
      }
      return true;
    }
    if (done !== checksum) {
      throw new Error(
        `${name} mudou depois de aplicada. Desfaça e crie outra.`,
      );
    }
    return false;
  });
}

/** Devolve os nomes das migrações aplicadas agora ou, com `dryRun`, das que faltam. */
export async function migrate(
  url: string,
  { folder = FOLDER, dryRun = false } = {},
): Promise<string[]> {
  const migrations = readMigrations(folder);
  const client = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    if (!dryRun) {
      await client.query('SELECT pg_advisory_lock($1)', [LOCK]);
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          name       varchar(200) PRIMARY KEY,
          checksum   char(64)     NOT NULL,
          applied_at timestamptz  NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`);
    }
    const pending = pendingMigrations(migrations, await readApplied(client));
    if (!dryRun)
      for (const migration of pending) await apply(client, migration);
    return pending.map(({ name }) => name);
  } finally {
    await client.end();
  }
}

async function readApplied(client: pg.Client): Promise<Map<string, string>> {
  const { rows: tables } = await client.query<{ name: string | null }>(
    "SELECT to_regclass('schema_migrations') AS name",
  );
  if (!tables[0]?.name) return new Map();
  const { rows } = await client.query<{ name: string; checksum: string }>(
    'SELECT name, checksum FROM schema_migrations',
  );
  return new Map(rows.map(({ name, checksum }) => [name, checksum]));
}

async function apply(client: pg.Client, migration: Migration): Promise<void> {
  const { name, sql, checksum } = migration;
  await client.query('BEGIN');
  try {
    // O texto vem de um arquivo do projeto, nunca de quem usa o sistema.
    await client.query(sql);
    await client.query(
      'INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)',
      [name, checksum],
    );
    await client.query('COMMIT');
  } catch (cause) {
    await client.query('ROLLBACK').catch(() => undefined);
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`${name}: ${reason}`, { cause });
  }
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'falta a variável DATABASE_URL. Veja o .env.example do backend.',
    );
  }
  const dryRun = process.argv.includes('--status');
  const names = await migrate(url, { dryRun });
  const label = dryRun ? 'falta aplicar' : 'aplicada';
  console.log(
    names.map((name) => `${label}: ${name}`).join('\n') ||
      'Em dia: nada a aplicar.',
  );
}

const script = process.argv[1];
if (script && realpathSync(script) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    const { code, message } = error as { code?: string; message: string };
    const reason =
      code === 'ECONNREFUSED'
        ? 'o banco não responde. Em desenvolvimento, suba-o com: npm run db:start -w apps/backend'
        : message;
    console.error(`Migração não aplicada: ${reason}`);
    process.exitCode = 1;
  });
}
