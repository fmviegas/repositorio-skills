"use client";

import { Search } from "lucide-react";
import { Button } from "./button";
import { TextField } from "./field";

/** A busca de uma lista. Procura ao enviar; com o campo vazio, volta a lista inteira. */
export function SearchForm({
  label,
  onSearch,
}: {
  label: string;
  onSearch: (search: string) => void;
}) {
  return (
    <form
      role="search"
      className="mb-4 flex max-w-md items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(String(new FormData(event.currentTarget).get("search") ?? ""));
      }}
    >
      <div className="min-w-0 flex-1">
        <TextField label={label} name="search" type="search" maxLength={100} />
      </div>
      <Button type="submit" variant="secondary">
        <Search aria-hidden className="size-4" />
        Buscar
      </Button>
    </form>
  );
}
