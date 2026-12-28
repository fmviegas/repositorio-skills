/** Códigos do PostgreSQL, iguais aos do padrão SQL (classe 23, violação de integridade). */
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * Diz se o erro é de valor repetido. Informe a restrição (ex.: `users_email_key`) para não
 * confundir com outro campo único da mesma tabela, nem com o id.
 */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return isViolation(error, UNIQUE_VIOLATION, constraint);
}

/** Diz se o erro é de uma ligação entre tabelas (ex.: `orders_product_id_fkey`). */
export function isForeignKeyViolation(
  error: unknown,
  constraint: string,
): boolean {
  return isViolation(error, FOREIGN_KEY_VIOLATION, constraint);
}

function isViolation(error: unknown, code: string, constraint: string) {
  return (
    error instanceof Error &&
    'code' in error &&
    error.code === code &&
    'constraint' in error &&
    error.constraint === constraint
  );
}
