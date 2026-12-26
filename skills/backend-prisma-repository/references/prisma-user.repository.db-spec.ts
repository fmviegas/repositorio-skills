import { User } from '@meu-projeto/auth';
import { ConflictError, NotFoundError } from '@meu-projeto/shared';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { all } from '@prisma/orm-postgres/orm-client';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

describe('PrismaUserRepository', () => {
  let moduleRef: TestingModule;
  let users: PrismaUserRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
      providers: [PrismaUserRepository],
    }).compile();
    users = moduleRef.get(PrismaUserRepository);
  });
  beforeEach(async () => {
    await moduleRef
      .get(PrismaService)
      .db.orm.public.User.where(all())
      .deleteAll();
  });
  afterAll(() => moduleRef.get(PrismaService).onApplicationShutdown());

  const newUser = (
    props: Partial<{ name: string; email: string; createdAt: Date }> = {},
  ) =>
    new User({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      passwordHash: 'hash',
      ...props,
    });

  it('devolve o usuário como foi gravado, com todos os campos', async () => {
    const user = newUser();
    await users.create(user);

    expect(await users.findById(user.id)).toEqual(user);
    expect(await users.findByEmail(user.email)).toEqual(user);
  });

  it('devolve null quando não encontra', async () => {
    expect(await users.findById(newUser().id)).toBeNull();
    expect(await users.findByEmail('ninguem@exemplo.com')).toBeNull();
  });

  it('recusa e-mail repetido, mesmo com cadastros ao mesmo tempo', async () => {
    const results = await Promise.allSettled([
      users.create(newUser()),
      users.create(newUser()),
    ]);

    const errors = results
      .filter((r) => r.status === 'rejected')
      .map((r) => r.reason);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(ConflictError);
    expect(errors[0]).toHaveProperty('message', 'user.email.already.in.use');
  });

  it('não confunde id repetido com e-mail repetido', async () => {
    const user = newUser();
    await users.create(user);

    const error = await users
      .create(user.clone({ email: 'outra@exemplo.com' }))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ConflictError);
  });

  it('atualiza, e recusa um id que não existe', async () => {
    const user = newUser();
    await users.create(user);
    const changed = user.clone({ name: 'Ana Lima' });
    await users.update(changed);

    expect(await users.findById(user.id)).toEqual(changed);
    await expect(
      users.update(newUser({ email: 'x@exemplo.com' })),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('apaga, e recusa um id que não existe', async () => {
    const user = newUser();
    await users.create(user);
    await users.delete(user.id);

    expect(await users.findById(user.id)).toBeNull();
    await expect(users.delete(user.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('pagina com total, filtro e ordem estável', async () => {
    const createdAt = new Date();
    for (const [i, name] of [
      'Ana Um',
      'Bia Dois',
      'Ana Três',
      'Ana Quatro',
      'Caio Cinco',
    ].entries()) {
      await users.create(
        newUser({ name, email: `u${i}@exemplo.com`, createdAt }),
      );
    }

    const first = await users.findPage({ page: 1, size: 2 });
    const pages = [
      first,
      await users.findPage({ page: 2, size: 2 }),
      await users.findPage({ page: 3, size: 2 }),
    ];
    expect(first).toMatchObject({ page: 1, size: 2, total: 5, totalPages: 3 });
    expect(new Set(pages.flatMap((p) => p.items.map((u) => u.id))).size).toBe(
      5,
    );

    const anas = await users.findPage({
      page: 1,
      size: 10,
      filter: { name: 'ana' },
      sort: [{ field: 'name', direction: 'asc' }],
    });
    expect(anas.items.map((u) => u.name)).toEqual([
      'Ana Quatro',
      'Ana Três',
      'Ana Um',
    ]);
    expect(
      (await users.findPage({ page: 1, size: 10, filter: { name: '%' } }))
        .total,
    ).toBe(0);
  });
});
