"use client";

import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * Recomeça o conteúdo sempre que a pessoa sai da tela. O Next guarda as telas visitadas, escondidas
 * e como estavam: sem isto, "Novo produto" reabriria com o que foi digitado da outra vez, e
 * "Editar", com os dados de antes. Use em volta de todo formulário de cadastro.
 */
export function ResetOnLeave({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
