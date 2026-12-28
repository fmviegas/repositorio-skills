import { User } from '__NAMESPACE__/auth';
import { ConflictError, NotFoundError } from '__NAMESPACE__/shared';
import { Test, type TestingModule } from '@nestjs/testing';
import { all } from '@prisma/orm-postgres/orm-client';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

describe('PrismaUserRepository, na administração de usuários', () => {
  let moduleRef: TestingModule;
  let users: PrismaUserRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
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

  const newUser = (name: string, email: string) =>
    new User({ name, email, passwordHash: 'hash' });

  it('atualiza, e recusa um id que não existe', async () => {
    const user = newUser('Ana Souza', 'ana@exemplo.com');
    await users.create(user);
    const changed = user.clone({
      name: 'Ana Lima',
      email: 'lima@exemplo.com',
      role: 'admin',
      passwordHash: 'outro',
    });
    await users.update(changed);

    expect(await users.findById(user.id)).toEqual(changed);
    await expect(
      users.update(newUser('Bia', 'bia@exemplo.com')),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('recusa trocar para o e-mail de outra pessoa', async () => {
    const bia = newUser('Bia', 'bia@exemplo.com');
    await users.create(newUser('Ana', 'ana@exemplo.com'));
    await users.create(bia);

    await expect(
      users.update(bia.clone({ email: 'ana@exemplo.com' })),
    ).rejects.toEqual(new ConflictError('user.email.already.in.use'));
  });

  it('apaga, e recusa um id que não existe', async () => {
    const user = newUser('Ana', 'ana@exemplo.com');
    await users.create(user);
    await users.delete(user.id);

    expect(await users.findById(user.id)).toBeNull();
    await expect(users.delete(user.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('pagina sem repetir nem pular, mesmo com nomes iguais', async () => {
    for (let i = 0; i < 5; i += 1) {
      await users.create(newUser('Ana', `u${i}@exemplo.com`));
    }
    const sort = [{ field: 'name', direction: 'asc' }] as const;
    const pages = await Promise.all(
      [1, 2, 3].map((page) => users.findPage({ page, size: 2, sort })),
    );

    expect(pages[0]).toMatchObject({ page: 1, total: 5, totalPages: 3 });
    const ids = pages.flatMap((p) => p.items.map((u) => u.id));
    expect(new Set(ids).size).toBe(5);
  });

  it('busca no nome e no e-mail, e trata % como texto', async () => {
    await users.create(newUser('Caio Reis', 'caio@exemplo.com'));
    await users.create(newUser('Bia Lima', 'reis@exemplo.com'));
    await users.create(newUser('Ana Souza', 'ana@exemplo.com'));
    const search = async (text: string) => {
      const { items } = await users.findPage({
        page: 1,
        size: 10,
        filter: { search: text },
        sort: [{ field: 'name', direction: 'asc' }],
      });
      return items.map((u) => u.name);
    };

    expect(await search('REIS')).toEqual(['Bia Lima', 'Caio Reis']);
    expect(await search('%')).toEqual([]);
  });
});
