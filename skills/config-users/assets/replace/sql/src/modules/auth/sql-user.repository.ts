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
  type Sort,
} from '__NAMESPACE__/shared';
import { DatabaseService } from '../../database/database.service.js';
import { isUniqueViolation } from '../../database/errors.js';
import { contains } from '../../database/like.js';

/** Os campos que podem ordenar a lista, e a coluna de cada um. Nada de fora entra no SQL. */
const SORT_COLUMNS = new Map<string, string>([
  ['name', 'name'],
  ['email', 'email'],
  ['createdAt', 'created_at'],
]);

@Injectable()
export class SqlUserRepository implements UserRepository, UserAdminRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(user: User): Promise<void> {
    await this.write(
      `INSERT INTO users
         (id, name, email, password_hash, role, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.role,
        user.createdAt,
        user.updatedAt,
      ],
    );
  }

  async update(user: User): Promise<void> {
    const count = await this.write(
      `UPDATE users
       SET name = $2,
           email = $3,
           password_hash = $4,
           role = $5,
           updated_at = $6
       WHERE id = $1`,
      [
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.role,
        user.updatedAt,
      ],
    );
    if (count === 0) throw new NotFoundError('user.not.found');
  }

  async delete(id: string): Promise<void> {
    const count = await this.db.execute('DELETE FROM users WHERE id = $1', [
      id,
    ]);
    if (count === 0) throw new NotFoundError('user.not.found');
  }

  async findById(id: string): Promise<User | null> {
    const [row] = await this.db.query<UserRow>(
      `SELECT id, name, email, password_hash, role, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [id],
    );
    return row ? toEntity(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const [row] = await this.db.query<UserRow>(
      `SELECT id, name, email, password_hash, role, created_at, updated_at
       FROM users
       WHERE email = $1`,
      [email],
    );
    return row ? toEntity(row) : null;
  }

  async findPage({
    page,
    size,
    filter,
    sort = [],
  }: PageRequest<User, UserFilter>): Promise<Page<User>> {
    // Sem busca, vira '%%', que aceita todos.
    const search = contains(filter?.search ?? '');
    const [[{ total }], rows] = await Promise.all([
      this.db.query<{ total: number }>(
        `SELECT CAST(COUNT(*) AS integer) AS total
         FROM users
         WHERE LOWER(name) LIKE LOWER($1) ESCAPE '!'
            OR LOWER(email) LIKE LOWER($1) ESCAPE '!'`,
        [search],
      ),
      this.db.query<UserRow>(
        `SELECT id, name, email, password_hash, role, created_at, updated_at
         FROM users
         WHERE LOWER(name) LIKE LOWER($1) ESCAPE '!'
            OR LOWER(email) LIKE LOWER($1) ESCAPE '!'
         ORDER BY ${orderBy(sort)}
         OFFSET $2 ROWS FETCH NEXT $3 ROWS ONLY`,
        [search, (page - 1) * size, size],
      ),
    ]);
    return {
      items: rows.map(toEntity),
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    };
  }

  private async write(text: string, params: unknown[]): Promise<number> {
    try {
      return await this.db.execute(text, params);
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new ConflictError('user.email.already.in.use');
      }
      throw error;
    }
  }
}

function orderBy(sort: readonly Sort<User>[]): string {
  const columns = sort.map(({ field, direction }) => {
    const column = SORT_COLUMNS.get(field);
    if (!column) throw new Error(`users não ordena por ${field}`);
    return `${column} ${direction === 'desc' ? 'DESC' : 'ASC'}`;
  });
  // O id desempata: sem ele, um item pode repetir ou sumir entre as páginas.
  return [...columns, 'id'].join(', ');
}

/** Uma linha da tabela `users`, com os tipos que o banco devolve. */
interface UserRow {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly password_hash: string;
  readonly role: string;
  readonly created_at: Date;
  readonly updated_at: Date;
}

function toEntity(row: UserRow): User {
  return new User({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    // No banco, o perfil é um texto: a entidade confere se é um dos que existem.
    role: row.role as UserRole,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}
