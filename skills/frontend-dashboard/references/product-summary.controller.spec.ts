import request from 'supertest';
import type { ProductReport, ProductReportPeriod } from '@loja/catalog';
import {
  createAuthApp,
  sessionCookie,
  type AuthApp,
} from '../../../test/auth-app.js';
import { CatalogModule } from './catalog.module.js';
import { SqlProductReport } from './sql-product.report.js';

describe('/product-summary', () => {
  let app: AuthApp['app'];
  let periods: ProductReportPeriod[];
  let cookie: string;

  beforeEach(async () => {
    periods = [];
    const report: ProductReport = {
      summarize: (period) => {
        periods.push(period);
        return Promise.resolve({
          previousTotal: 1,
          averagePriceInCents: 1000,
          byMonth: [{ month: period.lastMonth, total: 2 }],
          byPriceRange: [2, 0, 0],
          mostExpensive: [],
        });
      },
    };
    ({ app } = await createAuthApp({
      imports: [CatalogModule],
      customize: (builder) =>
        builder.overrideProvider(SqlProductReport).useValue(report),
    }));
    const user = {
      name: 'Ana Souza',
      email: 'ana@example.com',
      password: 'Senha#123',
    };
    await http().post('/auth/register').send(user).expect(201);
    const { headers } = await http().post('/auth/login').send(user).expect(200);
    cookie = sessionCookie(headers);
  });
  afterEach(() => app.close());

  const http = () => request(app.getHttpServer());
  const get = (query = '') =>
    http().get(`/product-summary${query}`).set('Cookie', cookie);

  it('exige login', async () => {
    await http().get('/product-summary').expect(401);
    expect(periods).toEqual([]);
  });

  it('devolve o resumo dos meses pedidos', async () => {
    const { body } = await get('?months=3').expect(200);

    expect(body).toMatchObject({ months: 3, total: 2, previousTotal: 1 });
    expect((body as { byMonth: unknown[] }).byMonth).toHaveLength(3);
  });

  it('sem período, usa o padrão', async () => {
    expect((await get().expect(200)).body).toMatchObject({ months: 6 });
  });

  it.each([
    ['months=abc', 400],
    ['months=0', 422],
    ['months=25', 422],
  ])('recusa ?%s com %i', async (query, status) => {
    await get(`?${query}`).expect(status);
    expect(periods).toEqual([]);
  });
});
