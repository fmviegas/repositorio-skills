import { NotFoundError, type UseCase } from '__NAMESPACE__/shared';
import type { UserAdminRepository } from '../provider';
import { toUserOutput, validateUserId, type UserOutput } from './user.output';

export interface GetUserInput {
  readonly id: string;
}

export class GetUser implements UseCase<GetUserInput, UserOutput> {
  constructor(private readonly users: Pick<UserAdminRepository, 'findById'>) {}

  /**
   * @throws ValidationException (422) se o id for inválido.
   * @throws NotFoundError (404) se o usuário não existir.
   */
  async execute({ id }: GetUserInput): Promise<UserOutput> {
    validateUserId(id);
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('user.not.found');
    return toUserOutput(user);
  }
}
