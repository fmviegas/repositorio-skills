import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, ValidationException } from '@loja/shared';
import { InMemoryProductRepository } from '../../../test/in-memory-product.repository';
import { CreateProduct, type CreateProductInput } from '../index';

const input: CreateProductInput = {
  sellerId: '3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b',
  sku: 'cafe-1',
  name: 'Café em grãos',
  priceInCents: 4590,
};

describe('CreateProduct', () => {
  let products: InMemoryProductRepository;
  let createProduct: CreateProduct;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    createProduct = new CreateProduct(products);
  });

  it('salva o produto do vendedor e devolve só os campos da saída', async () => {
    const output = await createProduct.execute(input);

    expect(products.saved).toHaveLength(1);
    expect(products.saved[0].sellerId).toBe(input.sellerId);
    expect(output).toEqual({
      id: products.saved[0].id,
      sku: 'CAFE-1',
      name: 'Café em grãos',
      priceInCents: 4590,
      description: null,
    });
  });

  it('ignora campos a mais, como um id escolhido por quem chama', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const output = await createProduct.execute({ ...input, id } as CreateProductInput);

    expect(output.id).not.toBe(id);
  });

  it('acusa todos os campos inválidos, sem salvar', async () => {
    const error: unknown = await createProduct.execute({} as CreateProductInput).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ValidationException);
    expect((error as ValidationException).errors.map(item => item.fullCode)).toEqual([
      'product.sellerId.required',
      'product.sku.required',
      'product.name.required',
      'product.priceInCents.required',
    ]);
    expect(products.saved).toEqual([]);
  });

  it('rejeita um código em uso, mesmo com outras maiúsculas', async () => {
    await createProduct.execute(input);

    await expect(createProduct.execute({ ...input, sku: ' CAFE-1 ' })).rejects.toThrow(
      new ConflictError('product.sku.already.in.use'),
    );
  });

  it('em dois cadastros simultâneos com o mesmo código, só um é salvo', async () => {
    const results = await Promise.allSettled([createProduct.execute(input), createProduct.execute(input)]);

    expect(results.map(result => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(products.saved).toHaveLength(1);
  });
});
