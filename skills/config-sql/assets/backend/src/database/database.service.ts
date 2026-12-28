import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import pg from 'pg';

/** Quem executa SQL: o banco ou, dentro de `transaction`, a transação. */
export interface Sql {
  /** As linhas do resultado. Todo valor vai em `params` (`$1`, `$2`...), nunca no texto. */
  query<Row extends object>(
    text: string,
    params?: readonly unknown[],
  ): Promise<Row[]>;
  /** Para INSERT, UPDATE e DELETE: quantas linhas mudaram. */
  execute(text: string, params?: readonly unknown[]): Promise<number>;
}

/** Acesso ao banco, com SQL escrito à mão. */
@Injectable()
export class DatabaseService implements Sql, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private pool?: pg.Pool;

  constructor(private readonly config: ConfigService) {}

  query<Row extends object>(
    text: string,
    params?: readonly unknown[],
  ): Promise<Row[]> {
    return sqlOf(this.getPool()).query<Row>(text, params);
  }

  execute(text: string, params?: readonly unknown[]): Promise<number> {
    return sqlOf(this.getPool()).execute(text, params);
  }

  /** Tudo ou nada: se `work` falhar, nada do que ele gravou fica. Dentro dele, use só o `sql`. */
  async transaction<T>(work: (sql: Sql) => Promise<T>): Promise<T> {
    const client = await this.getPool().connect();
    let broken = false;
    try {
      await client.query('BEGIN');
      const result = await work(sqlOf(client));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => (broken = true));
      throw error;
    } finally {
      // Uma conexão que não conseguiu desfazer é descartada, e não volta para uso.
      client.release(broken);
    }
  }

  /** Confere se o banco responde. O main.ts chama antes de o servidor começar a atender. */
  async connect(): Promise<void> {
    const pool = this.getPool();
    try {
      await pool.query('SELECT 1');
    } catch (cause) {
      throw new Error(
        'Não foi possível conectar ao banco. Em desenvolvimento, suba-o com: npm run db:start -w apps/backend',
        { cause },
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    const { pool } = this;
    this.pool = undefined;
    await pool?.end();
  }

  /** As conexões nascem no primeiro uso, para os testes que não usam o banco rodarem sem ele. */
  private getPool(): pg.Pool {
    if (!this.pool) {
      const url = this.config.get<string>('DATABASE_URL');
      if (!url) {
        throw new Error(
          'Falta a variável DATABASE_URL. Veja o .env.example do backend.',
        );
      }
      this.pool = new pg.Pool({
        connectionString: url,
        connectionTimeoutMillis: 5000,
      });
      // Sem isto, uma conexão parada que cai (o banco reiniciou) derrubaria o servidor.
      this.pool.on('error', (error) =>
        this.logger.warn(`Uma conexão com o banco caiu: ${error.message}`),
      );
    }
    return this.pool;
  }
}

function sqlOf(source: pg.Pool | pg.PoolClient): Sql {
  return {
    async query<Row extends object>(text: string, params?: readonly unknown[]) {
      return (await source.query<Row>(text, params && [...params])).rows;
    },
    async execute(text, params) {
      return (await source.query(text, params && [...params])).rowCount ?? 0;
    },
  };
}
