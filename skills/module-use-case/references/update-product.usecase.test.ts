import { beforeEach, describe, expect, it } from '@jest/globals';
import { NotFoundError, ValidationException } from '@loja/shared';
import { InMemoryProductRepository } from '../../../test/in-memory-product.repository';
import { Product, UpdateProduct, type UpdateProductInput } from '../index';

const sellerId = '3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b';
const otherId = '11111111-1111-4111-8111-111111111111';

describe('UpdateProduct', () => {
  let product: Product;
  let products: InMemoryProductRepository;
  let updateProduct: UpdateProduct;

  beforeEach(() => {
    product = new Product({ sellerId, sku: 'CAFE-1', name: 'Café', priceInCents: 4590, description: 'Torra média' });
    products = new InMemoryProductRepository(product);
    updateProduct = new UpdateProduct(products);
  });

  it('muda só o que foi informado', async () => {
    const output = await updateProduct.execute({ id: product.id, sellerId, priceInCents: 3990 });

    expect(output).toEqual({
      id: product.id,
      sku: 'CAFE-1',
      name: 'Café',
      priceInCents: 3990,
      description: 'Torra média',
    });
    expect(products.saved[0].priceInCents).toBe(3990);
  });

  it('apaga a descrição com null', async () => {
    const output = await updateProduct.execute({ id: product.id, sellerId, description: null });

    expect(output.description).toBeNull();
  });

  it('ignora um código a mais na entrada', async () => {
    const output = await updateProduct.execute({ id: product.id, sellerId, sku: 'CHA-2' } as UpdateProductInput);

    expect(output.sku).toBe('CAFE-1');
  });

  it.each([
    ['não existe', { id: otherId }],
    ['é de outra pessoa', { sellerId: otherId }],
  ])('dá o mesmo erro quando o produto %s, sem mudar nada', async (_, change) => {
    const input = { id: product.id, sellerId, name: 'Outro' };
    const result = updateProduct.execute({ ...input, ...change });

    await expect(result).rejects.toThrow(new NotFoundError('product.not.found'));
    expect(products.saved).toEqual([product]);
  });

  it.each([
    [{ id: 'abc' }, 'product.id.invalid.uuid'],
    [{ name: null }, 'product.name.required'],
    [{ priceInCents: -1 }, 'product.priceInCents.min.value'],
  ])('rejeita %j, sem mudar nada', async (change, code) => {
    const input = { id: product.id, sellerId, ...change } as UpdateProductInput;
    const error: unknown = await updateProduct.execute(input).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors.map(item => item.fullCode)).toEqual([code]);
    expect(products.saved).toEqual([product]);
  });
});
