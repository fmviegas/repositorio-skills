import { Injectable } from '@nestjs/common';
import {
  Product,
  type ProductFilter,
  type ProductRepository,
} from '@loja/catalog';
import {
  ConflictError,
  NotFoundError,
  type Page,
  type PageRequest,
  type Sort,
} from '@loja/shared';
import { DatabaseService } from '../../database/database.service.js';
import { isUniqueViolation } from '../../database/errors.js';
import { contains } from '../../database/like.js';

/** Os campos que podem ordenar a lista, e a coluna de cada um. Nada de fora entra no SQL. */
const SORT_COLUMNS = new Map<string, string>([
  ['name', 'name'],
  ['priceInCents', 'price_in_cents'],
  ['createdAt', 'created_at'],
]);

@Injectable()
export class SqlProductRepository implements ProductRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(product: Product): Promise<void> {
    await this.write(
      `INSERT INTO products
         (id, seller_id, sku, name, price_in_cents, description, created_at,
          updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        product.id,
        product.sellerId,
        product.sku,
        product.name,
        product.priceInCents,
        product.description,
        product.createdAt,
        product.updatedAt,
      ],
    );
  }

  async update(product: Product): Promise<void> {
    const count = await this.write(
      `UPDATE products
       SET seller_id = $2,
           sku = $3,
           name = $4,
           price_in_cents = $5,
           description = $6,
           updated_at = $7
       WHERE id = $1`,
      [
        product.id,
        product.sellerId,
        product.sku,
        product.name,
        product.priceInCents,
        product.description,
        product.updatedAt,
      ],
    );
    if (count === 0) throw new NotFoundError('product.not.found');
  }

  async findById(id: string): Promise<Product | null> {
    const [row] = await this.db.query<ProductRow>(
      `SELECT id, seller_id, sku, name, price_in_cents, description,
              created_at, updated_at
       FROM products
       WHERE id = $1`,
      [id],
    );
    return row ? toEntity(row) : null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    const [row] = await this.db.query<ProductRow>(
      `SELECT id, seller_id, sku, name, price_in_cents, description,
              created_at, updated_at
       FROM products
       WHERE sku = $1`,
      [sku],
    );
    return row ? toEntity(row) : null;
  }

  async findPage({
    page,
    size,
    filter,
    sort = [{ field: 'createdAt', direction: 'desc' }],
  }: PageRequest<Product, ProductFilter>): Promise<Page<Product>> {
    // Sem busca, vira '%%', que aceita todos.
    const name = contains(filter?.name ?? '');
    const [[{ total }], rows] = await Promise.all([
      this.db.query<{ total: number }>(
        `SELECT CAST(COUNT(*) AS integer) AS total
         FROM products
         WHERE LOWER(name) LIKE LOWER($1) ESCAPE '!'`,
        [name],
      ),
      this.db.query<ProductRow>(
        `SELECT id, seller_id, sku, name, price_in_cents, description,
                created_at, updated_at
         FROM products
         WHERE LOWER(name) LIKE LOWER($1) ESCAPE '!'
         ORDER BY ${orderBy(sort)}
         OFFSET $2 ROWS FETCH NEXT $3 ROWS ONLY`,
        [name, (page - 1) * size, size],
      ),
    ]);
    return {
      items: rows.map(toEntity),
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    };
  }

  private async write(text: string, params: unknown[]): Promise<number> {
    try {
      return await this.db.execute(text, params);
    } catch (error) {
      if (isUniqueViolation(error, 'products_sku_key')) {
        throw new ConflictError('product.sku.already.in.use');
      }
      throw error;
    }
  }
}

function orderBy(sort: readonly Sort<Product>[]): string {
  const columns = sort.map(({ field, direction }) => {
    const column = SORT_COLUMNS.get(field);
    if (!column) throw new Error(`products não ordena por ${field}`);
    return `${column} ${direction === 'desc' ? 'DESC' : 'ASC'}`;
  });
  // O id desempata: sem ele, um item pode repetir ou sumir entre as páginas.
  return [...columns, 'id'].join(', ');
}

/** Uma linha da tabela `products`, com os tipos que o banco devolve. */
interface ProductRow {
  readonly id: string;
  readonly seller_id: string;
  readonly sku: string;
  readonly name: string;
  readonly price_in_cents: number;
  readonly description: string | null;
  readonly created_at: Date;
  readonly updated_at: Date;
}

function toEntity(row: ProductRow): Product {
  return new Product({
    id: row.id,
    sellerId: row.seller_id,
    sku: row.sku,
    name: row.name,
    priceInCents: row.price_in_cents,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}
