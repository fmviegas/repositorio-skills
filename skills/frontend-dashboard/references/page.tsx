import type { Metadata } from "next";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = {
  title: "Painel",
  description: "Os números do sistema",
};

export default function DashboardPage() {
  return <Dashboard />;
}
