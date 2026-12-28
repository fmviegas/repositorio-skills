import { IntegerRule, RangeRule, RequiredRule, Validator, type UseCase } from '@loja/shared';
import { PRICE_LIMITS, type ProductReport, type ProductReportData } from '../provider';

const TIME_ZONE = 'America/Sao_Paulo';

export interface GetProductSummaryInput {
  /** Quantos meses, contando o atual. De 1 a 24. Padrão: 6. */
  readonly months?: number;
}

/** Os números do painel, todos sobre os produtos criados no período. */
export interface ProductSummaryOutput extends Omit<ProductReportData, 'byPriceRange'> {
  readonly months: number;
  readonly total: number;
  /** Todos os meses do período, em ordem. Um mês sem produtos vem com zero. */
  readonly byMonth: readonly {
    readonly month: string;
    readonly total: number;
  }[];
  /** De `fromInCents`, inclusive, a `toInCents`, que fica de fora. `null`: sem limite. */
  readonly byPriceRange: readonly {
    readonly fromInCents: number;
    readonly toInCents: number | null;
    readonly total: number;
  }[];
}

/** O resumo dos produtos para o painel. */
export class GetProductSummary implements UseCase<GetProductSummaryInput, ProductSummaryOutput> {
  constructor(
    private readonly report: ProductReport,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** @throws ValidationException (422) se `months` for inválido. */
  async execute({ months = 6 }: GetProductSummaryInput): Promise<ProductSummaryOutput> {
    Validator.validate([
      // Sem um máximo, um único pedido varreria a tabela inteira.
      {
        fieldCode: 'months',
        value: months,
        rules: [new RequiredRule(), new IntegerRule(), new RangeRule(1, 24)],
      },
    ]);

    const lastMonth = monthOf(this.now());
    const firstMonth = addMonths(lastMonth, 1 - months);
    const data = await this.report.summarize({
      firstMonth,
      lastMonth,
      previousFirstMonth: addMonths(firstMonth, -months),
      timeZone: TIME_ZONE,
    });

    const totals = new Map(data.byMonth.map(({ month, total }) => [month, total]));
    const byMonth = Array.from({ length: months }, (_, index) => {
      const month = addMonths(firstMonth, index);
      return { month, total: totals.get(month) ?? 0 };
    });
    return {
      ...data,
      months,
      total: byMonth.reduce((sum, { total }) => sum + total, 0),
      byMonth,
      byPriceRange: data.byPriceRange.map((total, index) => ({
        fromInCents: PRICE_LIMITS[index - 1] ?? 0,
        toInCents: PRICE_LIMITS[index] ?? null,
        total,
      })),
    };
  }
}

/** O mês de uma data, no fuso do sistema: às 22h do dia 31, em São Paulo, o UTC já virou o mês. */
function monthOf(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value;
  return `${part('year')}-${part('month')}`;
}

function addMonths(month: string, count: number): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7);
}
