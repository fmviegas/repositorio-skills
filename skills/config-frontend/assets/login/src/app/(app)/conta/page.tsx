import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Account } from "./account";

export const metadata: Metadata = {
  title: "Minha conta",
  description: "Os dados da sua conta",
};

export default function AccountPage() {
  return (
    <div className="max-w-sm">
      <PageHeader title="Minha conta" />
      <Account />
    </div>
  );
}
