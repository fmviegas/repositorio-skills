"use client";

import { useCallback, useEffect, useState } from "react";

interface Answer<T> {
  load: () => Promise<T>;
  attempt: number;
  data?: T;
  error?: unknown;
}

export interface Loaded<T> {
  /** O último resultado. Continua aqui enquanto um novo carrega. */
  data?: T;
  error?: unknown;
  loading: boolean;
  reload: () => void;
}

/**
 * Carrega os dados de uma tela. `load` tem de ser a mesma função entre uma renderização e outra:
 * crie-a fora do componente ou com `useCallback`. Quando ela muda, os dados são carregados de novo.
 */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer<T>>();

  useEffect(() => {
    // Uma resposta atrasada, de um pedido que já não interessa, é ignorada.
    let active = true;
    load().then(
      (data) => active && setAnswer({ load, attempt, data }),
      (error: unknown) => active && setAnswer({ load, attempt, error }),
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  return {
    data: answer?.data,
    error: answer?.error,
    loading: answer?.load !== load || answer.attempt !== attempt,
    reload: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
