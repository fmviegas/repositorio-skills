const FORMAT = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** `4590` vira `R$ 45,90`. */
export function formatPrice(cents: number): string {
  return FORMAT.format(cents / 100);
}

/** O valor de um campo de preço: `4590` vira `45,90`. */
export function toPriceInput(cents: number): string {
  return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}

/**
 * O que a pessoa digitou, em centavos: aceita `45,90`, `45.90`, `45` e `1.234,56`. Vazio devolve
 * `null`, e o que não é um preço, `NaN`. A conta é feita com textos: `1.15 * 100` daria 114,99...
 */
export function parsePrice(text: string): number | null {
  const typed = text.replace(/^\s*R\$/, "").trim();
  if (typed === "") return null;
  const match =
    /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(typed) ??
    /^(\d+)\.(\d{1,2})$/.exec(typed);
  if (!match) return NaN;
  const [, whole, decimals = ""] = match;
  return Number(whole.replaceAll(".", "") + decimals.padEnd(2, "0"));
}
