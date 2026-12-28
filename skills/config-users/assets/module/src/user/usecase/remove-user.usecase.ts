import { ConflictError, type UseCase } from '__NAMESPACE__/shared';
import type { UserAdminRepository, UserSessions } from '../provider';
import { validateUserId } from './user.output';

export interface RemoveUserInput {
  readonly id: string;
  /** O administrador que está logado. Vem da sessão. */
  readonly actorId: string;
}

/** Apaga o usuário de vez e encerra as sessões dele. */
export class RemoveUser implements UseCase<RemoveUserInput, void> {
  constructor(
    private readonly users: Pick<UserAdminRepository, 'delete'>,
    private readonly sessions: UserSessions,
  ) {}

  /**
   * @throws ValidationException (422) se o id for inválido.
   * @throws ConflictError (409) se for a própria conta: assim sempre sobra um administrador.
   * @throws NotFoundError (404) se o usuário não existir.
   */
  async execute({ id, actorId }: RemoveUserInput): Promise<void> {
    validateUserId(id);
    // Um UUID vale também em maiúsculas, e o banco não faz diferença.
    if (id.toLowerCase() === actorId.toLowerCase()) throw new ConflictError('user.remove.own');
    await this.users.delete(id);
    await this.sessions.endAll(id);
  }
}
