// Os dois bancos que o login aceita. A config-users também usa este arquivo.
import fs from 'node:fs';
import path from 'node:path';

/**
 * Os templates comuns citam os nomes do Prisma. Num projeto com SQL, estas trocas os adaptam; o que
 * é diferente de verdade (repositórios, sessões e testes com banco) fica em assets/sql e assets/prisma.
 */
const SQL_NAMES = [
  ['prisma/prisma.module.js', 'database/database.module.js'],
  ['prisma/prisma.service.js', 'database/database.service.js'],
  ['PrismaModule', 'DatabaseModule'],
  ['PrismaService', 'DatabaseService'],
  ['PrismaUserRepository', 'SqlUserRepository'],
  ['PrismaSessionStore', 'SqlSessionStore'],
  ['prisma-user.repository', 'sql-user.repository'],
  ['prisma-session.store', 'sql-session.store'],
];

/** `sql` (config-sql), `prisma` (config-prisma) ou null, se o projeto não tiver nenhum dos dois. */
export function detectDatabase(backendDir) {
  const has = (...files) => files.every((f) => fs.existsSync(path.join(backendDir, 'src', f)));
  if (has('database/database.service.ts', 'database/migrate.ts', 'database/errors.ts', 'database/like.ts')) return 'sql';
  if (has('prisma/prisma.service.ts', 'prisma/errors.ts', '../prisma.config.ts')) return 'prisma';
  return null;
}

export function adaptNames(text, database) {
  if (database !== 'sql') return text;
  return SQL_NAMES.reduce((result, [from, to]) => result.replaceAll(from, to), text);
}
