import { describe, expect, it } from '@jest/globals';
import { ValidationException } from '__NAMESPACE__/shared';
import { User, type UserProps } from './index';

const valid: UserProps = { name: 'Ana Silva', email: 'ana@example.com', passwordHash: 'hash' };

function codes(props: unknown): string[] {
  try {
    new User(props as UserProps);
  } catch (error) {
    if (error instanceof ValidationException) return error.errors.map(item => item.fullCode);
    throw error;
  }
  return [];
}

describe('User', () => {
  it('normaliza o nome e o e-mail', () => {
    const user = new User({ ...valid, name: '  Ana   Silva ', email: ' Ana@Example.COM ' });

    expect([user.name, user.email, user.passwordHash]).toEqual(['Ana Silva', 'ana@example.com', 'hash']);
  });

  it('normaliza e valida também no clone', () => {
    const user = new User(valid);

    expect(user.clone({ email: 'BIA@example.com' }).email).toBe('bia@example.com');
    expect(() => user.clone({ name: '' })).toThrow(ValidationException);
  });

  it('é um usuário comum, a não ser que digam outro perfil', () => {
    expect(new User(valid).role).toBe('user');
    expect(new User({ ...valid, role: 'admin' }).role).toBe('admin');
  });

  it.each([
    [{ ...valid, role: 'root' }, ['user.role.not.allowed']],
    [{ ...valid, name: 'A' }, ['user.name.min.length']],
    [{ ...valid, name: `A${'a'.repeat(100)}` }, ['user.name.max.length']],
    [{ ...valid, name: 'Ana 2' }, ['user.name.invalid.name']],
    [{ ...valid, email: 'ana' }, ['user.email.invalid.email']],
    [{ ...valid, passwordHash: '' }, ['user.passwordHash.required']],
    [{}, ['user.name.required', 'user.email.required', 'user.passwordHash.required']],
  ])('rejeita %j', (props, expected) => {
    expect(codes(props)).toEqual(expected);
  });

  it('acusa valores que não são texto, sem quebrar', () => {
    expect(codes({ ...valid, email: 42 })).toEqual(['user.email.invalid.email']);
  });
});
