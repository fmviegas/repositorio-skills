import type { CrudRepository } from '__NAMESPACE__/shared';
import type { User } from '../model';

export interface UserFilter {
  /** Parte do nome ou do e-mail, sem diferenciar maiúsculas. */
  readonly search?: string;
}

/**
 * O que a administração de usuários faz com eles. `create` e `update` lançam `ConflictError`
 * (`user.email.already.in.use`) se o e-mail for de outra pessoa; `update` e `delete`, `NotFoundError`
 * (`user.not.found`) se o id não existir.
 */
export interface UserAdminRepository extends CrudRepository<User, UserFilter> {
  /** Recebe o e-mail já normalizado (`User.normalizeEmail`). Devolve `null` se não encontrar. */
  findByEmail(email: string): Promise<User | null>;
}
