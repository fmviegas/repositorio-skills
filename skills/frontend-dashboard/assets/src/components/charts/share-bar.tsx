import { formatNumber, formatShare } from "@/lib/chart";

export interface SharePart {
  label: string;
  /** Zero ou mais. */
  value: number;
}

/**
 * Como um total se divide: uma barra e, abaixo, cada parte com o valor e a porcentagem. De 2 a 5
 * partes, sempre na mesma ordem, para cada uma ter sempre a mesma cor. Se houver mais, junte as
 * menores em "Outras".
 */
export function ShareBar({
  parts,
  ordered = false,
  format = formatNumber,
}: {
  parts: readonly SharePart[];
  /** As partes têm uma ordem entre si, como faixas de preço: usa tons de uma cor só. */
  ordered?: boolean;
  format?: (value: number) => string;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const color = (index: number) =>
    `var(--chart-${ordered ? "step-" : ""}${index + 1})`;
  return (
    <>
      {/* A lista abaixo diz o mesmo em texto. */}
      <div aria-hidden className="flex h-7 gap-0.5">
        {parts.map(
          (part, index) =>
            part.value > 0 && (
              <span
                key={part.label}
                title={`${part.label}: ${format(part.value)} (${formatShare(part.value, total)})`}
                className="min-w-1 rounded-sm"
                style={{
                  flex: `${part.value} 1 0`,
                  backgroundColor: color(index),
                }}
              />
            ),
        )}
      </div>
      <ul className="mt-4 divide-y divide-border text-sm">
        {parts.map((part, index) => (
          <li key={part.label} className="flex items-center gap-3 py-2">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-xs"
              style={{ backgroundColor: color(index) }}
            />
            <span className="min-w-0 flex-1 break-words">{part.label}</span>
            <span className="font-medium tabular-nums">
              {format(part.value)}
            </span>
            <span className="w-14 text-right text-muted-foreground tabular-nums">
              {formatShare(part.value, total)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
