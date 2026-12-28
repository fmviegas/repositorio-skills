import type {
  CreateProductInput,
  ProductOutput,
  UpdateProductInput,
} from "@loja/catalog";
import { api, type Page } from "./api";
import type { ErrorMessages } from "./api-errors";
import { toQuery, type PageQuery } from "./use-page";

export type Product = ProductOutput;

export const listProducts = ({ page, search }: PageQuery) =>
  api.get<Page<Product>>(
    `/products${toQuery({ page, size: 20, name: search })}`,
  );

export const getProduct = (id: string) => api.get<Product>(productPath(id));

export const createProduct = (input: CreateProductInput) =>
  api.post("/products", input);

export const updateProduct = (
  id: string,
  changes: Omit<UpdateProductInput, "id">,
) => api.patch(productPath(id), changes);

export const removeProduct = (id: string) => api.delete(productPath(id));

const productPath = (id: string) => `/products/${encodeURIComponent(id)}`;

export const STATUS_LABELS: Record<Product["status"], string> = {
  active: "Ativo",
  inactive: "Inativo",
  draft: "Rascunho",
};

/** Um texto para cada código que a API pode devolver. O teste ao lado confere com o domínio. */
export const PRODUCT_ERRORS: ErrorMessages<
  "name" | "description" | "priceInCents" | "status"
> = {
  entity: "product",
  fields: {
    name: {
      required: "Informe o nome.",
      "min.length": "O nome precisa de pelo menos 2 letras.",
      "max.length": "O nome pode ter até 120 caracteres.",
    },
    description: {
      "max.length": "A descrição pode ter até 500 caracteres.",
    },
    priceInCents: {
      required: "Informe o preço. Ex.: 45,90",
      "invalid.integer": "Confira o preço. Ex.: 45,90",
      "range.value": "O preço vai de 0 a 20 milhões.",
    },
    status: {
      required: "Escolha a situação.",
      "not.allowed": "Escolha uma das situações da lista.",
    },
  },
  form: {
    "product.not.found": "Este produto não existe mais.",
    "product.id.invalid.uuid": "Este produto não existe.",
  },
};
