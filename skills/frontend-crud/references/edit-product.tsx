"use client";

import { useCallback } from "react";
import { LoadError } from "@/components/ui/load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { readErrors } from "@/lib/api-errors";
import { useLoad } from "@/lib/use-load";
import { getProduct, PRODUCT_ERRORS } from "@/lib/products-api";
import { ProductForm } from "../product-form";

export function EditProduct({ id }: { id: string }) {
  const product = useLoad(useCallback(() => getProduct(id), [id]));

  if (product.error) {
    return (
      <LoadError onRetry={product.reload} retrying={product.loading}>
        {readErrors(product.error, PRODUCT_ERRORS).form}
      </LoadError>
    );
  }
  if (!product.data) return <Skeleton className="h-96 max-w-xl" />;
  return <ProductForm product={product.data} />;
}
