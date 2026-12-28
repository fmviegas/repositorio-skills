"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { toast } from "@/lib/toast";
import { useSubmit } from "@/lib/use-submit";
import {
  createUser,
  ROLE_LABELS,
  updateUser,
  USER_ERRORS,
  type UserItem,
} from "@/lib/users-api";

/** O mesmo formulário para criar e, com `user`, para alterar. Quem valida é a API. */
export function UserForm({ user }: { user?: UserItem }) {
  const router = useRouter();
  const { errors, pending, onSubmit } = useSubmit(USER_ERRORS, async (data) => {
    const text = (name: string) => String(data.get(name) ?? "");
    const input = {
      name: text("name"),
      email: text("email"),
      role: text("role") as UserItem["role"],
    };
    const password = text("password");
    if (user) {
      // Em branco, a senha continua a mesma.
      await updateUser(user.id, { ...input, ...(password && { password }) });
    } else await createUser({ ...input, password });
    toast(user ? "Usuário alterado." : "Usuário criado.");
    router.push("/usuarios");
  });

  return (
    // method="post": se enviarem antes de o JavaScript carregar, a senha não vai para a URL.
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="max-w-xl space-y-5"
    >
      {errors.form && <Alert>{errors.form}</Alert>}
      <TextField
        label="Nome"
        name="name"
        defaultValue={user?.name}
        autoComplete="off"
        aria-required
        error={errors.fields.name}
      />
      <TextField
        label="E-mail"
        name="email"
        type="email"
        defaultValue={user?.email}
        autoComplete="off"
        aria-required
        error={errors.fields.email}
      />
      <TextField
        label={user ? "Nova senha" : "Senha"}
        name="password"
        type="password"
        autoComplete="new-password"
        aria-required={!user}
        hint={
          user
            ? "Deixe em branco para manter a atual. Uma senha nova encerra as sessões da pessoa."
            : "Pelo menos 8 caracteres, com maiúscula, minúscula, número e símbolo."
        }
        error={errors.fields.password}
      />
      <SelectField
        label="Perfil"
        name="role"
        defaultValue={user?.role ?? "user"}
        hint="Um administrador vê e altera todos os usuários."
        error={errors.fields.role}
      >
        {Object.entries(ROLE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/usuarios"
          className={buttonClass({ variant: "secondary" })}
        >
          Cancelar
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </form>
  );
}
