import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service.js';

/**
 * Guarda as sessões de login no Postgres. As regras de cada método estão na interface
 * `SessionStore`, e a suíte de testes do próprio pacote as confere (sql-session.store.db-spec.ts).
 */
@Injectable()
export class SqlSessionStore implements SessionStore {
  constructor(
    private readonly db: DatabaseService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.db.query<SessionRow>(
      `SELECT id, user_id, created_at, expires_at, last_active_at, mfa, metadata
       FROM sessions
       WHERE id = $1`,
      [id],
    );
    return row && toRecord(row);
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.db.execute(
      `INSERT INTO sessions
         (id, user_id, created_at, expires_at, last_active_at, mfa, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        record.id,
        record.userId,
        record.createdAt,
        record.expiresAt,
        record.lastActiveAt,
        record.mfa ?? null,
        record.metadata === undefined ? null : JSON.stringify(record.metadata),
      ],
    );
    // Aproveita para limpar as vencidas: assim a tabela não cresce para sempre.
    await this.db.execute('DELETE FROM sessions WHERE expires_at <= $1', [
      record.createdAt,
    ]);
  }

  /** Um update só, com a condição junto: não recria uma sessão que acabou de ser encerrada. */
  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.db.execute(
      `UPDATE sessions
       SET last_active_at = $2
       WHERE id = $1 AND last_active_at < $2`,
      [id, lastActiveAt],
    );
  }

  async deleteSession(id: string): Promise<boolean> {
    const count = await this.db.execute('DELETE FROM sessions WHERE id = $1', [
      id,
    ]);
    return count > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.db.query<SessionRow>(
      `SELECT id, user_id, created_at, expires_at, last_active_at, mfa, metadata
       FROM sessions
       WHERE user_id = $1`,
      [userId],
    );
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db.execute('DELETE FROM sessions WHERE user_id = $1', [userId]);
  }
}

/** Uma linha da tabela `sessions`, com os tipos que o banco devolve. */
interface SessionRow {
  readonly id: string;
  readonly user_id: string;
  readonly created_at: Date;
  readonly expires_at: Date;
  readonly last_active_at: Date;
  readonly mfa: string | null;
  readonly metadata: unknown;
}

/** O pacote pede que um campo opcional vazio fique ausente, e não `null`. */
function toRecord(row: SessionRow): SessionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    lastActiveAt: row.last_active_at,
    ...(row.mfa !== null && { mfa: row.mfa as SessionRecord['mfa'] }),
    ...(row.metadata !== null && {
      metadata: row.metadata as SessionRecord['metadata'],
    }),
  };
}
