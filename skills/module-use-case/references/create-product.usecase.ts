import { ConflictError, type UseCase } from '@loja/shared';
import { Product } from '../model';
import type { ProductRepository } from '../provider';
import { toProductOutput, type ProductOutput } from './product.output';

export interface CreateProductInput {
  /** Quem está logado. Vem da sessão, nunca do corpo da requisição. */
  readonly sellerId: string;
  readonly sku: string;
  readonly name: string;
  readonly priceInCents: number;
  readonly description?: string | null;
}

/** Cadastra um produto de quem está logado. */
export class CreateProduct implements UseCase<CreateProductInput, ProductOutput> {
  constructor(private readonly products: Pick<ProductRepository, 'create' | 'findBySku'>) {}

  /**
   * @throws ValidationException (422) com todas as falhas dos campos.
   * @throws ConflictError (409) se o código já estiver em uso.
   */
  async execute({ sellerId, sku, name, priceInCents, description }: CreateProductInput): Promise<ProductOutput> {
    // O construtor valida: daqui em diante o produto é válido e o código está normalizado.
    const product = new Product({ sellerId, sku, name, priceInCents, description });

    // Dá um erro claro no caso comum. A garantia é do índice único, no create().
    if (await this.products.findBySku(product.sku)) throw new ConflictError('product.sku.already.in.use');

    await this.products.create(product);
    return toProductOutput(product);
  }
}
