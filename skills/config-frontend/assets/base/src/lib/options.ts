/** Uma opção de um campo de escolha. */
export interface Option {
  /** O que vai para a API: em geral, o id. */
  value: string;
  /** O que a pessoa lê. */
  label: string;
}

/** Mais que isto ninguém percorre: a pessoa digita mais letras. */
const LIMIT = 50;

/** As opções que têm todas as palavras digitadas, sem diferenciar acentos nem maiúsculas. */
export function filterOptions(
  options: readonly Option[],
  text: string,
): Option[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return options
    .filter(({ label }) => words.every((word) => plain(label).includes(word)))
    .slice(0, LIMIT);
}

function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
