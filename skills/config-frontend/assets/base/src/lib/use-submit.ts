"use client";

import { useState, type SubmitEvent } from "react";
import { readErrors, type ErrorMessages, type Errors } from "./api-errors";

/**
 * O envio de um formulário: trava o botão, mostra os erros da API nos campos e leva o foco ao
 * primeiro. O `name` de cada campo é o nome dele na API. O que foi digitado não se perde.
 */
export function useSubmit<F extends string>(
  messages: ErrorMessages<F>,
  /** Envia os dados e leva para a próxima tela. */
  send: (data: FormData) => Promise<void>,
) {
  const [errors, setErrors] = useState<Errors<F>>({ fields: {} });
  const [pending, setPending] = useState(false);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setErrors({ fields: {} });
    setPending(true);
    try {
      await send(new FormData(form));
      // Deu certo: o botão continua travado enquanto a próxima tela abre.
    } catch (error) {
      const found = readErrors(error, messages);
      setErrors(found);
      setPending(false);
      [...form.querySelectorAll<HTMLElement>("[name]")]
        .find((el) => found.fields[el.getAttribute("name") as F])
        ?.focus();
    }
  }

  return { errors, pending, onSubmit };
}
