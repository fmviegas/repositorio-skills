import { SignedInShell } from "@/components/signed-in-shell";

/** Tudo em `src/app/(app)` aparece dentro do menu e pede login. O `(app)` não entra no endereço. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <SignedInShell>{children}</SignedInShell>;
}
