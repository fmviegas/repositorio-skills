import { API_URL } from "./api-url";

/** A API recusou o pedido ou não respondeu (`status` 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Os códigos do backend, como `product.name.required`. */
    readonly codes: string[] = [],
  ) {
    super(`API: ${status} ${codes.join(", ")}`);
  }
}

/** Uma página de uma lista, como o `Page` do pacote shared. */
export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

/** As chamadas à API. Uma recusa vira `ApiError`. */
export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T = void>(path: string, body?: object) =>
    request<T>("POST", path, body),
  patch: <T = void>(path: string, body: object) =>
    request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};

async function request<T>(
  method: string,
  path: string,
  body?: object,
): Promise<T> {
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      // Sem isto, o navegador não envia nem guarda o cookie da sessão.
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    text = await res.text();
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) throw new ApiError(res.status, readCodes(text));
  // Um 204, por exemplo, não tem corpo.
  return (text ? JSON.parse(text) : undefined) as T;
}

function readCodes(text: string): string[] {
  try {
    const { errors, message } = JSON.parse(text) as {
      errors?: { fullCode: string }[];
      message?: string;
    };
    return errors?.map((e) => e.fullCode) ?? (message ? [message] : []);
  } catch {
    // Um proxy, por exemplo, pode responder com HTML.
    return [];
  }
}
