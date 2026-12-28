import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { EditUser } from "./edit-user";

export const metadata: Metadata = { title: "Editar usuário" };

export default async function EditUserPage({
  params,
}: PageProps<"/usuarios/[id]">) {
  const { id } = await params;
  return (
    <>
      <PageHeader title="Editar usuário" />
      <EditUser key={id} id={id} />
    </>
  );
}
