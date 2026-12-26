import { describe, expect, it } from '@jest/globals';
import { ValidationException } from '@loja/shared';
import { Product, type ProductProps } from './index';

const valid: ProductProps = {
  sellerId: '3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b',
  sku: 'CAFE-1',
  name: 'Café em grãos',
  priceInCents: 4590,
  description: 'Torra média',
};

/** Os códigos de todas as falhas, ou uma lista vazia se os dados forem válidos. */
function codes(props: unknown): string[] {
  try {
    new Product(props as ProductProps);
  } catch (error) {
    if (error instanceof ValidationException) return error.errors.map(item => item.fullCode);
    throw error;
  }
  return [];
}

describe('Product', () => {
  it('expõe todos os campos', () => {
    expect(new Product(valid)).toMatchObject(valid);
  });

  it('normaliza o código, o nome e a descrição', () => {
    const product = new Product({ ...valid, sku: ' cafe-1 ', name: ' Café ', description: '  ' });

    expect(product).toMatchObject({ sku: 'CAFE-1', name: 'Café', description: null });
  });

  it('normaliza e valida também no clone, sem mudar o original', () => {
    const product = new Product(valid);

    expect(product.clone({ sku: 'cha-2' }).sku).toBe('CHA-2');
    expect(() => product.clone({ priceInCents: -1 })).toThrow(ValidationException);
    expect(product).toMatchObject(valid);
  });

  // Os limites: o último valor aceito.
  it.each([
    { sku: 'A'.repeat(20) },
    { name: 'Ab' },
    { name: 'a'.repeat(120) },
    { priceInCents: 0 },
    { description: 'a'.repeat(1000) },
    { description: undefined },
    { description: null },
  ])('aceita %j', change => {
    expect(codes({ ...valid, ...change })).toEqual([]);
  });

  // E o primeiro recusado, com o código exato.
  it.each([
    [{ sellerId: 'ana' }, ['product.sellerId.invalid.uuid']],
    [{ sku: 'A'.repeat(21) }, ['product.sku.max.length']],
    [{ sku: 'CAFE 1' }, ['product.sku.invalid.sku']],
    [{ name: 'A' }, ['product.name.min.length']],
    [{ name: 'a'.repeat(121) }, ['product.name.max.length']],
    [{ priceInCents: -1 }, ['product.priceInCents.min.value']],
    [{ priceInCents: 10.5 }, ['product.priceInCents.invalid.integer']],
    [{ description: 'a'.repeat(1001) }, ['product.description.max.length']],
  ])('rejeita %j', (change, expected) => {
    expect(codes({ ...valid, ...change })).toEqual(expected);
  });

  it('acusa todos os obrigatórios de uma vez', () => {
    expect(codes({})).toEqual([
      'product.sellerId.required',
      'product.sku.required',
      'product.name.required',
      'product.priceInCents.required',
    ]);
  });

  it.each(['sellerId', 'sku', 'name', 'priceInCents', 'description'])(
    'acusa um objeto no campo %s, sem quebrar',
    field => {
      expect(codes({ ...valid, [field]: {} })).not.toEqual([]);
    },
  );
});
