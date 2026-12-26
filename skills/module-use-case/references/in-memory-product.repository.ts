import { ConflictError, NotFoundError, type Page, type PageRequest } from '@loja/shared';
import type { Product, ProductFilter, ProductRepository } from '../src';

/** Repositório para os testes, com os mesmos erros que a interface promete. */
export class InMemoryProductRepository implements ProductRepository {
  readonly saved: Product[];

  constructor(...products: Product[]) {
    this.saved = products;
  }

  async create(product: Product): Promise<void> {
    // Sem await entre conferir e salvar: atômico, como o índice único do banco.
    if (this.saved.some(other => other.sku === product.sku)) throw new ConflictError('product.sku.already.in.use');
    this.saved.push(product);
  }

  async update(product: Product): Promise<void> {
    const index = this.saved.findIndex(other => other.id === product.id);
    if (index < 0) throw new NotFoundError('product.not.found');
    this.saved[index] = product;
  }

  async findById(id: string): Promise<Product | null> {
    return this.saved.find(product => product.id === id) ?? null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    return this.saved.find(product => product.sku === sku) ?? null;
  }

  /** Os últimos gravados primeiro. A ordenação escolhida por quem chama é testada no banco. */
  async findPage({ page, size, filter, sort }: PageRequest<Product, ProductFilter>): Promise<Page<Product>> {
    if (sort) throw new Error('este repositório de teste não ordena');
    const name = filter?.name?.toLowerCase() ?? '';
    const matches = this.saved.filter(product => product.name.toLowerCase().includes(name)).reverse();
    return {
      items: matches.slice((page - 1) * size, page * size),
      page,
      size,
      total: matches.length,
      totalPages: Math.ceil(matches.length / size),
    };
  }
}
