import type { Metadata } from "next";
import { ResetOnLeave } from "@/components/reset-on-leave";
import { PageHeader } from "@/components/ui/page-header";
import { EditProduct } from "./edit-product";

export const metadata: Metadata = { title: "Editar produto" };

export default async function EditProductPage({
  params,
}: PageProps<"/produtos/[id]">) {
  const { id } = await params;
  return (
    <>
      <PageHeader title="Editar produto" />
      <ResetOnLeave>
        <EditProduct key={id} id={id} />
      </ResetOnLeave>
    </>
  );
}
