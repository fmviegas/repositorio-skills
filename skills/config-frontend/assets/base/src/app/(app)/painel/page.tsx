import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Painel",
  description: "A tela inicial do sistema",
};

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Painel" />
      <EmptyState
        title="Ainda não há nada por aqui"
        description="O resumo do sistema vai aparecer nesta tela."
      />
    </>
  );
}
