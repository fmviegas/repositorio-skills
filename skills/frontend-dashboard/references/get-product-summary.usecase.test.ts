import { describe, expect, it } from '@jest/globals';
import { ValidationException } from '@loja/shared';
import { GetProductSummary, type ProductReport, type ProductReportData, type ProductReportPeriod } from '../index';

const data: ProductReportData = {
  previousTotal: 4,
  averagePriceInCents: 3500,
  byMonth: [
    { month: '2025-12', total: 2 },
    { month: '2026-02', total: 3 },
  ],
  byPriceRange: [1, 4, 0],
  mostExpensive: [{ id: '1', name: 'Café', priceInCents: 9900 }],
};

function setup(now: string, answer = data) {
  const periods: ProductReportPeriod[] = [];
  const report: ProductReport = {
    summarize: period => {
      periods.push(period);
      return Promise.resolve(answer);
    },
  };
  return {
    periods,
    getSummary: new GetProductSummary(report, () => new Date(now)),
  };
}

describe('GetProductSummary', () => {
  it('pede o período até o mês atual, e o anterior com o mesmo tamanho', async () => {
    const { periods, getSummary } = setup('2026-02-10T12:00:00Z');
    await getSummary.execute({ months: 3 });

    expect(periods).toEqual([
      {
        firstMonth: '2025-12',
        lastMonth: '2026-02',
        previousFirstMonth: '2025-09',
        timeZone: 'America/Sao_Paulo',
      },
    ]);
  });

  it('usa o mês do Brasil, e não o do UTC, na virada', async () => {
    const { periods, getSummary } = setup('2026-03-01T01:00:00Z');
    await getSummary.execute({ months: 1 });

    expect(periods[0]).toMatchObject({
      firstMonth: '2026-02',
      lastMonth: '2026-02',
    });
  });

  it('completa com zero os meses sem produtos, e soma o total', async () => {
    const result = await setup('2026-02-10T12:00:00Z').getSummary.execute({
      months: 3,
    });

    expect(result.byMonth).toEqual([
      { month: '2025-12', total: 2 },
      { month: '2026-01', total: 0 },
      { month: '2026-02', total: 3 },
    ]);
    expect(result).toMatchObject({
      months: 3,
      total: 5,
      previousTotal: 4,
      averagePriceInCents: 3500,
    });
  });

  it('diz de quanto a quanto vai cada faixa de preço', async () => {
    const { byPriceRange } = await setup('2026-02-10T12:00:00Z').getSummary.execute({});

    expect(byPriceRange).toEqual([
      { fromInCents: 0, toInCents: 2000, total: 1 },
      { fromInCents: 2000, toInCents: 10_000, total: 4 },
      { fromInCents: 10_000, toInCents: null, total: 0 },
    ]);
  });

  it('sem entrada, traz 6 meses', async () => {
    expect((await setup('2026-02-10T12:00:00Z').getSummary.execute({})).byMonth).toHaveLength(6);
  });

  it.each([
    [0, 'months.range.value'],
    [25, 'months.range.value'],
    [1.5, 'months.invalid.integer'],
  ])('rejeita %s meses', async (months, code) => {
    const { periods, getSummary } = setup('2026-02-10T12:00:00Z');
    const error: unknown = await getSummary.execute({ months }).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors.map(item => item.fullCode)).toEqual([code]);
    expect(periods).toEqual([]);
  });
});
