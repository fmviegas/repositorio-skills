import { randomUUID } from 'node:crypto';
import { Product } from '@loja/catalog';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule } from '../../database/database.module.js';
import { DatabaseService } from '../../database/database.service.js';
import { SqlProductReport } from './sql-product.report.js';
import { SqlProductRepository } from './sql-product.repository.js';

describe('SqlProductReport', () => {
  let moduleRef: TestingModule;
  let report: SqlProductReport;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [SqlProductReport, SqlProductRepository],
    }).compile();
    report = moduleRef.get(SqlProductReport);
  });
  beforeEach(async () => {
    await moduleRef.get(DatabaseService).execute('DELETE FROM products');
  });
  afterAll(() => moduleRef.get(DatabaseService).onApplicationShutdown());

  let count = 0;
  const create = (createdAt: string, priceInCents = 1000) =>
    moduleRef.get(SqlProductRepository).create(
      new Product({
        sellerId: randomUUID(),
        sku: `P-${(count += 1)}`,
        name: `Produto de ${priceInCents}`,
        priceInCents,
        createdAt: new Date(createdAt),
      }),
    );
  const summarize = () =>
    report.summarize({
      firstMonth: '2025-12',
      lastMonth: '2026-01',
      previousFirstMonth: '2025-10',
      timeZone: 'America/Sao_Paulo',
    });

  it('sem produtos, devolve zeros e nenhuma média', async () => {
    expect(await summarize()).toEqual({
      previousTotal: 0,
      averagePriceInCents: null,
      byMonth: [],
      byPriceRange: [0, 0, 0],
      mostExpensive: [],
    });
  });

  it('conta cada produto no mês do Brasil, e nada fora do período', async () => {
    await create('2025-10-01T02:59:59Z'); // setembro: antes dos dois períodos
    await create('2025-10-01T03:00:00Z'); // outubro: período anterior
    await create('2025-12-01T02:59:59Z'); // novembro: período anterior
    await create('2025-12-01T03:00:00Z'); // dezembro
    await create('2026-01-01T02:59:59Z'); // dezembro, embora no UTC já seja janeiro
    await create('2026-02-01T02:59:59Z'); // janeiro
    await create('2026-02-01T03:00:00Z'); // fevereiro: depois do período

    const { previousTotal, byMonth } = await summarize();
    expect(previousTotal).toBe(2);
    expect(byMonth).toEqual([
      { month: '2025-12', total: 2 },
      { month: '2026-01', total: 1 },
    ]);
  });

  it('separa os preços nas faixas, com cada limite na faixa de cima', async () => {
    for (const price of [0, 1999, 2000, 9999, 10_000]) {
      await create('2026-01-10T12:00:00Z', price);
    }

    const { byPriceRange, averagePriceInCents } = await summarize();
    expect(byPriceRange).toEqual([2, 2, 1]);
    expect(averagePriceInCents).toBe(4800); // 23998 / 5 = 4799,6
  });

  it('traz só os 5 mais caros do período, em ordem', async () => {
    await create('2025-11-10T12:00:00Z', 99_999); // fora do período
    for (const price of [100, 600, 300, 500, 200, 400]) {
      await create('2026-01-10T12:00:00Z', price);
    }

    const { mostExpensive } = await summarize();
    expect(mostExpensive.map((item) => item.priceInCents)).toEqual([
      600, 500, 400, 300, 200,
    ]);
    expect(mostExpensive[0]).toEqual({
      id: expect.any(String) as string,
      name: 'Produto de 600',
      priceInCents: 600,
    });
  });
});
