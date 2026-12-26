import type { Product } from '../model';

/** O que os casos de uso de produto devolvem. */
export interface ProductOutput {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly priceInCents: number;
  readonly description: string | null;
}

/** Campo a campo: um campo novo na entidade só aparece para quem chama se for acrescentado aqui. */
export function toProductOutput({ id, sku, name, priceInCents, description }: Product): ProductOutput {
  return { id, sku, name, priceInCents, description };
}
