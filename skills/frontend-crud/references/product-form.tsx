"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import {
  CheckboxField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/ui/field";
import { parsePrice, toPriceInput } from "@/lib/price";
import {
  createProduct,
  PRODUCT_ERRORS,
  STATUS_LABELS,
  updateProduct,
  type Product,
} from "@/lib/products-api";
import { toast } from "@/lib/toast";
import { useSubmit } from "@/lib/use-submit";

/** O mesmo formulário para criar e, com `product`, para alterar. Quem valida é a API. */
export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const { errors, pending, onSubmit } = useSubmit(
    PRODUCT_ERRORS,
    async (data) => {
      const text = (name: string) => String(data.get(name) ?? "");
      const price = parsePrice(text("priceInCents"));
      const input = {
        name: text("name"),
        // Vazia, apaga a que havia.
        description: text("description") || null,
        // O que não é um preço vai como um número quebrado, que a API recusa. Um NaN viraria null.
        priceInCents: (Number.isNaN(price) ? 0.5 : price) as number,
        status: text("status") as Product["status"],
        availableOnline: data.has("availableOnline"),
        featured: data.has("featured"),
        allowsPreOrder: data.has("allowsPreOrder"),
      };
      if (product) await updateProduct(product.id, input);
      else await createProduct(input);
      toast(product ? "Produto alterado." : "Produto criado.");
      router.push("/produtos");
    },
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="max-w-xl space-y-5"
    >
      {errors.form && <Alert>{errors.form}</Alert>}
      <TextField
        label="Nome"
        name="name"
        defaultValue={product?.name}
        aria-required
        error={errors.fields.name}
      />
      <TextareaField
        label="Descrição"
        name="description"
        defaultValue={product?.description ?? ""}
        hint="Opcional. Até 500 caracteres."
        error={errors.fields.description}
      />
      <TextField
        label="Preço (R$)"
        name="priceInCents"
        inputMode="decimal"
        defaultValue={product && toPriceInput(product.priceInCents)}
        placeholder="0,00"
        aria-required
        error={errors.fields.priceInCents}
      />
      <SelectField
        label="Situação"
        name="status"
        defaultValue={product?.status ?? "active"}
        error={errors.fields.status}
      >
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <fieldset className="space-y-3">
        <legend className="mb-2 font-medium">Disponibilidade</legend>
        <CheckboxField
          label="Disponível para venda online"
          name="availableOnline"
          defaultChecked={product?.availableOnline}
        />
        <CheckboxField
          label="Em destaque"
          name="featured"
          defaultChecked={product?.featured}
        />
        <CheckboxField
          label="Aceita pré-venda"
          name="allowsPreOrder"
          defaultChecked={product?.allowsPreOrder}
        />
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/produtos"
          className={buttonClass({ variant: "secondary" })}
        >
          Cancelar
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}
