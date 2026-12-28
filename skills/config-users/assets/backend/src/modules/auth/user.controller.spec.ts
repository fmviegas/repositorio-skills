import request from 'supertest';
import { NotFoundError, type Page, type PageRequest } from '__NAMESPACE__/shared';
import type { User, UserAdminRepository, UserFilter } from '__NAMESPACE__/auth';
import {
  InMemoryUsers,
  createAuthApp,
  sessionCookie,
  type AuthApp,
} from '../../../test/auth-app.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

/** Só o suficiente para as rotas: a busca e a paginação são testadas com o banco. */
class InMemoryUserAdmin extends InMemoryUsers implements UserAdminRepository {
  update(user: User): Promise<void> {
    this.saved[this.indexOf(user.id)] = user;
    return Promise.resolve();
  }

  async delete(id: string): Promise<void> {
    await Promise.resolve();
    const index = this.indexOf(id);
    if (index < 0) throw new NotFoundError('user.not.found');
    this.saved.splice(index, 1);
  }

  findPage({
    page,
    size,
  }: PageRequest<User, UserFilter>): Promise<Page<User>> {
    const items = [...this.saved];
    const total = items.length;
    return Promise.resolve({ items, page, size, total, totalPages: 1 });
  }

  private indexOf(id: string): number {
    return this.saved.findIndex((user) => user.id === id);
  }
}

describe('/users', () => {
  const password = 'Senha#123';
  const caio = {
    name: 'Caio Reis',
    email: 'caio@example.com',
    password,
    role: 'user',
  };
  let app: AuthApp['app'];
  let users: InMemoryUserAdmin;
  let admin: string;
  let common: string;

  beforeEach(async () => {
    users = new InMemoryUserAdmin();
    ({ app } = await createAuthApp({
      customize: (builder) =>
        builder.overrideProvider(PrismaUserRepository).useValue(users),
    }));
    admin = await signUp('Ana Souza', 'ana@example.com');
    users.saved[0] = users.saved[0].clone({ role: 'admin' });
    common = await signUp('Bia Lima', 'bia@example.com');
  });
  afterEach(() => app.close());

  const http = () => request(app.getHttpServer());
  const login = (email: string, secret = password) =>
    http().post('/auth/login').send({ email, password: secret });

  async function signUp(name: string, email: string): Promise<string> {
    const user = { name, email, password };
    await http().post('/auth/register').send(user).expect(201);
    return sessionCookie((await login(email).expect(200)).headers);
  }

  const routes = [
    ['get', '/users'],
    ['get', '/users/1'],
    ['post', '/users'],
    ['patch', '/users/1'],
    ['delete', '/users/1'],
  ] as const;

  it.each(routes)('%s %s é só para administradores', async (method, path) => {
    await http()[method](path).expect(401);
    await http()[method](path).set('Cookie', common).expect(403);
  });

  it('deixa de aceitar um administrador assim que ele perde o perfil', async () => {
    await http().get('/users').set('Cookie', admin).expect(200);
    users.saved[0] = users.saved[0].clone({ role: 'user' });

    await http().get('/users').set('Cookie', admin).expect(403);
  });

  it('lista e busca, sem o hash da senha', async () => {
    const { body } = await http()
      .get('/users?page=1&size=5')
      .set('Cookie', admin)
      .expect(200);
    expect(body).toMatchObject({ page: 1, size: 5, total: 2 });
    expect(JSON.stringify(body)).not.toMatch(/hash|scrypt/i);

    const { id, name, email, createdAt } = users.saved[1];
    const one = await http()
      .get(`/users/${id}`)
      .set('Cookie', admin)
      .expect(200);
    expect(one.body).toEqual({
      id,
      name,
      email,
      role: 'user',
      createdAt: createdAt.toISOString(),
    });
  });

  it.each([
    ['?page=abc', 400],
    ['?size=101', 422],
    ['?search=a&search=b', 422],
    ['/abc', 422],
    ['/11111111-1111-4111-8111-111111111111', 404],
  ])('responde a /users%s com %i', async (path, status) => {
    await http().get(`/users${path}`).set('Cookie', admin).expect(status);
  });

  it('cria uma conta que já consegue entrar', async () => {
    const { body } = await http()
      .post('/users')
      .set('Cookie', admin)
      .send(caio)
      .expect(201);

    expect(body).toMatchObject({ name: 'Caio Reis', role: 'user' });
    await login(caio.email).expect(200);
    await http().post('/users').set('Cookie', admin).send(caio).expect(409);
  });

  it.each([
    ['sem corpo', undefined],
    ['com uma lista', []],
    ['com tipos errados', { name: 1, email: {}, password: [], role: 2 }],
  ])('responde 422 ao criar %s', async (_, body) => {
    await http().post('/users').set('Cookie', admin).send(body).expect(422);
    expect(users.saved).toHaveLength(2);
  });

  it('altera, e uma senha nova encerra as sessões da pessoa', async () => {
    const { id, email } = users.saved[1];
    const patch = (body?: object) =>
      http().patch(`/users/${id}`).set('Cookie', admin).send(body);
    const me = () => http().get('/auth/me').set('Cookie', common);

    const { body } = await patch({ id: 'outro', name: 'Bia Reis' }).expect(200);
    expect(body).toMatchObject({ id, name: 'Bia Reis', email });
    await me().expect(200);

    await patch({ password: 'Outra#123' }).expect(200);
    await me().expect(401);
    await login(email, 'Outra#123').expect(200);
    await patch().expect(200);
  });

  it('remove, e a pessoa perde o acesso na hora', async () => {
    const { id } = users.saved[1];
    const remove = () => http().delete(`/users/${id}`).set('Cookie', admin);

    await remove().expect(204);
    await http().get('/auth/me').set('Cookie', common).expect(401);
    await remove().expect(404);
  });

  it('não deixa um administrador se remover nem tirar o próprio perfil', async () => {
    const [{ id }] = users.saved;
    // O actorId do corpo não vale: quem age é quem está na sessão.
    const body = { role: 'user', actorId: users.saved[1].id };

    await http()
      .patch(`/users/${id}`)
      .set('Cookie', admin)
      .send(body)
      .expect(409);
    await http().delete(`/users/${id}`).set('Cookie', admin).expect(409);
    expect(users.saved[0].role).toBe('admin');
  });
});
