import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** Um número do painel. `note` dá a comparação: "12 nos 6 meses anteriores". */
export function MetricCard({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: string;
}) {
  return (
    <Card>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight break-words">
        {value}
      </p>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
    </Card>
  );
}
