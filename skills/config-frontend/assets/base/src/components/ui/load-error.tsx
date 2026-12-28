import type { ReactNode } from "react";
import { Alert } from "./alert";
import { Button } from "./button";

/** No lugar de um conteúdo que não carregou: o motivo e o botão para tentar de novo. */
export function LoadError({
  onRetry,
  retrying = false,
  children,
}: {
  onRetry: () => void;
  retrying?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <Alert>{children}</Alert>
      <Button variant="secondary" disabled={retrying} onClick={onRetry}>
        {retrying ? "Tentando..." : "Tentar de novo"}
      </Button>
    </div>
  );
}
