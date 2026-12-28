"use client";

import { X } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  dismissToast,
  getToasts,
  subscribeToToasts,
  type Toast,
} from "@/lib/toast";
import { Button } from "./button";

const NONE: readonly Toast[] = [];

/** Onde os avisos de `toast()` aparecem. Já está no `AppShell`: não ponha outro na tela. */
export function Toaster() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts, () => NONE);
  return (
    // A região existe mesmo vazia: só assim os leitores de tela leem o que entra nela.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex flex-col items-end gap-2"
    >
      {toasts.map(({ id, text }) => (
        <div
          key={id}
          className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-md border border-border bg-surface py-1 pr-1 pl-4 text-sm shadow-lg"
        >
          <p className="min-w-0 break-words">{text}</p>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar aviso"
            onClick={() => dismissToast(id)}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
