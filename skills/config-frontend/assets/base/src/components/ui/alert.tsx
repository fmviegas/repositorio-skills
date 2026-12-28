import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Uma mensagem na página. A de erro é lida na hora pelos leitores de tela. */
export function Alert({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "success";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-md border border-current bg-surface px-3 py-2 text-sm",
        tone === "danger" ? "text-danger" : "text-success",
      )}
    >
      {children}
    </div>
  );
}
