import {
  IntegerRule,
  MaxLengthRule,
  MinRule,
  RangeRule,
  RequiredRule,
  Validator,
  type Page,
  type UseCase,
} from '__NAMESPACE__/shared';
import type { UserAdminRepository } from '../provider';
import { toUserOutput, type UserOutput } from './user.output';

export interface ListUsersInput {
  /** Começa em 1. Padrão: 1. */
  readonly page?: number;
  /** De 1 a 100. Padrão: 20. */
  readonly size?: number;
  /** Parte do nome ou do e-mail. */
  readonly search?: string;
}

/** Os usuários, em ordem alfabética. */
export class ListUsers implements UseCase<ListUsersInput, Page<UserOutput>> {
  constructor(private readonly users: Pick<UserAdminRepository, 'findPage'>) {}

  /** @throws ValidationException (422) se a página, o tamanho ou a busca forem inválidos. */
  async execute({ page = 1, size = 20, search }: ListUsersInput): Promise<Page<UserOutput>> {
    Validator.validate([
      { fieldCode: 'page', value: page, rules: [new RequiredRule(), new IntegerRule(), new MinRule(1)] },
      { fieldCode: 'size', value: size, rules: [new RequiredRule(), new IntegerRule(), new RangeRule(1, 100)] },
      { fieldCode: 'search', value: search, rules: [new MaxLengthRule(100)] },
    ]);

    const result = await this.users.findPage({
      page,
      size,
      filter: { search: search?.trim() || undefined },
      sort: [{ field: 'name', direction: 'asc' }],
    });
    return { ...result, items: result.items.map(toUserOutput) };
  }
}
