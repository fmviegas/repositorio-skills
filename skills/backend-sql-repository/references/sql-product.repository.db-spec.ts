import { randomUUID } from 'node:crypto';
import { Product, type ProductProps } from '@loja/catalog';
import { ConflictError, NotFoundError } from '@loja/shared';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule } from '../../database/database.module.js';
import { DatabaseService } from '../../database/database.service.js';
import { SqlProductRepository } from './sql-product.repository.js';

describe('SqlProductRepository', () => {
  let moduleRef: TestingModule;
  let products: SqlProductRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [SqlProductRepository],
    }).compile();
    products = moduleRef.get(SqlProductRepository);
  });
  beforeEach(async () => {
    await moduleRef.get(DatabaseService).execute('DELETE FROM products');
  });
  afterAll(() => moduleRef.get(DatabaseService).onApplicationShutdown());

  const newProduct = (props: Partial<ProductProps> = {}) =>
    new Product({
      sellerId: randomUUID(),
      sku: 'CAFE-1',
      name: 'Café',
      priceInCents: 1990,
      ...props,
    });

  it('devolve o produto como foi gravado, no limite de cada campo', async () => {
    const product = newProduct({
      sku: 'A'.repeat(20),
      name: 'é'.repeat(120),
      priceInCents: 2_147_483_647,
      description: 'ç'.repeat(1000),
    });
    await products.create(product);

    expect(await products.findById(product.id)).toEqual(product);
    expect(await products.findBySku(product.sku)).toEqual(product);
  });

  it('devolve null quando não encontra', async () => {
    expect(await products.findById(randomUUID())).toBeNull();
    expect(await products.findBySku('NADA')).toBeNull();
  });

  it('atualiza todos os campos, e apaga um opcional', async () => {
    const product = newProduct({ description: 'Torrado' });
    await products.create(product);
    const changed = product.clone({
      sellerId: randomUUID(),
      sku: 'CAFE-2',
      name: 'Café especial',
      priceInCents: 0,
      description: null,
    });
    await products.update(changed);

    expect(await products.findById(product.id)).toEqual(changed);
    await expect(products.update(newProduct({ sku: 'OUTRO' }))).rejects.toEqual(
      new NotFoundError('product.not.found'),
    );
  });

  it('recusa código repetido, mesmo com cadastros ao mesmo tempo', async () => {
    const results = await Promise.allSettled([
      products.create(newProduct()),
      products.create(newProduct()),
    ]);

    const errors = results
      .filter((r) => r.status === 'rejected')
      .map((r) => r.reason as unknown);
    expect(errors).toEqual([new ConflictError('product.sku.already.in.use')]);
  });

  it('recusa trocar para o código de outro', async () => {
    const other = newProduct({ sku: 'CHA-1' });
    await products.create(newProduct());
    await products.create(other);

    await expect(
      products.update(other.clone({ sku: 'CAFE-1' })),
    ).rejects.toEqual(new ConflictError('product.sku.already.in.use'));
  });

  it('não confunde id repetido com código repetido', async () => {
    const product = newProduct();
    await products.create(product);

    const error = await products
      .create(product.clone({ sku: 'OUTRO' }))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ConflictError);
  });

  it('pagina sem repetir nem pular, com datas iguais', async () => {
    const createdAt = new Date();
    for (let i = 0; i < 5; i += 1) {
      await products.create(newProduct({ sku: `P-${i}`, createdAt }));
    }
    const pages = await Promise.all(
      [1, 2, 3].map((page) => products.findPage({ page, size: 2 })),
    );

    expect(pages[0]).toMatchObject({ page: 1, size: 2, total: 5 });
    expect(pages[0].totalPages).toBe(3);
    const ids = pages.flatMap((p) => p.items.map((item) => item.id));
    expect(new Set(ids).size).toBe(5);
  });

  it('traz os mais novos primeiro, ou na ordem pedida', async () => {
    await products.create(
      newProduct({ sku: 'A', name: 'Bala', createdAt: new Date(2030, 0, 1) }),
    );
    await products.create(
      newProduct({ sku: 'B', name: 'Arroz', createdAt: new Date(2030, 0, 2) }),
    );
    await products.create(
      newProduct({ sku: 'C', name: 'Café', createdAt: new Date(2030, 0, 3) }),
    );
    const skus = async (
      sort?: Parameters<typeof products.findPage>[0]['sort'],
    ) =>
      (await products.findPage({ page: 1, size: 10, sort })).items.map(
        (item) => item.sku,
      );

    expect(await skus()).toEqual(['C', 'B', 'A']);
    expect(await skus([{ field: 'name', direction: 'asc' }])).toEqual([
      'B',
      'A',
      'C',
    ]);
    await expect(
      skus([{ field: 'description', direction: 'asc' }]),
    ).rejects.toThrow('description');
  });

  it('busca no nome, e trata %, _ e aspas como texto', async () => {
    await products.create(newProduct({ sku: 'A', name: "Pão d'água" }));
    await products.create(newProduct({ sku: 'B', name: 'Suco 100%' }));
    const search = async (name: string) =>
      (await products.findPage({ page: 1, size: 10, filter: { name } })).total;

    expect(await search('PÃO')).toBe(1);
    expect(await search("d'á")).toBe(1);
    expect(await search('0%')).toBe(1);
    expect(await search('%')).toBe(1);
    expect(await search('_')).toBe(0);
  });
});
