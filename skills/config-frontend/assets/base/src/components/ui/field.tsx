import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FieldProps {
  label: string;
  /** Ajuda abaixo do campo. Some enquanto houver um erro. */
  hint?: string;
  error?: string;
}

const CONTROL =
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

function useField({ hint, error }: Omit<FieldProps, "label">, id?: string) {
  const generated = useId();
  const fieldId = id ?? generated;
  return {
    id: fieldId,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${fieldId}-note` : undefined,
  };
}

function Field({
  label,
  hint,
  error,
  id,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  const note = error || hint;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {note && (
        <p
          id={`${id}-note`}
          className={cn(
            "text-sm",
            error ? "text-danger" : "text-muted-foreground",
          )}
        >
          {note}
        </p>
      )}
    </div>
  );
}
