import { cn } from "@/lib/cn";

/** O lugar de um conteúdo que está carregando. Dê o tamanho pelo `className`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("rounded-md bg-muted motion-safe:animate-pulse", className)}
    />
  );
}
