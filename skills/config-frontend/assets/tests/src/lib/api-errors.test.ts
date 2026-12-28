import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import { readErrors } from "./api-errors";

const messages = {
  entity: "product",
  fields: {
    name: { required: "Informe o nome.", "min.length": "Nome curto." },
    code: { "already.in.use": "Este código já existe." },
  },
  form: { "product.not.found": "Este produto não existe mais." },
};
const read = (status: number, ...codes: string[]) =>
  readErrors(new ApiError(status, codes), messages);

describe("readErrors", () => {
  it("põe em cada campo o texto da primeira falha", () => {
    expect(
      read(422, "product.name.required", "product.name.min.length"),
    ).toEqual({ fields: { name: "Informe o nome." } });
    expect(read(409, "product.code.already.in.use")).toEqual({
      fields: { code: "Este código já existe." },
    });
  });

  it("separa o erro que não é de um campo", () => {
    expect(read(404, "product.not.found")).toEqual({
      fields: {},
      form: "Este produto não existe mais.",
    });
  });

  it("não deixa um erro sem texto", () => {
    expect(read(422, "product.name.new.rule").fields.name).toBe(
      "Valor inválido.",
    );
    expect(read(422, "product.other.required").form).toMatch(/deu errado/);
    expect(read(422, "product.toString.x").form).toMatch(/deu errado/);
    expect(read(500, "Internal server error").form).toMatch(/deu errado/);
    expect(read(403, "Forbidden").form).toMatch(/permissão/);
    expect(read(401, "Unauthorized").form).toMatch(/sessão/);
    expect(read(0).form).toMatch(/servidor/);
    expect(readErrors(new TypeError("x"), messages).form).toMatch(/errado/);
  });
});
