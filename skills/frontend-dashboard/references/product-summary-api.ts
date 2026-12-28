import type { ProductSummaryOutput } from "@loja/catalog";
import { api } from "./api";
import type { ErrorMessages } from "./api-errors";
import { formatPrice } from "./price";
import { toQuery } from "./use-page";

export type ProductSummary = ProductSummaryOutput;

export const getProductSummary = (months: number) =>
  api.get<ProductSummary>(`/product-summary${toQuery({ months })}`);

/** O período vem de uma lista fixa: aqui só chegam as falhas gerais, como a sessão que terminou. */
export const SUMMARY_ERRORS: ErrorMessages<never> = {
  entity: "summary",
  fields: {},
};

/** O nome de uma faixa: `Até R$ 19,99`, `De R$ 20,00 a R$ 99,99`, `A partir de R$ 100,00`. */
export function priceRangeLabel({
  fromInCents,
  toInCents,
}: Omit<ProductSummary["byPriceRange"][number], "total">): string {
  if (toInCents === null) return `A partir de ${formatPrice(fromInCents)}`;
  const last = formatPrice(toInCents - 1);
  if (fromInCents === 0) return `Até ${last}`;
  return `De ${formatPrice(fromInCents)} a ${last}`;
}
