import { describe, expect, it } from "vitest";
import { formatPrice, parsePrice, toPriceInput } from "./price";

describe("preços", () => {
  it.each([
    ["45,90", 4590],
    ["45.90", 4590],
    ["45,9", 4590],
    ["45", 4500],
    [" R$ 1.234,56 ", 123456],
    ["1.234", 123400],
    ["1.15", 115],
    ["0", 0],
    ["", null],
    ["  ", null],
    ["-1", NaN],
    ["1,234", NaN],
    ["1.23.4", NaN],
    ["abc", NaN],
  ])("lê %j como %s centavos", (text, cents) => {
    expect(parsePrice(text)).toBe(cents);
  });

  it("escreve o preço de volta igual", () => {
    for (const cents of [0, 5, 29, 4590, 100555, 2_000_000_000]) {
      expect(parsePrice(toPriceInput(cents))).toBe(cents);
    }
    expect(formatPrice(123456)).toMatch(/^R\$\s1\.234,56$/);
  });
});
