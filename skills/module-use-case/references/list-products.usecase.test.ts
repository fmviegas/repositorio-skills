import { describe, expect, it } from '@jest/globals';
import { ValidationException } from '@loja/shared';
import { InMemoryProductRepository } from '../../../test/in-memory-product.repository';
import { ListProducts, Product, type ListProductsInput } from '../index';

const products = Array.from(
  { length: 25 },
  (_, index) =>
    new Product({
      sellerId: '3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b',
      sku: `P-${index + 1}`,
      name: index < 3 ? `Café ${index + 1}` : `Chá ${index + 1}`,
      priceInCents: 1000,
    }),
);
const listProducts = new ListProducts(new InMemoryProductRepository(...products));

describe('ListProducts', () => {
  it('sem entrada, traz os 20 primeiros, sem o vendedor', async () => {
    const { items, ...page } = await listProducts.execute({});

    expect(page).toEqual({ page: 1, size: 20, total: 25, totalPages: 2 });
    expect(items).toHaveLength(20);
    expect(items[0]).toEqual({
      id: products[24].id,
      sku: 'P-25',
      name: 'Chá 25',
      priceInCents: 1000,
      description: null,
    });
  });

  it('filtra pelo nome e respeita a página e o tamanho', async () => {
    const result = await listProducts.execute({ name: ' café ', page: 2, size: 2 });

    expect(result.items.map(item => item.sku)).toEqual(['P-1']);
    expect(result).toMatchObject({ page: 2, size: 2, total: 3, totalPages: 2 });
  });

  it('um nome em branco não filtra', async () => {
    expect((await listProducts.execute({ name: '  ' })).total).toBe(25);
  });

  it.each([
    [{ page: 0 }, 'page.min.value'],
    [{ page: 1.5 }, 'page.invalid.integer'],
    [{ size: 0 }, 'size.range.value'],
    [{ size: 101 }, 'size.range.value'],
    [{ name: 'a'.repeat(121) }, 'name.max.length'],
    [{ name: ['a', 'b'] }, 'name.max.length'],
  ])('rejeita %j', async (input, code) => {
    const error: unknown = await listProducts.execute(input as ListProductsInput).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors.map(item => item.fullCode)).toEqual([code]);
  });
});
