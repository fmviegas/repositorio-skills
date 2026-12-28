"use client";

import { useCallback, useState } from "react";
import { ChartCard } from "@/components/charts/chart-card";
import { MetricCard } from "@/components/charts/metric-card";
import { RankingList } from "@/components/charts/ranking-list";
import { ShareBar } from "@/components/charts/share-bar";
import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField } from "@/components/ui/field";
import { LoadError } from "@/components/ui/load-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { readErrors } from "@/lib/api-errors";
import { formatMonth, formatNumber, formatShortMonth } from "@/lib/chart";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/price";
import {
  getProductSummary,
  priceRangeLabel,
  SUMMARY_ERRORS,
  type ProductSummary,
} from "@/lib/product-summary-api";
import { useLoad } from "@/lib/use-load";

export function Dashboard() {
  const [months, setMonths] = useState(6);
  const summary = useLoad(
    useCallback(() => getProductSummary(months), [months]),
  );

  return (
    <>
      <PageHeader
        title="Painel"
        description="Os produtos cadastrados no período."
      />
      {/* Um período só, acima de tudo: todos os números falam dos mesmos produtos. */}
      <div className="mb-6 max-w-56">
        <SelectField
          label="Período"
          value={months}
          onChange={(event) => setMonths(Number(event.target.value))}
        >
          <option value={3}>Últimos 3 meses</option>
          <option value={6}>Últimos 6 meses</option>
          <option value={12}>Últimos 12 meses</option>
        </SelectField>
      </div>
      {summary.error ? (
        <LoadError onRetry={summary.reload} retrying={summary.loading}>
          {readErrors(summary.error, SUMMARY_ERRORS).form}
        </LoadError>
      ) : !summary.data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : (
        // Ao trocar o período, os números de antes ficam, mais claros, até chegarem os novos.
        <div
          aria-busy={summary.loading}
          className={cn("transition-opacity", summary.loading && "opacity-60")}
        >
          <Numbers summary={summary.data} />
        </div>
      )}
    </>
  );
}

function Numbers({ summary }: { summary: ProductSummary }) {
  if (summary.total === 0) {
    return (
      <EmptyState
        title="Nenhum produto neste período"
        description="Escolha um período maior ou cadastre um produto."
      />
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          label="Produtos cadastrados"
          value={formatNumber(summary.total)}
          note={`${formatNumber(summary.previousTotal)} no período anterior`}
        />
        <MetricCard
          label="Preço médio"
          value={
            summary.averagePriceInCents === null
              ? "—"
              : formatPrice(summary.averagePriceInCents)
          }
        />
      </div>
      <ChartCard
        title="Produtos cadastrados por mês"
        description="O mês atual ainda não terminou."
      >
        <TrendChart
          label="Produtos cadastrados por mês"
          periodHeader="Mês"
          valueHeader="Produtos"
          points={summary.byMonth.map(({ month, total }) => ({
            label: formatMonth(month),
            shortLabel: formatShortMonth(month),
            value: total,
          }))}
        />
      </ChartCard>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Produtos por faixa de preço">
          <ShareBar
            ordered
            parts={summary.byPriceRange.map(({ total, ...range }) => ({
              label: priceRangeLabel(range),
              value: total,
            }))}
          />
        </ChartCard>
        <ChartCard title="Produtos mais caros">
          <RankingList
            format={formatPrice}
            items={summary.mostExpensive.map((product) => ({
              id: product.id,
              label: product.name,
              value: product.priceInCents,
            }))}
          />
        </ChartCard>
      </div>
    </div>
  );
}
