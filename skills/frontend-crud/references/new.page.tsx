import type { Metadata } from "next";
import { ResetOnLeave } from "@/components/reset-on-leave";
import { PageHeader } from "@/components/ui/page-header";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Novo produto" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Novo produto" />
      <ResetOnLeave>
        <ProductForm />
      </ResetOnLeave>
    </>
  );
}
