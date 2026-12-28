import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** A moldura de um gráfico. O título diz o que está desenhado, com a unidade. */
export function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <h2 className="font-semibold">{title}</h2>
      {description && (
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      )}
      <div className="mt-5">{children}</div>
    </Card>
  );
}
