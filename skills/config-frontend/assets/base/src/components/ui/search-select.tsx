"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { filterOptions, type Option } from "@/lib/options";
import { CONTROL, Field, useField, type FieldProps } from "./field";

/** Com tantas opções na tela, pode haver outras que não couberam. */
const MANY = 20;

type Source =
  /** Uma lista curta, que a tela já tem. */
  | { options: readonly Option[]; search?: never }
  /** Uma lista longa: busca na API o que foi digitado. Vazio, traz as primeiras. */
  | { search: (text: string) => Promise<Option[]>; options?: never };

/**
 * Escolha com busca, para listas longas demais para um `SelectField`. No `FormData`, vale o `value`
 * da opção escolhida, ou "" se não houver. O que foi digitado e não é uma opção não é aceito.
 */
export function SearchSelectField({
  label,
  hint,
  error,
  name,
  options,
  search,
  defaultValue = null,
  onChange,
  placeholder = "Digite para buscar",
  disabled,
  "aria-required": required,
}: FieldProps &
  Source & {
    name: string;
    /** A opção já escolhida, com o texto dela: o campo não a procura. */
    defaultValue?: Option | null;
    onChange?: (option: Option | null) => void;
    placeholder?: string;
    disabled?: boolean;
    "aria-required"?: boolean;
  }) {
  const field = useField({ hint, error });
  const listId = `${field.id}-list`;
  const optionId = (index: number) => `${field.id}-option-${index}`;

  const [selected, setSelected] = useState<Option | null>(defaultValue);
  const [text, setText] = useState(defaultValue?.label ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [found, setFound] = useState<Option[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("ready");

  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSearch = useRef(0);

  function find(typed: string) {
    clearTimeout(timer.current);
    lastSearch.current += 1;
    const current = lastSearch.current;
    setOpen(true);
    setActive(-1);
    if (!search) {
      show(filterOptions(options, typed), typed);
      return;
    }
    setStatus("loading");
    timer.current = setTimeout(
      () => {
        search(typed.trim()).then(
          // Uma resposta atrasada, do que já não está digitado, é ignorada.
          (items) => current === lastSearch.current && show(items, typed),
          () => current === lastSearch.current && setStatus("failed"),
        );
      },
      // Espera a pessoa parar de digitar, para não fazer um pedido por letra.
      typed ? 250 : 0,
    );
  }

  function show(items: Option[], typed: string) {
    setFound(items);
    setStatus("ready");
    setActive(typed.trim() && items.length > 0 ? 0 : -1);
  }

  function close() {
    clearTimeout(timer.current);
    lastSearch.current += 1;
    setOpen(false);
    setActive(-1);
  }

  function choose(option: Option | null) {
    if (option?.value !== selected?.value) onChange?.(option);
    setSelected(option);
    setText(option?.label ?? "");
  }

  function handleType(typed: string) {
    // Apagar o texto é como se desfaz a escolha.
    if (typed === "") choose(null);
    else setText(typed);
    find(typed);
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Enquanto um acento é composto, as teclas são do teclado, e não da lista.
    if (event.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (!open) find("");
      else if (found.length > 0 && status === "ready") {
        const from = active === -1 && step === -1 ? 0 : active;
        const next = (from + step + found.length) % found.length;
        setActive(next);
        document
          .getElementById(optionId(next))
          ?.scrollIntoView({ block: "nearest" });
      }
    } else if (event.key === "Enter" && open) {
      // Com a lista aberta, o Enter escolhe; não envia o formulário.
      event.preventDefault();
      if (active >= 0) {
        choose(found[active]);
        close();
      }
    } else if (event.key === "Tab" && open && active >= 0) {
      choose(found[active]);
      close();
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setText(selected?.label ?? "");
      close();
    }
  }

  const message = !open
    ? ""
    : status === "loading"
      ? "Buscando..."
      : status === "failed"
        ? "Não foi possível buscar. Tente de novo."
        : found.length === 0
          ? "Nada encontrado."
          : found.length >= MANY
            ? "Se não estiver aqui, digite mais letras."
            : "";

  return (
    <Field label={label} hint={hint} error={error} id={field.id}>
      <div className="relative">
        {/* O que o formulário envia. Recebe o foco quando há um erro, e o passa para o campo. */}
        <input
          name={name}
          value={selected?.value ?? ""}
          disabled={disabled}
          readOnly
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          onFocus={() => input.current?.focus()}
        />
        <input
          ref={input}
          {...field}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          aria-required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          className={cn(CONTROL, "pr-9")}
          onChange={(event) => handleType(event.target.value)}
          onClick={() => {
            if (!open) find("");
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setText(selected?.label ?? "");
            close();
          }}
        />
        <ChevronsUpDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        {open && (
          <div
            // Sem isto, tocar na lista tiraria o foco do campo e a fecharia antes da escolha.
            onMouseDown={(event) => event.preventDefault()}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-lg"
          >
            <ul
              id={listId}
              role="listbox"
              aria-label={label}
              className={cn(status !== "ready" && "opacity-60")}
            >
              {status !== "failed" &&
                found.map((option, index) => (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={option.value === selected?.value}
                    onPointerMove={() => setActive(index)}
                    onClick={() => {
                      choose(option);
                      close();
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 px-3 py-2",
                      index === active && "bg-muted",
                    )}
                  >
                    <span className="min-w-0 break-words">{option.label}</span>
                    {option.value === selected?.value && (
                      <Check aria-hidden className="size-4 shrink-0" />
                    )}
                  </li>
                ))}
            </ul>
            {message && (
              <p
                aria-hidden
                className="px-3 py-2 text-sm text-muted-foreground"
              >
                {message}
              </p>
            )}
          </div>
        )}
        <span role="status" className="sr-only">
          {open && status === "ready" && found.length > 0
            ? `${found.length} ${found.length === 1 ? "opção" : "opções"}. ${message}`
            : message}
        </span>
      </div>
    </Field>
  );
}
