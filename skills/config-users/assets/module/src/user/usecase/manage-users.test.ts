import { beforeEach, describe, expect, it } from '@jest/globals';
import { ConflictError, NotFoundError, ValidationException } from '__NAMESPACE__/shared';
import { InMemoryUserAdminRepository } from '../../../test/in-memory-user-admin.repository';
import { CreateUser, GetUser, ListUsers, RemoveUser, UpdateUser, User, type PasswordHasher } from '../index';

const hasher: PasswordHasher = {
  hash: async password => `hash:${password}`,
  verify: async (password, hash) => hash === `hash:${password}`,
};
const UNKNOWN_ID = '11111111-1111-4111-8111-111111111111';

describe('Administração de usuários', () => {
  let users: InMemoryUserAdminRepository;
  let ended: string[];
  let ana: User;
  let bia: User;
  const sessions = { endAll: async (id: string) => void ended.push(id) };

  beforeEach(async () => {
    users = new InMemoryUserAdminRepository();
    ended = [];
    ana = new User({ name: 'Ana Silva', email: 'ana@example.com', passwordHash: 'hash:a', role: 'admin' });
    bia = new User({ name: 'Bia Lima', email: 'bia@example.com', passwordHash: 'hash:b' });
    await users.create(bia);
    await users.create(ana);
  });

  const codes = async (promise: Promise<unknown>): Promise<string[]> => {
    const error = await promise.then(() => undefined, (reason: unknown) => reason);
    expect(error).toBeInstanceOf(ValidationException);
    return (error as ValidationException).errors.map(item => item.fullCode);
  };

  describe('CreateUser', () => {
    const input = { name: 'Caio Reis', email: ' CAIO@example.com', password: 'Senha#123', role: 'admin' } as const;
    const create = (overrides: object = {}) => new CreateUser(users, hasher).execute({ ...input, ...overrides });

    it('cria com o hash e o perfil, e devolve sem o hash', async () => {
      const output = await create();
      const saved = users.saved.get(output.id);

      expect(saved?.passwordHash).toBe('hash:Senha#123');
      expect(output).toEqual({
        id: saved?.id,
        name: 'Caio Reis',
        email: 'caio@example.com',
        role: 'admin',
        createdAt: saved?.createdAt,
      });
    });

    it('acusa todos os campos de uma vez, sem gravar', async () => {
      expect(await codes(new CreateUser(users, hasher).execute({} as never))).toEqual([
        'user.name.required',
        'user.email.required',
        'user.password.required',
        'user.role.required',
      ]);
      expect(await codes(create({ password: '1', role: 'root' }))).toEqual([
        'user.password.min.length',
        'user.role.not.allowed',
      ]);
      expect(users.saved.size).toBe(2);
    });

    it('recusa um e-mail em uso', async () => {
      await expect(create({ email: 'BIA@example.com' })).rejects.toThrow(new ConflictError('user.email.already.in.use'));
    });
  });

  describe('UpdateUser', () => {
    const update = (changes: object, id = bia.id) =>
      new UpdateUser(users, hasher, sessions).execute({ id, actorId: ana.id, ...changes });

    it('muda só o que veio, e mantém a senha e as sessões', async () => {
      const output = await update({ name: 'Bia Souza', passwordHash: 'x', createdAt: new Date(0) });

      expect(output).toMatchObject({ id: bia.id, name: 'Bia Souza', email: bia.email, role: 'user' });
      expect(users.saved.get(bia.id)).toMatchObject({ passwordHash: 'hash:b', createdAt: bia.createdAt });
      expect(ended).toEqual([]);
    });

    it('com uma senha nova, encerra as sessões da pessoa', async () => {
      await update({ password: 'Outra#123' });

      expect(users.saved.get(bia.id)?.passwordHash).toBe('hash:Outra#123');
      expect(ended).toEqual([bia.id]);
    });

    it('recusa campos inválidos, inclusive uma senha vazia, sem gravar', async () => {
      expect(await codes(update({ name: null, email: 'bia', password: '', role: null }))).toEqual([
        'user.name.required',
        'user.email.invalid.email',
        'user.password.required',
        'user.role.required',
      ]);
      expect(users.saved.get(bia.id)).toBe(bia);
      expect(ended).toEqual([]);
    });

    it('recusa o e-mail de outra pessoa, e aceita o próprio', async () => {
      await expect(update({ email: ana.email })).rejects.toThrow(new ConflictError('user.email.already.in.use'));
      await expect(update({ email: ' BIA@example.com' })).resolves.toMatchObject({ email: bia.email });
    });

    it('muda o perfil dos outros, mas não o próprio', async () => {
      await expect(update({ role: 'admin' })).resolves.toMatchObject({ role: 'admin' });
      await expect(update({ role: 'user' }, ana.id)).rejects.toThrow(new ConflictError('user.role.own'));
      await expect(update({ name: 'Ana Souza', role: 'admin' }, ana.id)).resolves.toMatchObject({ name: 'Ana Souza' });
    });

    it('recusa um id inválido ou que não existe', async () => {
      expect(await codes(update({}, 'abc'))).toEqual(['user.id.invalid.uuid']);
      await expect(update({}, UNKNOWN_ID)).rejects.toThrow(new NotFoundError('user.not.found'));
    });
  });

  describe('RemoveUser', () => {
    const remove = (id: string) => new RemoveUser(users, sessions).execute({ id, actorId: ana.id });

    it('apaga e encerra as sessões', async () => {
      await remove(bia.id);

      expect([...users.saved.keys()]).toEqual([ana.id]);
      expect(ended).toEqual([bia.id]);
    });

    it('não apaga a própria conta, nem com o id em maiúsculas', async () => {
      for (const id of [ana.id, ana.id.toUpperCase()]) {
        await expect(remove(id)).rejects.toThrow(new ConflictError('user.remove.own'));
      }
      expect(users.saved.size).toBe(2);
    });

    it('recusa um id inválido ou que não existe', async () => {
      expect(await codes(remove('abc'))).toEqual(['user.id.invalid.uuid']);
      await expect(remove(UNKNOWN_ID)).rejects.toThrow(new NotFoundError('user.not.found'));
      expect(ended).toEqual([]);
    });
  });

  it('GetUser devolve sem o hash, ou acusa', async () => {
    const get = (id: string) => new GetUser(users).execute({ id });

    expect(await get(bia.id)).toEqual({
      id: bia.id,
      name: 'Bia Lima',
      email: 'bia@example.com',
      role: 'user',
      createdAt: bia.createdAt,
    });
    expect(await codes(get('abc'))).toEqual(['user.id.invalid.uuid']);
    await expect(get(UNKNOWN_ID)).rejects.toThrow(new NotFoundError('user.not.found'));
  });

  it('ListUsers pagina, busca e não mostra o hash', async () => {
    const list = new ListUsers(users);

    expect((await list.execute({})).items.map(user => user.name)).toEqual(['Ana Silva', 'Bia Lima']);
    expect(await list.execute({ search: ' BIA@ ', size: 1 })).toMatchObject({ total: 1, size: 1, page: 1 });
    expect(JSON.stringify(await list.execute({}))).not.toContain('hash');
    expect(await codes(list.execute({ page: 0, size: 101, search: 'a'.repeat(101) }))).toEqual([
      'page.min.value',
      'size.range.value',
      'search.max.length',
    ]);
  });
});
