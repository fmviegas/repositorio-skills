import { isForeignKeyViolation, isUniqueViolation } from './errors.js';

describe('erros do banco', () => {
  const dbError = (code: string, constraint: string) =>
    Object.assign(new Error('erro do banco'), { code, constraint });

  it.each([
    [isUniqueViolation, '23505', '23503'],
    [isForeignKeyViolation, '23503', '23505'],
  ])('%o reconhece só o código e a restrição certos', (check, code, other) => {
    expect(check(dbError(code, 'users_x'), 'users_x')).toBe(true);
    expect(check(dbError(code, 'users_pkey'), 'users_x')).toBe(false);
    expect(check(dbError(other, 'users_x'), 'users_x')).toBe(false);
    expect(check(new Error('outro erro'), 'users_x')).toBe(false);
    expect(check(undefined, 'users_x')).toBe(false);
  });
});
