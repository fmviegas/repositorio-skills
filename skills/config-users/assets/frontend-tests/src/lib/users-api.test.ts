import { describe, expect, it } from "vitest";
import { CreateUser } from "__NAMESPACE__/auth";
import { ValidationException } from "__NAMESPACE__/shared";
import { ApiError } from "./api";
import { readErrors } from "./api-errors";
import { USER_ERRORS } from "./users-api";

describe("os textos dos erros de um usuário", () => {
  /** As falhas que o domínio acusa de verdade: se um código mudar, o teste avisa. */
  async function codesOf(input: object): Promise<string[]> {
    const unused = {} as never;
    const valid = {
      name: "Ana",
      email: "ana@exemplo.com",
      password: "Senha#123",
      role: "user",
    };
    try {
      await new CreateUser(unused, unused).execute({
        ...valid,
        ...input,
      } as never);
    } catch (error) {
      if (error instanceof ValidationException) {
        return error.errors.map((e) => e.fullCode);
      }
    }
    throw new Error("o usuário deveria ter sido recusado");
  }

  it.each([
    ["name", ""],
    ["name", "A"],
    ["name", "a".repeat(101)],
    ["name", "Ana 2"],
    ["email", ""],
    ["email", "ana"],
    ["password", ""],
    ["password", "Aa1#"],
    ["password", `Aa1#${"x".repeat(125)}`],
    ["password", "senha#123"],
    ["password", "SENHA#123"],
    ["password", "Senha####"],
    ["password", "Senha1234"],
    ["role", ""],
    ["role", "root"],
  ] as const)("tem um texto próprio para %s = %j", async (field, value) => {
    const { fields, form } = readErrors(
      new ApiError(422, await codesOf({ [field]: value })),
      USER_ERRORS,
    );

    expect(Object.keys(fields)).toEqual([field]);
    expect(fields[field]).not.toBe("Valor inválido.");
    expect(form).toBeUndefined();
  });
});
