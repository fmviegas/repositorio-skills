import { ApiError } from "./api";

/** Os textos dos erros de uma entidade. `F` são os nomes dos campos, como a API os chama. */
export interface ErrorMessages<F extends string> {
  /** O começo dos códigos: `product`, em `product.name.required`. */
  entity: string;
  /** Por campo, o texto de cada regra: `{ name: { required: "Informe o nome." } }`. */
  fields: Record<F, Record<string, string>>;
  /** Os erros que não são de um campo, pelo código inteiro: `product.not.found`. */
  form?: Record<string, string>;
}

export interface Errors<F extends string> {
  fields: Partial<Record<F, string>>;
  /** Erro que não é de um campo só. */
  form?: string;
}

const BY_STATUS: Record<number, string> = {
  0: "Não foi possível falar com o servidor. Tente de novo.",
  401: "Sua sessão terminou. Entre de novo.",
  403: "Você não tem permissão para fazer isto.",
  429: "Muitas tentativas. Espere um pouco e tente de novo.",
};
const UNKNOWN = "Algo deu errado. Tente de novo daqui a pouco.";

/** Troca os códigos da API por textos. Em cada campo, fica só a primeira falha. */
export function readErrors<F extends string>(
  error: unknown,
  messages: ErrorMessages<F>,
): Errors<F> {
  if (!(error instanceof ApiError)) return { fields: {}, form: UNKNOWN };

  const result: Errors<F> = { fields: {} };
  for (const code of error.codes) {
    const known = messages.form?.[code];
    if (known) {
      result.form ??= known;
      continue;
    }
    const [entity, field, ...rule] = code.split(".");
    if (entity !== messages.entity || !Object.hasOwn(messages.fields, field)) {
      continue;
    }
    const name = field as F;
    result.fields[name] ??=
      messages.fields[name][rule.join(".")] ?? "Valor inválido.";
  }
  if (!result.form && Object.keys(result.fields).length === 0) {
    result.form = BY_STATUS[error.status] ?? UNKNOWN;
  }
  return result;
}
