const NUMBER = new Intl.NumberFormat("pt-BR");
const SHARE = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});
// O mês não tem fuso: em UTC, "2026-01" não vira dezembro.
const SHORT_MONTH = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  timeZone: "UTC",
});
const LONG_MONTH = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** `1234` vira `1.234`. */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** Quanto `part` é de `total`: `12,5%`. De um total zero, `0%`. */
export function formatShare(part: number, total: number): string {
  return SHARE.format(total === 0 ? 0 : part / total);
}

/** `2026-01` vira `jan`. */
export function formatShortMonth(month: string): string {
  return SHORT_MONTH.format(dateOf(month)).replace(".", "");
}

/** `2026-01` vira `janeiro de 2026`. */
export function formatMonth(month: string): string {
  return LONG_MONTH.format(dateOf(month));
}

function dateOf(month: string): Date {
  return new Date(`${month}-01T00:00:00Z`);
}

/**
 * Os números do eixo, do zero até cobrir `max`, em passos redondos: 0, 20, 40, 60. Só inteiros, que
 * servem para quantidades e para valores em centavos.
 */
export function axisTicks(max: number): number[] {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const nice = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough);
  const step = Math.max(1, Math.round(nice ?? rough));
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
