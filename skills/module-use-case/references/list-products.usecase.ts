import {
  IntegerRule,
  MaxLengthRule,
  MinRule,
  RangeRule,
  RequiredRule,
  Validator,
  type Page,
  type UseCase,
} from '@loja/shared';
import type { ProductRepository } from '../provider';
import { toProductOutput, type ProductOutput } from './product.output';

export interface ListProductsInput {
  /** Começa em 1. Padrão: 1. */
  readonly page?: number;
  /** De 1 a 100. Padrão: 20. */
  readonly size?: number;
  /** Parte do nome. */
  readonly name?: string;
}

/** Os produtos à venda, dos mais novos para os mais antigos. */
export class ListProducts implements UseCase<ListProductsInput, Page<ProductOutput>> {
  constructor(private readonly products: Pick<ProductRepository, 'findPage'>) {}

  /** @throws ValidationException (422) se a página, o tamanho ou o filtro forem inválidos. */
  async execute({ page = 1, size = 20, name }: ListProductsInput): Promise<Page<ProductOutput>> {
    Validator.validate([
      { fieldCode: 'page', value: page, rules: [new RequiredRule(), new IntegerRule(), new MinRule(1)] },
      // Sem um máximo, um único pedido traria a tabela inteira.
      { fieldCode: 'size', value: size, rules: [new RequiredRule(), new IntegerRule(), new RangeRule(1, 100)] },
      { fieldCode: 'name', value: name, rules: [new MaxLengthRule(120)] },
    ]);

    const result = await this.products.findPage({ page, size, filter: { name: name?.trim() || undefined } });
    return { ...result, items: result.items.map(toProductOutput) };
  }
}
