import { Injectable } from '@nestjs/common';
import { User, type UserRepository } from '@meu-projeto/auth';
import {
  ConflictError,
  NotFoundError,
  type CrudRepository,
  type Page,
  type PageRequest,
} from '@meu-projeto/shared';
import { orderByField } from '@prisma/orm-postgres/orm-client';
import { isUniqueViolation } from '../../prisma/errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';

interface UserFilter {
  readonly name?: string;
}

@Injectable()
export class PrismaUserRepository
  implements UserRepository, CrudRepository<User, UserFilter>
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
    const name = filter?.name;
    const users = this.users.with((q) =>
      name ? q.where((u) => u.name.ilike(`%${escapeLike(name)}%`)) : q,
    );
    const [{ total }, rows] = await Promise.all([
      users.aggregate((agg) => ({ total: agg.count() })),
      users
        .orderBy([
          ...(sort ?? [{ field: 'createdAt', direction: 'desc' } as const]).map(
            ({ field, direction }) =>
              orderByField(this.users, field, direction, [
                'name',
                'email',
                'createdAt',
                'updatedAt',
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
      if (isUniqueViolation(error, 'users_email_key'))
        throw new ConflictError('user.email.already.in.use');
      throw error;
    }
  }
}

function toRow(user: User) {
  const { id, name, email, passwordHash, createdAt, updatedAt } = user;
  return { id, name, email, passwordHash, createdAt, updatedAt };
}

function toEntity(row: ReturnType<typeof toRow>): User {
  return new User(row);
}

/** No LIKE, `%` e `_` são curingas: aqui valem como texto. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
