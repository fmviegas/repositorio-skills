"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getMe, logout, type User } from "@/lib/auth-api";
import { toFormErrors } from "@/lib/form-errors";
import { AppShell } from "./app-shell";
import { Alert } from "./ui/alert";
import { Button } from "./ui/button";

/**
 * Mostra as telas de dentro só para quem entrou, ou leva para o login. Isto é conforto, não
 * proteção: quem protege os dados é a API. Não ponha dados de ninguém no código da página.
 */
export function SignedInShell({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string>();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMe().then(
      (me) => {
        if (!active) return;
        if (me) setUser(me);
        else window.location.replace("/login");
      },
      (reason: unknown) => active && setError(toFormErrors(reason).form),
    );

    // Ao voltar, o navegador pode mostrar a página como estava, mesmo depois de sair.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  async function handleLogout() {
    setError(undefined);
    setLeaving(true);
    try {
      await logout();
      // Recarrega de propósito, para não sobrar nada desta conta na memória da página.
      window.location.replace("/login");
    } catch (reason) {
      setError(toFormErrors(reason).form);
      setLeaving(false);
    }
  }

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-sm px-6 py-16 font-sans">
        {error ? (
          <div className="space-y-4">
            <Alert>{error}</Alert>
            <Button onClick={() => window.location.reload()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <p role="status" className="text-muted-foreground">
            Carregando...
          </p>
        )}
      </main>
    );
  }

  return (
    <AppShell
      account={{
        name: user.name,
        role: user.role,
        href: "/conta",
        onLogout: handleLogout,
        leaving,
      }}
    >
      {error && (
        <div className="mb-6">
          <Alert>{error}</Alert>
        </div>
      )}
      {children}
    </AppShell>
  );
}
