import {
  ConflictError,
  InRule,
  RequiredRule,
  StrongPasswordRule,
  Validator,
  type UseCase,
} from '__NAMESPACE__/shared';
import { User, USER_ROLES, type UserRole } from '../model';
import type { PasswordHasher, UserAdminRepository } from '../provider';
import { toUserOutput, type UserOutput } from './user.output';

export interface CreateUserInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly role: UserRole;
}

/** Um administrador cria a conta de outra pessoa. Quem se cadastra sozinho usa o `RegisterUser`. */
export class CreateUser implements UseCase<CreateUserInput, UserOutput> {
  constructor(
    private readonly users: Pick<UserAdminRepository, 'create' | 'findByEmail'>,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * @throws ValidationException (422) com todas as falhas.
   * @throws ConflictError (409) se o e-mail já estiver em uso.
   */
  async execute({ name, email, password, role }: CreateUserInput): Promise<UserOutput> {
    Validator.validate([
      ...User.profileFields({ name, email }),
      { fieldCode: 'user.password', value: password, rules: [new RequiredRule(), new StrongPasswordRule()] },
      { fieldCode: 'user.role', value: role, rules: [new RequiredRule(), new InRule(USER_ROLES)] },
    ]);
    if (await this.users.findByEmail(User.normalizeEmail(email))) {
      throw new ConflictError('user.email.already.in.use');
    }

    const user = new User({ name, email, role, passwordHash: await this.hasher.hash(password) });
    await this.users.create(user);
    return toUserOutput(user);
  }
}
