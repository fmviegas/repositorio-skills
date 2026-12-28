import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule } from './database.module.js';
import { DatabaseService } from './database.service.js';

describe('DatabaseService', () => {
  let moduleRef: TestingModule;
  let db: DatabaseService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile();
    db = moduleRef.get(DatabaseService);
    await db.execute('CREATE TABLE service_check (value integer)');
  });
  beforeEach(() => db.execute('DELETE FROM service_check'));
  afterAll(async () => {
    await db.execute('DROP TABLE service_check');
    await db.onApplicationShutdown();
  });

  const values = async () =>
    (
      await db.query<{ value: number }>(
        'SELECT value FROM service_check ORDER BY value',
      )
    ).map((row) => row.value);
  const insert = 'INSERT INTO service_check (value) VALUES ($1)';

  it('devolve as linhas e quantas mudaram', async () => {
    expect(await db.execute(insert, [1])).toBe(1);
    expect(await db.execute('DELETE FROM service_check')).toBe(1);
    expect(await db.execute('DELETE FROM service_check')).toBe(0);
    expect(await values()).toEqual([]);
  });

  it('grava a transação inteira ou nada dela', async () => {
    await db.transaction(async (sql) => {
      await sql.execute(insert, [1]);
      await sql.execute(insert, [2]);
    });
    await expect(
      db.transaction(async (sql) => {
        await sql.execute(insert, [3]);
        throw new Error('desistiu');
      }),
    ).rejects.toThrow('desistiu');

    expect(await values()).toEqual([1, 2]);
  });
});
