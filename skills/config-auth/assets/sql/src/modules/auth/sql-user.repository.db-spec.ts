import { User } from '__NAMESPACE__/auth';
import { ConflictError } from '__NAMESPACE__/shared';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule } from '../../database/database.module.js';
import { DatabaseService } from '../../database/database.service.js';
import { SqlUserRepository } from './sql-user.repository.js';

describe('SqlUserRepository', () => {
  let moduleRef: TestingModule;
  let users: SqlUserRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [SqlUserRepository],
    }).compile();
    users = moduleRef.get(SqlUserRepository);
  });
  beforeEach(async () => {
    await moduleRef.get(DatabaseService).execute('DELETE FROM users');
  });
  afterAll(() => moduleRef.get(DatabaseService).onApplicationShutdown());

  const newUser = () =>
    new User({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      passwordHash: 'hash',
      role: 'admin',
    });

  it('devolve o usuário como foi gravado, com todos os campos', async () => {
    const user = newUser();
    await users.create(user);

    expect(await users.findByEmail(user.email)).toEqual(user);
    expect(await users.findById(user.id)).toEqual(user);
  });

  it('devolve null quando não encontra', async () => {
    expect(await users.findByEmail('ninguem@exemplo.com')).toBeNull();
    expect(await users.findById(newUser().id)).toBeNull();
  });

  it('recusa e-mail repetido, mesmo com gravações ao mesmo tempo', async () => {
    const results = await Promise.allSettled([
      users.create(newUser()),
      users.create(newUser()),
    ]);

    const errors = results
      .filter((r) => r.status === 'rejected')
      .map((r) => r.reason as unknown);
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
});
