import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Numa tela estreita, a tabela rola para o lado sem empurrar a página. */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className={cn("w-full text-left text-sm", className)} {...props} />
    </div>
  );
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn(
        "bg-muted px-4 py-2.5 font-medium whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      className={cn("border-t border-border px-4 py-3", className)}
      {...props}
    />
  );
}
