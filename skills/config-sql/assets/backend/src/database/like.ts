/**
 * Texto para `LIKE $1 ESCAPE '!'`, que acha `text` em qualquer posição. No LIKE, `%` e `_` são
 * curingas: aqui valem como texto.
 */
export function contains(text: string): string {
  return `%${text.replace(/[!%_]/g, '!$&')}%`;
}
