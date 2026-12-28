import type {
  AuthenticateUserInput,
  AuthenticateUserOutput,
  RegisterUserInput,
} from "__NAMESPACE__/auth";
import { api, ApiError } from "./api";

export type User = AuthenticateUserOutput;

export { ApiError };

export async function register(input: RegisterUserInput): Promise<void> {
  await api.post("/auth/register", input);
}

export async function login(input: AuthenticateUserInput): Promise<void> {
  await api.post("/auth/login", input);
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

/** Quem está logado, ou `null`. */
export async function getMe(): Promise<User | null> {
  try {
    return await api.get<User>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
