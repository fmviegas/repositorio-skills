import type {
  CreateRepository,
  FindByIdRepository,
  FindPageRepository,
  UpdateRepository,
} from '@loja/shared';
import type { Product } from '../model';

export interface ProductFilter {
  /** Parte do nome, sem diferenciar maiúsculas. */
  readonly name?: string;
}

/**
 * Onde os produtos ficam guardados. `create` lança `ConflictError` (`product.sku.already.in.use`)
 * se o código já existir: só o banco, com um índice único, garante isso quando dois cadastros
 * chegam ao mesmo tempo. Sem `sort`, `findPage` traz os mais novos primeiro.
 */
export interface ProductRepository
  extends CreateRepository<Product>,
    UpdateRepository<Product>,
    FindByIdRepository<Product>,
    FindPageRepository<Product, ProductFilter> {
  /** Recebe o código já normalizado (`Product.normalizeSku`). Devolve `null` se não encontrar. */
  findBySku(sku: string): Promise<Product | null>;
}
