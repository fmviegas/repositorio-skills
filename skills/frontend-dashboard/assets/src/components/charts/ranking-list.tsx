import Link from "next/link";
import { formatNumber } from "@/lib/chart";

export interface RankingItem {
  id: string;
  label: string;
  /** Zero ou mais. */
  value: number;
  /** A tela do item, se houver. */
  href?: string;
}

/** Os maiores, em ordem, cada um com uma barra do tamanho do valor. A ordem é a que veio da API. */
export function RankingList({
  items,
  format = formatNumber,
}: {
  items: readonly RankingItem[];
  format?: (value: number) => string;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ol className="space-y-3 text-sm">
      {items.map((item) => (
        <li key={item.id}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">
              {item.href ? (
                <Link
                  href={item.href}
                  className="underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
            </span>
            <span className="font-medium whitespace-nowrap tabular-nums">
              {format(item.value)}
            </span>
          </div>
          <div aria-hidden className="mt-1.5 h-2">
            <div
              className="h-full rounded-r-sm bg-chart-1"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
