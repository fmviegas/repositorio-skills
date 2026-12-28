"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SearchForm } from "@/components/ui/search-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { readErrors } from "@/lib/api-errors";
import { formatPrice } from "@/lib/price";
import { toast } from "@/lib/toast";
import { usePage } from "@/lib/use-page";
import {
  listProducts,
  removeProduct,
  STATUS_LABELS,
  PRODUCT_ERRORS,
  type Product,
} from "@/lib/products-api";

const STATUS_TONES = {
  active: "success",
  inactive: "neutral",
  draft: "warning",
} as const;

export function ProductList() {
  const products = usePage(listProducts);
  const [removing, setRemoving] = useState<Product | null>(null);

  return (
    <>
      <PageHeader
        title="Produtos"
        description="O que está à venda, e o que ainda vai estar."
        actions={
          <Link href="/produtos/novo" className={buttonClass()}>
            <Plus aria-hidden className="size-4" />
            Novo produto
          </Link>
        }
      />
      <SearchForm label="Buscar por nome" onSearch={products.setSearch} />
      {products.error ? (
        <LoadError onRetry={products.reload} retrying={products.loading}>
          {readErrors(products.error, PRODUCT_ERRORS).form}
        </LoadError>
      ) : !products.data ? (
        <Skeleton className="h-64" />
      ) : products.data.items.length === 0 ? (
        <EmptyState
          title="Nenhum produto encontrado"
          description="Confira a busca ou crie um produto novo."
        />
      ) : (
        <div aria-busy={products.loading}>
          <Table>
            <thead>
              <tr>
                <Th>Nome</Th>
                <Th className="text-right">Preço</Th>
                <Th>Situação</Th>
                <Th>
                  <span className="sr-only">Ações</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {products.data.items.map((product) => (
                <tr key={product.id}>
                  <Td className="font-medium">{product.name}</Td>
                  <Td className="text-right tabular-nums">
                    {formatPrice(product.priceInCents)}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONES[product.status]}>
                      {STATUS_LABELS[product.status]}
                    </Badge>
                  </Td>
                  <Td className="py-1">
                    <div className="flex justify-end">
                      <Link
                        href={`/produtos/${product.id}`}
                        aria-label={`Editar ${product.name}`}
                        className={buttonClass({
                          variant: "ghost",
                          size: "icon",
                        })}
                      >
                        <Pencil aria-hidden className="size-4" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Excluir ${product.name}`}
                        onClick={() => setRemoving(product)}
                      >
                        <Trash2 aria-hidden className="size-4 text-danger" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination {...products.data} onPageChange={products.setPage} />
        </div>
      )}
      {removing && (
        <RemoveProductDialog
          product={removing}
          onClose={() => setRemoving(null)}
          onRemoved={products.reloadAfterRemoval}
        />
      )}
    </>
  );
}

function RemoveProductDialog({
  product,
  onClose,
  onRemoved,
}: {
  product: Product;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function handleConfirm() {
    setPending(true);
    setError(undefined);
    try {
      await removeProduct(product.id);
      toast("Produto excluído.");
      onRemoved();
      onClose();
    } catch (reason) {
      setError(readErrors(reason, PRODUCT_ERRORS).form);
      setPending(false);
    }
  }

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Excluir produto"
      description={`${product.name} será apagado de vez. Não dá para desfazer.`}
      confirmLabel="Excluir produto"
      pending={pending}
      error={error}
    />
  );
}
