import request from 'supertest';
import { Product, type ProductRepository } from '@loja/catalog';
import type { Page } from '@loja/shared';
import {
  createAuthApp,
  sessionCookie,
  type AuthApp,
} from '../../../test/auth-app.js';
import { CatalogModule } from './catalog.module.js';
import { PrismaProductRepository } from './prisma-product.repository.js';

/** Só o suficiente para as rotas: a busca e a paginação são testadas com o banco. */
class InMemoryProducts implements ProductRepository {
  readonly saved = new Map<string, Product>();

  create(product: Product): Promise<void> {
    this.saved.set(product.id, product);
    return Promise.resolve();
  }

  update(product: Product): Promise<void> {
    return this.create(product);
  }

  findById(id: string): Promise<Product | null> {
    return Promise.resolve(this.saved.get(id) ?? null);
  }

  findBySku(sku: string): Promise<Product | null> {
    const all = [...this.saved.values()];
    return Promise.resolve(all.find((p) => p.sku === sku) ?? null);
  }

  findPage({
    page,
    size,
  }: {
    page: number;
    size: number;
  }): Promise<Page<Product>> {
    const items = [...this.saved.values()];
    return Promise.resolve({
      items,
      page,
      size,
      total: items.length,
      totalPages: 1,
    });
  }
}

describe('/products', () => {
  const input = { sku: 'cafe-1', name: 'Café', priceInCents: 4590 };
  let app: AuthApp['app'];
  let products: InMemoryProducts;
  let ana: string;

  beforeEach(async () => {
    products = new InMemoryProducts();
    ({ app } = await createAuthApp({
      imports: [CatalogModule],
      customize: (builder) =>
        builder.overrideProvider(PrismaProductRepository).useValue(products),
    }));
    ana = await signUp('ana@example.com');
  });
  afterEach(() => app.close());

  const http = () => request(app.getHttpServer());

  /** Cadastra, entra e devolve o cookie da sessão. */
  async function signUp(email: string): Promise<string> {
    const user = { name: 'Ana Souza', email, password: 'Senha#123' };
    await http().post('/auth/register').send(user).expect(201);
    const { headers } = await http().post('/auth/login').send(user).expect(200);
    return sessionCookie(headers);
  }

  const create = (body?: object, cookie = ana) =>
    http().post('/products').set('Cookie', cookie).send(body);
  const update = (id: string, body?: object, cookie = ana) =>
    http().patch(`/products/${id}`).set('Cookie', cookie).send(body);
  const idOf = async () =>
    ((await create(input).expect(201)).body as { id: string }).id;

  it('exige login para criar e alterar, e não para listar', async () => {
    await http().post('/products').send(input).expect(401);
    await http().patch('/products/1').send(input).expect(401);
    expect(products.saved.size).toBe(0);

    await http().get('/products').expect(200);
  });

  it('cria com o dono da sessão, mesmo que o corpo diga outro', async () => {
    const sellerId = '11111111-1111-4111-8111-111111111111';
    const { body } = await create({ ...input, sellerId }).expect(201);

    const [saved] = products.saved.values();
    expect(saved.sellerId).not.toBe(sellerId);
    expect(body).toEqual({
      id: saved.id,
      sku: 'CAFE-1',
      name: 'Café',
      priceInCents: 4590,
      description: null,
    });
  });

  it.each([
    ['sem corpo', undefined],
    ['com uma lista', []],
    ['com tipos errados', { sku: 1, name: {}, priceInCents: '10' }],
  ])('responde 422 ao criar %s', async (_, body) => {
    await create(body).expect(422);
    expect(products.saved.size).toBe(0);
  });

  it('responde 409 para um código repetido', async () => {
    await create(input).expect(201);
    const { body } = await create(input).expect(409);

    expect(body).toMatchObject({ message: 'product.sku.already.in.use' });
  });

  it('altera só o que veio no corpo, e usa o id da rota', async () => {
    const id = await idOf();
    const { body } = await update(id, { id: 'outro', priceInCents: 1 }).expect(
      200,
    );

    expect(body).toMatchObject({ id, name: 'Café', priceInCents: 1 });
  });

  it('responde 404 para o produto de outra pessoa e 422 para um id inválido', async () => {
    const id = await idOf();
    const bia = await signUp('bia@example.com');

    await update(id, { priceInCents: 1 }, bia).expect(404);
    await update('abc', { priceInCents: 1 }).expect(422);
    expect(products.saved.get(id)?.priceInCents).toBe(4590);
  });

  it('lista com a página e o tamanho da URL', async () => {
    await create(input).expect(201);
    const { body } = await http().get('/products?page=1&size=5').expect(200);

    expect(body).toMatchObject({
      page: 1,
      size: 5,
      total: 1,
      items: [{ sku: 'CAFE-1' }],
    });
  });

  it.each([
    ['page=abc', 400],
    ['page=0', 422],
    ['size=101', 422],
    ['name=a&name=b', 422],
  ])('recusa ?%s com %i', async (query, status) => {
    await http().get(`/products?${query}`).expect(status);
  });
});
