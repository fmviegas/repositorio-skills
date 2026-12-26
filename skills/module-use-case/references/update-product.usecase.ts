import { NotFoundError, RequiredRule, UuidRule, Validator, type UseCase } from '@loja/shared';
import type { ProductRepository } from '../provider';
import { toProductOutput, type ProductOutput } from './product.output';

/** Só muda o que for informado. `description: null` apaga a descrição. */
export interface UpdateProductInput {
  readonly id: string;
  /** Quem está logado. Vem da sessão, nunca do corpo da requisição. */
  readonly sellerId: string;
  readonly name?: string;
  readonly priceInCents?: number;
  readonly description?: string | null;
}

/** Altera um produto de quem está logado. */
export class UpdateProduct implements UseCase<UpdateProductInput, ProductOutput> {
  constructor(private readonly products: Pick<ProductRepository, 'findById' | 'update'>) {}

  /**
   * @throws ValidationException (422) se o id ou um campo for inválido.
   * @throws NotFoundError (404) se o produto não existir ou for de outra pessoa.
   */
  async execute({ id, sellerId, ...changes }: UpdateProductInput): Promise<ProductOutput> {
    // Um id que não é UUID faria o banco falhar, e a resposta seria 500.
    Validator.validate([{ fieldCode: 'product.id', value: id, rules: [new RequiredRule(), new UuidRule()] }]);

    const product = await this.products.findById(id);
    // O mesmo erro nos dois casos, para não revelar os produtos dos outros.
    if (!product || product.sellerId !== sellerId) throw new NotFoundError('product.not.found');

    // O valor padrão só vale para undefined: um null passa, e a validação decide.
    // Campo a campo: um `sku` ou `sellerId` a mais na entrada é ignorado.
    const {
      name = product.name,
      priceInCents = product.priceInCents,
      description = product.description,
    } = changes;
    const updated = product.clone({ name, priceInCents, description });

    await this.products.update(updated);
    return toProductOutput(updated);
  }
}
