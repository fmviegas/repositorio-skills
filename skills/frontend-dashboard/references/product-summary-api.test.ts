import { describe, expect, it } from "vitest";
import { priceRangeLabel } from "./product-summary-api";

/** O `Intl` separa o R$ do número com um espaço que não quebra a linha. */
const label = (fromInCents: number, toInCents: number | null) =>
  priceRangeLabel({ fromInCents, toInCents }).replace(/\u00a0/g, " ");

describe("priceRangeLabel", () => {
  it("não repete um preço em duas faixas", () => {
    expect(label(0, 2000)).toBe("Até R$ 19,99");
    expect(label(2000, 10_000)).toBe("De R$ 20,00 a R$ 99,99");
    expect(label(10_000, null)).toBe("A partir de R$ 100,00");
  });
});
