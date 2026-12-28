"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { countPages, visiblePages } from "@/lib/pages";
import { Button } from "./button";

/** Recebe `page`, `size` e `total` como vêm no `Page` do pacote shared. */
export function Pagination({
  page,
  size,
  total,
  onPageChange,
}: {
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const count = countPages(total, size);
  if (count === 1) return null;
  return (
    <nav aria-label="Páginas" className="mt-4 flex flex-wrap gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Página anterior"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden className="size-4" />
      </Button>
      {visiblePages(page, count).map((p, index) =>
        p === null ? (
          <span
            key={`gap-${index}`}
            aria-hidden
            className="flex size-10 items-center justify-center"
          >
            …
          </span>
        ) : (
          <Button
            key={p}
            variant={p === page ? "primary" : "ghost"}
            size="icon"
            aria-label={`Página ${p}`}
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPageChange(p)}
          >
            {p}
          </Button>
        ),
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label="Próxima página"
        disabled={page >= count}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden className="size-4" />
      </Button>
    </nav>
  );
}
