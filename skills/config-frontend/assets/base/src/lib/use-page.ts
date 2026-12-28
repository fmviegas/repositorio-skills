"use client";

import { useCallback, useState } from "react";
import type { Page } from "./api";
import { useLoad, type Loaded } from "./use-load";

export interface PageQuery {
  page: number;
  search: string;
}

export interface LoadedPage<T> extends Loaded<Page<T>> {
  setPage: (page: number) => void;
  /** Muda a busca e volta para a primeira página. */
  setSearch: (search: string) => void;
  /** Depois de remover um item: se era o único da página, volta uma. */
  reloadAfterRemoval: () => void;
}

/** Uma lista com páginas e busca. `loadPage` tem de ser criada fora do componente. */
export function usePage<T>(
  loadPage: (query: PageQuery) => Promise<Page<T>>,
): LoadedPage<T> {
  const [query, setQuery] = useState<PageQuery>({ page: 1, search: "" });
  const loaded = useLoad(useCallback(() => loadPage(query), [loadPage, query]));

  return {
    ...loaded,
    setPage: (page) => setQuery((q) => ({ ...q, page })),
    setSearch: (search) => setQuery({ page: 1, search: search.trim() }),
    reloadAfterRemoval: () => {
      if (query.page > 1 && loaded.data?.items.length === 1) {
        setQuery({ ...query, page: query.page - 1 });
      } else loaded.reload();
    },
  };
}

/** `?page=2&size=20&name=caf%C3%A9`. O que estiver vazio fica de fora. */
export function toQuery(
  params: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(name, String(value));
  }
  return `?${query}`;
}
