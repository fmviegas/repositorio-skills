import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { UserForm } from "../user-form";

export const metadata: Metadata = { title: "Novo usuário" };

export default function NewUserPage() {
  return (
    <>
      <PageHeader title="Novo usuário" />
      <UserForm />
    </>
  );
}
