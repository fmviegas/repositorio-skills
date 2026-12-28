import { describe, expect, it } from "vitest";
import { filterOptions } from "./options";

const options = ["Pão de queijo", "Café torrado", "Café em grãos"].map(
  (label, index) => ({ value: String(index), label }),
);
const labels = (text: string) =>
  filterOptions(options, text).map((option) => option.label);

describe("filterOptions", () => {
  it("sem texto, traz todas", () => {
    expect(labels("  ")).toHaveLength(3);
  });

  it("não diferencia acentos nem maiúsculas", () => {
    expect(labels("PAO")).toEqual(["Pão de queijo"]);
    expect(labels("grãos")).toEqual(["Café em grãos"]);
  });

  it("aceita as palavras em qualquer ordem, e exige todas", () => {
    expect(labels("torrado caf")).toEqual(["Café torrado"]);
    expect(labels("café queijo")).toEqual([]);
  });

  it("não traz a lista inteira quando ela é muito longa", () => {
    const many = Array.from({ length: 500 }, (_, index) => ({
      value: String(index),
      label: `Cliente ${index}`,
    }));
    expect(filterOptions(many, "cliente")).toHaveLength(50);
    expect(filterOptions(many, "499")).toHaveLength(1);
  });
});
