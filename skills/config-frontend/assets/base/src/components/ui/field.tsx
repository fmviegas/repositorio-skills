import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface FieldProps {
  label: string;
  /** Ajuda abaixo do campo. Some enquanto houver um erro. */
  hint?: string;
  error?: string;
}

export const CONTROL =
  "w-full rounded-md border border-input bg-surface px-3 py-2 disabled:opacity-60 aria-invalid:border-danger";

export function TextField({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"input"> & FieldProps) {
  const field = useField({ hint, error }, props.id);
  return (
    <Field label={label} hint={hint} error={error} id={field.id}>
      <input {...props} {...field} className={cn(CONTROL, className)} />
    </Field>
  );
}

export function TextareaField({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"textarea"> & FieldProps) {
  const field = useField({ hint, error }, props.id);
  return (
    <Field label={label} hint={hint} error={error} id={field.id}>
      <textarea
        rows={4}
        {...props}
        {...field}
        className={cn(CONTROL, className)}
      />
    </Field>
  );
}

/** No `FormData`, um campo marcado vale `"on"`; desmarcado, não aparece: use `data.has(name)`. */
export function CheckboxField({
  label,
  hint,
  error,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & FieldProps) {
  const field = useField({ hint, error }, props.id);
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <input
          type="checkbox"
          {...props}
          {...field}
          className={cn("mt-1 size-4 shrink-0 accent-primary", className)}
        />
        <label htmlFor={field.id} className="text-sm font-medium">
          {label}
        </label>
      </div>
      <Note id={field.id} hint={hint} error={error} />
    </div>
  );
}

/** As opções vão dentro, como `<option>`. */
export function SelectField({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"select"> & FieldProps) {
  const field = useField({ hint, error }, props.id);
  return (
    <Field label={label} hint={hint} error={error} id={field.id}>
      <select {...props} {...field} className={cn(CONTROL, className)} />
    </Field>
  );
}

/** Os ids e avisos que ligam o campo ao texto dele. Para criar outros campos, com `Field`. */
export function useField(
  { hint, error }: Omit<FieldProps, "label">,
  id?: string,
) {
  const generated = useId();
  const fieldId = id ?? generated;
  return {
    id: fieldId,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${fieldId}-note` : undefined,
  };
}

export function Field({
  label,
  hint,
  error,
  id,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      <Note id={id} hint={hint} error={error} />
    </div>
  );
}

function Note({ id, hint, error }: Omit<FieldProps, "label"> & { id: string }) {
  if (!error && !hint) return null;
  return (
    <p
      id={`${id}-note`}
      className={cn("text-sm", error ? "text-danger" : "text-muted-foreground")}
    >
      {error || hint}
    </p>
  );
}
