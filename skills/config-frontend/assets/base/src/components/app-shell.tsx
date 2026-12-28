"use client";

import { LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { activeHref, NAVIGATION, visibleSections } from "@/lib/navigation";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";
import { Toaster } from "./ui/toaster";

const APP_NAME = "__APP_NAME__";

interface AppShellProps {
  /** Quem entrou. Sem isto, a barra não mostra a conta nem o botão de sair. */
  account?: {
    name: string;
    href: string;
    onLogout: () => void;
    leaving: boolean;
    /** O perfil, que decide os itens do menu. */
    role?: string;
  };
  children: ReactNode;
}

/** A moldura das telas de dentro: menu lateral, que no celular abre por um botão, e barra do topo. */
export function AppShell({ account, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="flex min-h-dvh flex-1 font-sans">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Ir para o conteúdo
      </a>

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r border-border bg-surface lg:block">
        <Brand />
        <Navigation role={account?.role} />
      </aside>

      <Modal
        open={menuOpen}
        onClose={closeMenu}
        aria-label="Menu"
        className="h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-surface font-sans"
      >
        <div className="min-h-full">
          <div className="flex items-center justify-between pr-2">
            <Brand onNavigate={closeMenu} />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fechar menu"
              onClick={closeMenu}
            >
              <X aria-hidden className="size-5" />
            </Button>
          </div>
          <Navigation role={account?.role} onNavigate={closeMenu} />
        </div>
      </Modal>

      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className={cn(
            "flex h-16 items-center gap-2 border-b border-border bg-surface px-4 sm:px-6",
            !account && "lg:hidden",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            aria-label="Abrir menu"
            className="-ml-2 lg:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <Menu aria-hidden className="size-5" />
          </Button>
          {account && (
            <>
              <Link
                href={account.href}
                className="ml-auto min-w-0 truncate rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                <span className="sr-only">Minha conta: </span>
                {account.name}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                disabled={account.leaving}
                onClick={account.onLogout}
              >
                <LogOut aria-hidden className="size-4" />
                {account.leaving ? "Saindo..." : "Sair"}
              </Button>
            </>
          )}
        </div>
        <main
          id="conteudo"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6"
        >
          {children}
        </main>
      </div>
      <Toaster />
    </div>
  );
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/painel"
      onClick={onNavigate}
      className="flex h-16 min-w-0 items-center px-6 font-semibold"
    >
      <span className="truncate">{APP_NAME}</span>
    </Link>
  );
}

function Navigation({
  role,
  onNavigate,
}: {
  role?: string;
  onNavigate?: () => void;
}) {
  const sections = visibleSections(NAVIGATION, role);
  const active = activeHref(usePathname(), sections);
  return (
    <nav aria-label="Principal" className="space-y-6 px-3 py-2">
      {sections.map((section, index) => (
        <div key={section.label ?? index}>
          {section.label && (
            <p className="mb-1 px-3 text-sm text-muted-foreground">
              {section.label}
            </p>
          )}
          <ul className="space-y-1">
            {section.items.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={href === active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 hover:bg-muted",
                    href === active && "bg-muted font-medium",
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
