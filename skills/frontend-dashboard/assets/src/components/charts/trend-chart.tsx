"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { Table, Td, Th } from "@/components/ui/table";
import { axisTicks, formatNumber } from "@/lib/chart";
import { cn } from "@/lib/cn";

export interface TrendPoint {
  /** O nome inteiro, no aviso e na tabela: "janeiro de 2026". */
  label: string;
  /** O nome curto, no eixo: "jan". */
  shortLabel: string;
  /** Zero ou mais. */
  value: number;
}

/**
 * Um valor ao longo do tempo. `columns` para o total de cada período; `line` para um valor que
 * continua de um período para o outro, como um saldo. Um período sem nada vai como zero: se faltar,
 * o gráfico mente. Para duas medidas diferentes, use dois gráficos.
 */
export function TrendChart({
  label,
  points,
  kind = "columns",
  periodHeader,
  valueHeader,
  format = formatNumber,
  formatTick = format,
}: {
  /** O que o gráfico mostra, para quem usa leitor de tela. */
  label: string;
  points: readonly TrendPoint[];
  kind?: "columns" | "line";
  /** Os títulos das duas colunas da tabela: "Mês" e "Produtos". */
  periodHeader: string;
  valueHeader: string;
  format?: (value: number) => string;
  /** Um formato mais curto para o eixo, se o normal for longo: "R$ 10 mil". */
  formatTick?: (value: number) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length === 0) return null;

  const ticks = axisTicks(Math.max(...points.map((point) => point.value)));
  const top = ticks[ticks.length - 1];
  const x = (index: number) => ((index + 0.5) / points.length) * 100;
  const height = (value: number) => (value / top) * 100;
  // Com o período trocado por um menor, o ponto destacado pode não existir mais.
  const current = active === null ? undefined : points[active];

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(
      ((event.clientX - box.left) / box.width) * points.length,
    );
    setActive(Math.min(points.length - 1, Math.max(0, index)));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const last = points.length - 1;
    const from = Math.min(active ?? last, last);
    const next = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  return (
    <>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 pt-2 text-xs text-muted-foreground">
        <div
          aria-hidden
          className="flex h-52 flex-col-reverse justify-between text-right tabular-nums"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="flex h-0 items-center justify-end whitespace-nowrap"
            >
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div className="relative">
          <div
            role="img"
            aria-label={`${label}. Use as setas para percorrer os valores, ou abra a tabela.`}
            tabIndex={0}
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerLeave={(event) => {
              // No toque, o dedo sai logo: o valor fica até a pessoa tocar em outro lugar.
              if (event.pointerType !== "touch") setActive(null);
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) {
                setActive(points.length - 1);
              }
            }}
            onBlur={() => setActive(null)}
            onKeyDown={handleKeyDown}
            className="relative h-52 touch-pan-y"
          >
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-x-0 border-t border-border"
                style={{ bottom: `${height(tick)}%` }}
              />
            ))}
            {kind === "columns" ? (
              points.map((point, index) => (
                <span
                  key={index}
                  className={cn(
                    "absolute bottom-0 max-w-6 -translate-x-1/2 rounded-t-sm bg-chart-1 transition-opacity",
                    current && index !== active && "opacity-50",
                  )}
                  style={{
                    left: `${x(index)}%`,
                    width: `${70 / points.length}%`,
                    height: `${height(point.value)}%`,
                  }}
                />
              ))
            ) : (
              <Line
                points={points.map((point, index) => [
                  x(index),
                  height(point.value),
                ])}
                active={current ? active : null}
              />
            )}
          </div>
          {current && active !== null && (
            <div
              aria-hidden
              className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-md border border-border bg-surface px-3 py-1.5 whitespace-nowrap shadow-md"
              style={tooltipSide(x(active))}
            >
              <span className="block text-sm font-semibold text-foreground">
                {format(current.value)}
              </span>
              {current.label}
            </div>
          )}
          <span role="status" className="sr-only">
            {current && `${current.label}: ${format(current.value)}`}
          </span>
        </div>
        <div aria-hidden className="relative col-start-2 mt-2 h-4">
          {points.map((point, index) => (
            <span
              key={index}
              className={cn(
                "absolute -translate-x-1/2 whitespace-nowrap",
                labelVisibility(index, points.length),
              )}
              style={{ left: `${x(index)}%` }}
            >
              {point.shortLabel}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground">
          Ver em tabela
        </summary>
        <div className="mt-3">
          <Table>
            <thead>
              <tr>
                <Th>{periodHeader}</Th>
                <Th className="text-right">{valueHeader}</Th>
              </tr>
            </thead>
            <tbody>
              {points.map((point, index) => (
                <tr key={index}>
                  <Td className="py-2">{point.label}</Td>
                  <Td className="py-2 text-right tabular-nums">
                    {format(point.value)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </details>
    </>
  );
}

/** Os pontos vêm em porcentagem da área: da esquerda, e de baixo. */
function Line({
  points,
  active,
}: {
  points: readonly (readonly [number, number])[];
  active: number | null;
}) {
  const path = points.map(([left, bottom]) => `${left},${100 - bottom}`);
  const last = points.length - 1;
  const marked = active ?? last;
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible text-chart-1"
      >
        <polygon
          points={[
            `${points[0][0]},100`,
            ...path,
            `${points[last][0]},100`,
          ].join(" ")}
          fill="currentColor"
          opacity={0.1}
        />
        <polyline
          points={path.join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {active !== null && (
        <span
          className="absolute inset-y-0 border-l border-input"
          style={{ left: `${points[active][0]}%` }}
        />
      )}
      <span
        className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-chart-1 ring-2 ring-surface"
        style={{
          left: `${points[marked][0]}%`,
          bottom: `${points[marked][1]}%`,
        }}
      />
    </>
  );
}

/** Perto das bordas, o aviso cresce para dentro, para não sair da tela. */
function tooltipSide(left: number) {
  if (left < 25) return { left: `${left}%`, marginLeft: -12 };
  if (left > 75) return { right: `${100 - left}%`, marginRight: -12 };
  return { left: `${left}%`, transform: "translateX(-50%)" };
}

/** Mostra só os nomes que cabem, contando a partir do último: até 12 na tela larga e 6 no celular. */
function labelVisibility(index: number, count: number): string | false {
  const fromEnd = count - 1 - index;
  if (fromEnd % Math.ceil(count / 12) !== 0) return "hidden";
  return fromEnd % Math.ceil(count / 6) !== 0 && "max-sm:hidden";
}
