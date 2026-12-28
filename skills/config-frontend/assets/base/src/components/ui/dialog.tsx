"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

interface ModalProps {
  open: boolean;
  /** Chamado também com Esc e com um clique fora. */
  onClose: () => void;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

/** O `<dialog>` do navegador já prende o foco, fecha com Esc e devolve o foco ao fechar. */
export function Modal({
  open,
  onClose,
  className,
  children,
  ...aria
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      {...aria}
      onKeyDown={(event) => {
        // Num segundo Esc seguido, o navegador fecharia sem perguntar.
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
      onCancel={(event) => {
        // O gesto de voltar do Android. Quem fecha é o `open`: assim, a tela pode impedir no
        // meio de uma operação. O cancel de um <input type="file"> também passa por aqui.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // Se o navegador fechar por conta própria, a tela precisa saber.
        if (event.target === event.currentTarget && open) onClose();
      }}
      onMouseDown={(event) => {
        // O conteúdo cobre o diálogo inteiro: um clique no próprio <dialog> foi fora dele.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn("text-foreground backdrop:bg-black/50", className)}
    >
      {open && children}
    </dialog>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-border bg-surface"
    >
      <div className="p-6">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
    </Modal>
  );
}

/** Pergunta antes de algo que não tem volta. Em `confirmLabel`, diga a ação: "Excluir produto". */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  pending = false,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  /** Enquanto a operação roda, os botões travam e a janela não fecha. */
  pending?: boolean;
  error?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!pending) onClose();
      }}
      title={title}
    >
      <p className="text-muted-foreground">{description}</p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" disabled={pending} onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
