import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureHttp } from '../src/common/configure-http.js';
import { DatabaseService } from '../src/database/database.service.js';
import { sessionCookie } from './auth-app.js';

describe('Cadastro e login com o banco de verdade', () => {
  const input = {
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    password: 'Senha#123',
  };
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureHttp(app);
    await app.init();
  });
  afterAll(() => app.close());

  const db = () => app.get(DatabaseService);
  const sessions = () =>
    db().query<{ user_id: string }>('SELECT * FROM sessions');
  beforeEach(async () => {
    await db().execute('DELETE FROM sessions');
    await db().execute('DELETE FROM users');
  });

  const register = () =>
    request(app.getHttpServer()).post('/auth/register').send(input);

  it('grava o usuário com o hash da senha', async () => {
    const { body } = await register().expect(201);

    const [row] = await db().query<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
    }>('SELECT id, name, email, password_hash FROM users');
    expect(body).toEqual({ id: row.id, name: row.name, email: row.email });
    expect(row.password_hash).not.toContain(input.password);
    const hasher = app.get(PasswordHasher, { strict: false });
    expect(await hasher.verify(input.password, row.password_hash)).toBe(true);
  });

  it('aceita só um de dois cadastros simultâneos com o mesmo e-mail', async () => {
    const responses = await Promise.all([register(), register()]);

    expect(responses.map((r) => r.status)).toEqual(
      expect.arrayContaining([201, 409]),
    );
  });

  it('entra, reconhece o usuário pelo cookie e sai', async () => {
    const { body: user } = await register().expect(201);
    const server = app.getHttpServer();

    const { headers } = await request(server)
      .post('/auth/login')
      .send({ email: input.email, password: input.password })
      .expect(200);
    const cookie = sessionCookie(headers);
    const [session] = await sessions();
    expect(session.user_id).toBe((user as { id: string }).id);
    // Quem ler o banco não consegue usar a sessão: o código do cookie não está lá.
    expect(JSON.stringify(session)).not.toContain(cookie.split('=')[1]);

    const me = () => request(server).get('/auth/me').set('Cookie', cookie);
    const { body } = await me().expect(200);
    expect(body).toEqual({ ...user, role: 'user' });

    await request(server)
      .post('/auth/logout')
      .set('Cookie', cookie)
      .expect(204);
    expect(await sessions()).toHaveLength(0);
    await me().expect(401);
  });
});
