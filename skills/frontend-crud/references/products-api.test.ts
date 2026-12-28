import { describe, expect, it } from "vitest";
import { CreateProduct } from "@loja/catalog";
import { ValidationException } from "@loja/shared";
import { ApiError } from "./api";
import { readErrors } from "./api-errors";
import { PRODUCT_ERRORS } from "./products-api";

describe("os textos dos erros de um produto", () => {
  /** As falhas que o domínio acusa de verdade: se um código mudar, o teste avisa. */
  async function codesOf(input: object): Promise<string[]> {
    const valid = { name: "Café", priceInCents: 1, status: "active" };
    try {
      await new CreateProduct({} as never).execute({
        ...valid,
        ...input,
      } as never);
    } catch (error) {
      if (error instanceof ValidationException) {
        return error.errors.map((e) => e.fullCode);
      }
    }
    throw new Error("o produto deveria ter sido recusado");
  }

  it.each([
    ["name", ""],
    ["name", "A"],
    ["name", "a".repeat(121)],
    ["description", "a".repeat(501)],
    ["priceInCents", null],
    ["priceInCents", 1.5],
    ["priceInCents", -1],
    ["status", ""],
    ["status", "other"],
  ] as const)("tem um texto próprio para %s = %j", async (field, value) => {
    const { fields, form } = readErrors(
      new ApiError(422, await codesOf({ [field]: value })),
      PRODUCT_ERRORS,
    );

    expect(Object.keys(fields)).toEqual([field]);
    expect(fields[field]).not.toBe("Valor inválido.");
    expect(form).toBeUndefined();
  });
});
