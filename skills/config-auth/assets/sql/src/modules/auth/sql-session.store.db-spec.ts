import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseModule } from '../../database/database.module.js';
import { DatabaseService } from '../../database/database.service.js';
import { SqlSessionStore } from './sql-session.store.js';

describe('SqlSessionStore', () => {
  let moduleRef: TestingModule;
  let store: SqlSessionStore;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [SqlSessionStore, AuthenticationStorage],
    }).compile();
    store = moduleRef.get(SqlSessionStore);
  });
  afterAll(() => moduleRef.get(DatabaseService).onApplicationShutdown());

  // A suíte oficial do pacote, com os casos de chamadas ao mesmo tempo.
  const cases = authenticationStoreContract(() => ({ sessions: store }), {
    contracts: ['sessions'],
    concurrent: true,
  });
  it.each(cases)('$name', (testCase) => testCase.run());

  it('apaga as sessões vencidas ao criar outra, e só elas', async () => {
    const at = (minutes: number) => new Date(Date.UTC(2030, 0, 1, 0, minutes));
    const session = (id: string, created: number, expires: number) => ({
      id,
      userId: 'limpeza',
      createdAt: at(created),
      expiresAt: at(expires),
      lastActiveAt: at(created),
    });
    await store.createSession(session('vencida', 0, 10));
    await store.createSession(session('valida', 0, 30));
    await store.createSession(session('nova', 20, 60));

    const left = await store.listUserSessions('limpeza');
    expect(left.map((s) => s.id).sort()).toEqual(['nova', 'valida']);
  });
});
