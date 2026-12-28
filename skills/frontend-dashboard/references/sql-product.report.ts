import { Injectable } from '@nestjs/common';
import {
  PRICE_LIMITS,
  type ProductReport,
  type ProductReportData,
  type ProductReportPeriod,
} from '@loja/catalog';
import { DatabaseService } from '../../database/database.service.js';

/** A meia-noite de um dia, no fuso do relatório ($1). Assim a consulta usa o índice da data. */
const midnight = (param: string) =>
  `CAST(${param} AS timestamp) AT TIME ZONE $1`;
/** O período: do começo de $2 até antes de $3. */
const IN_PERIOD = `created_at >= ${midnight('$2')} AND created_at < ${midnight('$3')}`;

@Injectable()
export class SqlProductReport implements ProductReport {
  constructor(private readonly db: DatabaseService) {}

  async summarize({
    firstMonth,
    lastMonth,
    previousFirstMonth,
    timeZone,
  }: ProductReportPeriod): Promise<ProductReportData> {
    const start = `${firstMonth}-01`;
    const period = [timeZone, start, dayAfter(lastMonth)];
    const [[previous], [prices], months, mostExpensive] = await Promise.all([
      this.db.query<{ total: number }>(
        `SELECT CAST(COUNT(*) AS integer) AS total
         FROM products
         WHERE ${IN_PERIOD}`,
        [timeZone, `${previousFirstMonth}-01`, start],
      ),
      this.db.query<PricesRow>(
        `SELECT CAST(ROUND(AVG(price_in_cents)) AS integer) AS average,
                CAST(COUNT(CASE WHEN price_in_cents < $4 THEN 1 END)
                     AS integer) AS low,
                CAST(COUNT(CASE WHEN price_in_cents >= $4
                                 AND price_in_cents < $5 THEN 1 END)
                     AS integer) AS medium,
                CAST(COUNT(CASE WHEN price_in_cents >= $5 THEN 1 END)
                     AS integer) AS high
         FROM products
         WHERE ${IN_PERIOD}`,
        [...period, ...PRICE_LIMITS],
      ),
      this.db.query<{ year: number; month: number; total: number }>(
        `SELECT year, month, CAST(COUNT(*) AS integer) AS total
         FROM (
           SELECT CAST(EXTRACT(YEAR FROM created_at AT TIME ZONE $1)
                       AS integer) AS year,
                  CAST(EXTRACT(MONTH FROM created_at AT TIME ZONE $1)
                       AS integer) AS month
           FROM products
           WHERE ${IN_PERIOD}
         ) AS created
         GROUP BY year, month
         ORDER BY year, month`,
        period,
      ),
      this.db.query<{ id: string; name: string; price_in_cents: number }>(
        `SELECT id, name, price_in_cents
         FROM products
         WHERE ${IN_PERIOD}
         ORDER BY price_in_cents DESC, id
         FETCH FIRST 5 ROWS ONLY`,
        period,
      ),
    ]);
    return {
      previousTotal: previous.total,
      averagePriceInCents: prices.average,
      byMonth: months.map(({ year, month, total }) => ({
        month: `${year}-${String(month).padStart(2, '0')}`,
        total,
      })),
      byPriceRange: [prices.low, prices.medium, prices.high],
      mostExpensive: mostExpensive.map((row) => ({
        id: row.id,
        name: row.name,
        priceInCents: row.price_in_cents,
      })),
    };
  }
}

interface PricesRow {
  /** `null` se não houver nenhum produto. */
  readonly average: number | null;
  readonly low: number;
  readonly medium: number;
  readonly high: number;
}

/** O dia seguinte ao fim do mês: `2026-12` vira `2027-01-01`. */
function dayAfter(month: string): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 10);
}
