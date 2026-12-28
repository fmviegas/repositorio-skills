import { Injectable } from '@nestjs/common';
import {
  User,
  type UserAdminRepository,
  type UserFilter,
  type UserRepository,
  type UserRole,
} from '__NAMESPACE__/auth';
import {
  ConflictError,
  NotFoundError,
  type Page,
  type PageRequest,
} from '__NAMESPACE__/shared';
import { or, orderByField } from '@prisma/orm-postgres/orm-client';
import { isUniqueViolation } from '../../prisma/errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class PrismaUserRepository
  implements UserRepository, UserAdminRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async create(user: User): Promise<void> {
    await this.rejectDuplicates(() => this.users.create(toRow(user)));
  }

  async update(user: User): Promise<void> {
    const { id, createdAt: _, ...changes } = toRow(user);
    const count = await this.rejectDuplicates(() =>
      this.users.where({ id }).updateAndCount(changes),
    );
    if (count === 0) throw new NotFoundError('user.not.found');
  }

  async delete(id: string): Promise<void> {
    const count = await this.users.where({ id }).deleteAndCount();
    if (count === 0) throw new NotFoundError('user.not.found');
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.users.where({ id }).first();
    return row && toEntity(row);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.users.where({ email }).first();
    return row && toEntity(row);
  }

  async findPage({
    page,
    size,
    filter,
    sort,
  }: PageRequest<User, UserFilter>): Promise<Page<User>> {
    const search = filter?.search && `%${escapeLike(filter.search)}%`;
    const users = this.users.with((q) =>
      search
        ? q.where((u) => or(u.name.ilike(search), u.email.ilike(search)))
        : q,
    );
    const [{ total }, rows] = await Promise.all([
      users.aggregate((agg) => ({ total: agg.count() })),
      users
        .orderBy([
          ...(sort ?? []).map(({ field, direction }) =>
            orderByField(this.users, field, direction, [
              'name',
              'email',
              'createdAt',
            ]),
          ),
          // Desempata: sem isso, um item pode repetir ou sumir entre as páginas.
          (u) => u.id.asc(),
        ])
        .offset((page - 1) * size)
        .limit(size)
        .all(),
    ]);
    return {
      items: rows.map(toEntity),
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    };
  }

  private get users() {
    return this.prisma.db.orm.public.User;
  }

  private async rejectDuplicates<T>(write: () => PromiseLike<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new ConflictError('user.email.already.in.use');
      }
      throw error;
    }
  }
}

function toRow(user: User) {
  const { id, name, email, passwordHash, role, createdAt, updatedAt } = user;
  return { id, name, email, passwordHash, role, createdAt, updatedAt };
}

/** No banco, o perfil é um texto: a entidade confere se é um dos que existem. */
function toEntity(
  row: Omit<ReturnType<typeof toRow>, 'role'> & { role: string },
): User {
  return new User({ ...row, role: row.role as UserRole });
}

/** No LIKE, `%` e `_` são curingas: aqui valem como texto. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
