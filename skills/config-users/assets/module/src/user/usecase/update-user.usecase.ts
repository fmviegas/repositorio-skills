import {
  ConflictError,
  InRule,
  NotFoundError,
  RequiredRule,
  StrongPasswordRule,
  Validator,
  type UseCase,
} from '__NAMESPACE__/shared';
import { User, USER_ROLES, type UserRole } from '../model';
import type { PasswordHasher, UserAdminRepository, UserSessions } from '../provider';
import { toUserOutput, validateUserId, type UserOutput } from './user.output';

/** Só muda o que for informado. */
export interface UpdateUserInput {
  readonly id: string;
  /** O administrador que está logado. Vem da sessão, nunca do corpo da requisição. */
  readonly actorId: string;
  readonly name?: string;
  readonly email?: string;
  /** Uma senha nova. Encerra as sessões abertas da pessoa. */
  readonly password?: string;
  readonly role?: UserRole;
}

export class UpdateUser implements UseCase<UpdateUserInput, UserOutput> {
  constructor(
    private readonly users: Pick<UserAdminRepository, 'findById' | 'findByEmail' | 'update'>,
    private readonly hasher: PasswordHasher,
    private readonly sessions: UserSessions,
  ) {}

  /**
   * @throws ValidationException (422) se o id ou um campo for inválido.
   * @throws NotFoundError (404) se o usuário não existir.
   * @throws ConflictError (409) se o e-mail for de outra pessoa, ou se um administrador tentar
   * mudar o próprio perfil: assim sempre sobra um.
   */
  async execute({ id, actorId, password, ...changes }: UpdateUserInput): Promise<UserOutput> {
    validateUserId(id);
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('user.not.found');

    // O valor padrão só vale para undefined: um null passa, e a validação acusa.
    const { name = user.name, email = user.email, role = user.role } = changes;
    Validator.validate([
      ...User.profileFields({ name, email }),
      ...(password === undefined
        ? []
        : [{ fieldCode: 'user.password', value: password, rules: [new RequiredRule(), new StrongPasswordRule()] }]),
      { fieldCode: 'user.role', value: role, rules: [new RequiredRule(), new InRule(USER_ROLES)] },
    ]);
    if (id === actorId && role !== user.role) throw new ConflictError('user.role.own');

    const other = await this.users.findByEmail(User.normalizeEmail(email));
    if (other && other.id !== id) throw new ConflictError('user.email.already.in.use');

    const passwordHash = password === undefined ? user.passwordHash : await this.hasher.hash(password);
    const updated = user.clone({ name, email, role, passwordHash });
    await this.users.update(updated);
    // Quem entrou com a senha antiga tem de entrar de novo.
    if (password !== undefined) await this.sessions.endAll(id);
    return toUserOutput(updated);
  }
}
