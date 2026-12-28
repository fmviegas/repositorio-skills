import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { testDatabaseUrl } from '../../test/database-url.js';
import { migrate } from './migrate.js';

describe('migrate', () => {
  const url = testDatabaseUrl(process.env.DATABASE_URL);
  // Um schema à parte: as migrações deste teste não se misturam com as do projeto.
  const schema = 'migrate_check';
  const inSchema = new URL(url);
  inSchema.searchParams.set('options', `-c search_path=${schema}`);
  const client = new pg.Client({ connectionString: url });
  let folder: string;

  beforeAll(() => client.connect());
  afterAll(() => client.end());
  beforeEach(async () => {
    folder = mkdtempSync(path.join(tmpdir(), 'migrate-'));
    await client.query(`CREATE SCHEMA ${schema}`);
  });
  afterEach(async () => {
    rmSync(folder, { recursive: true });
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
  });

  const write = (name: string, sql: string) =>
    writeFileSync(path.join(folder, name), sql);
  const run = (dryRun = false) =>
    migrate(inSchema.toString(), { folder, dryRun });
  const tableExists = async (table: string) => {
    const { rows } = await client.query<{ name: string | null }>(
      'SELECT to_regclass($1) AS name',
      [`${schema}.${table}`],
    );
    return rows[0].name !== null;
  };

  it('aplica cada uma só uma vez, e o status não muda nada', async () => {
    write(
      '0001_a.sql',
      'CREATE TABLE a (id integer); CREATE TABLE b (id int);',
    );
    expect(await run(true)).toEqual(['0001_a.sql']);
    expect(await tableExists('schema_migrations')).toBe(false);

    expect(await run()).toEqual(['0001_a.sql']);
    expect(await tableExists('b')).toBe(true);
    expect(await run()).toEqual([]);
  });

  it('desfaz inteira a que falha, e mantém as anteriores', async () => {
    write('0001_a.sql', 'CREATE TABLE a (id integer);');
    write('0002_b.sql', 'CREATE TABLE b (id integer); SELECT * FROM nada;');

    await expect(run()).rejects.toThrow('0002_b.sql');
    expect(await tableExists('a')).toBe(true);
    expect(await tableExists('b')).toBe(false);
    expect(await run(true)).toEqual(['0002_b.sql']);
  });

  it('duas ao mesmo tempo não aplicam a mesma', async () => {
    write('0001_a.sql', 'CREATE TABLE a (id integer);');
    const results = await Promise.all([run(), run()]);
    expect(results.flat()).toEqual(['0001_a.sql']);
  });
});
