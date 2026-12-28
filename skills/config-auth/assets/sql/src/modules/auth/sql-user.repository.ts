import { Injectable } from '@nestjs/common';
import { User, type UserRepository, type UserRole } from '__NAMESPACE__/auth';
import { ConflictError } from '__NAMESPACE__/shared';
import { DatabaseService } from '../../database/database.service.js';
import { isUniqueViolation } from '../../database/errors.js';

@Injectable()
export class SqlUserRepository implements UserRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(user: User): Promise<void> {
    try {
      await this.db.execute(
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
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new ConflictError('user.email.already.in.use');
      }
      throw error;
    }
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
