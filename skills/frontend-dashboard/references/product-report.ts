/** Os limites das faixas de preço, em centavos: até R$ 20, de R$ 20 a R$ 100 e daí para cima. */
export const PRICE_LIMITS = [2000, 10_000] as const;

export interface ProductReportPeriod {
  /** O primeiro mês, como `2026-01`. */
  readonly firstMonth: string;
  /** O último mês, inclusive. */
  readonly lastMonth: string;
  /** O primeiro mês do período anterior, que vai até a véspera de `firstMonth`. */
  readonly previousFirstMonth: string;
  /** O fuso que decide em que mês cada data cai: `America/Sao_Paulo`. */
  readonly timeZone: string;
}

export interface ProductReportData {
  /** Quantos produtos foram criados no período anterior. */
  readonly previousTotal: number;
  /** `null` se não houver produtos no período. */
  readonly averagePriceInCents: number | null;
  /** Só os meses que têm produtos, em ordem. */
  readonly byMonth: readonly {
    readonly month: string;
    readonly total: number;
  }[];
  /** Um total para cada faixa de `PRICE_LIMITS`, da menor para a maior. */
  readonly byPriceRange: readonly [number, number, number];
  /** Os 5 mais caros do período, do maior preço para o menor. */
  readonly mostExpensive: readonly {
    readonly id: string;
    readonly name: string;
    readonly priceInCents: number;
  }[];
}

/** Os totais dos produtos criados num período. Quem soma é o banco: a lista inteira não sai de lá. */
export interface ProductReport {
  summarize(period: ProductReportPeriod): Promise<ProductReportData>;
}
