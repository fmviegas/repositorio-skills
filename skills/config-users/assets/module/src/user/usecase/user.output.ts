import { RequiredRule, UuidRule, Validator } from '__NAMESPACE__/shared';
import type { User, UserRole } from '../model';

/** Um usuário, como a administração o vê: sem o hash da senha. */
export interface UserOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly createdAt: Date;
}

export function toUserOutput({ id, name, email, role, createdAt }: User): UserOutput {
  return { id, name, email, role, createdAt };
}

/** Um id que não é UUID faria o banco falhar, e a resposta seria 500. */
export function validateUserId(id: string): void {
  Validator.validate([{ fieldCode: 'user.id', value: id, rules: [new RequiredRule(), new UuidRule()] }]);
}
