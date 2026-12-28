import { AppShell } from "@/components/app-shell";

/** Tudo em `src/app/(app)` aparece dentro do menu. O `(app)` não entra no endereço. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
