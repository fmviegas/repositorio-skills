import type { CreateUserInput, UpdateUserInput, UserOutput } from "__NAMESPACE__/auth";
import { api, type Page } from "./api";
import type { ErrorMessages } from "./api-errors";
import { toQuery, type PageQuery } from "./use-page";

/** Um usuário como chega da API: no JSON, a data é um texto. */
export type UserItem = Omit<UserOutput, "createdAt"> & { createdAt: string };
export type UserChanges = Omit<UpdateUserInput, "id" | "actorId">;

export const listUsers = (query: PageQuery) =>
  api.get<Page<UserItem>>(`/users${toQuery({ ...query, size: 20 })}`);

export const getUser = (id: string) => api.get<UserItem>(userPath(id));

export const createUser = (input: CreateUserInput) => api.post("/users", input);

export const updateUser = (id: string, changes: UserChanges) =>
  api.patch(userPath(id), changes);

export const removeUser = (id: string) => api.delete(userPath(id));

const userPath = (id: string) => `/users/${encodeURIComponent(id)}`;

export const ROLE_LABELS: Record<UserItem["role"], string> = {
  user: "Usuário",
  admin: "Administrador",
};

export const USER_ERRORS: ErrorMessages<
  "name" | "email" | "password" | "role"
> = {
  entity: "user",
  fields: {
    name: {
      required: "Informe o nome.",
      "min.length": "O nome precisa de pelo menos 2 letras.",
      "max.length": "O nome pode ter até 100 caracteres.",
      "invalid.name": "Use só letras, espaços, hífen e apóstrofo.",
    },
    email: {
      required: "Informe o e-mail.",
      "invalid.email": "Confira o e-mail. Ex.: ana@exemplo.com",
      "already.in.use": "Este e-mail já é de outra conta.",
    },
    password: {
      required: "Informe a senha.",
      "min.length": "A senha precisa de pelo menos 8 caracteres.",
      "max.length": "A senha pode ter até 128 caracteres.",
      "missing.uppercase": "Falta uma letra maiúscula.",
      "missing.lowercase": "Falta uma letra minúscula.",
      "missing.digit": "Falta um número.",
      "missing.symbol": "Falta um símbolo. Ex.: # ! @",
    },
    role: {
      required: "Escolha o perfil.",
      "not.allowed": "Escolha um dos perfis da lista.",
      own: "Você não pode mudar o seu próprio perfil. Peça a outro administrador.",
    },
  },
  form: {
    "user.not.found": "Este usuário não existe mais.",
    "user.id.invalid.uuid": "Este usuário não existe.",
    "user.remove.own":
      "Você não pode excluir a sua própria conta. Peça a outro administrador.",
  },
};
