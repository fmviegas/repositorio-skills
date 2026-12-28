"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SearchForm } from "@/components/ui/search-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { readErrors } from "@/lib/api-errors";
import { toast } from "@/lib/toast";
import { usePage } from "@/lib/use-page";
import {
  listUsers,
  removeUser,
  ROLE_LABELS,
  USER_ERRORS,
  type UserItem,
} from "@/lib/users-api";

export function UserList() {
  const users = usePage(listUsers);
  const [removing, setRemoving] = useState<UserItem | null>(null);

  return (
    <>
      <PageHeader
        title="Usuários"
        description="Quem pode entrar no sistema."
        actions={
          <Link href="/usuarios/novo" className={buttonClass()}>
            <Plus aria-hidden className="size-4" />
            Novo usuário
          </Link>
        }
      />
      <SearchForm
        label="Buscar por nome ou e-mail"
        onSearch={users.setSearch}
      />
      {users.error ? (
        <LoadError onRetry={users.reload} retrying={users.loading}>
          {readErrors(users.error, USER_ERRORS).form}
        </LoadError>
      ) : !users.data ? (
        <Skeleton className="h-64" />
      ) : users.data.items.length === 0 ? (
        <EmptyState
          title="Nenhum usuário encontrado"
          description="Confira a busca ou crie um usuário novo."
        />
      ) : (
        <div aria-busy={users.loading}>
          <Table>
            <thead>
              <tr>
                <Th>Nome</Th>
                <Th>E-mail</Th>
                <Th>Perfil</Th>
                <Th>
                  <span className="sr-only">Ações</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {users.data.items.map((user) => (
                <tr key={user.id}>
                  <Td className="font-medium">{user.name}</Td>
                  <Td>{user.email}</Td>
                  <Td>
                    <Badge tone={user.role === "admin" ? "success" : "neutral"}>
                      {ROLE_LABELS[user.role]}
                    </Badge>
                  </Td>
                  <Td className="py-1">
                    <div className="flex justify-end">
                      <Link
                        href={`/usuarios/${user.id}`}
                        aria-label={`Editar ${user.name}`}
                        className={buttonClass({
                          variant: "ghost",
                          size: "icon",
                        })}
                      >
                        <Pencil aria-hidden className="size-4" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Excluir ${user.name}`}
                        onClick={() => setRemoving(user)}
                      >
                        <Trash2 aria-hidden className="size-4 text-danger" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination {...users.data} onPageChange={users.setPage} />
        </div>
      )}
      {removing && (
        <RemoveUserDialog
          user={removing}
          onClose={() => setRemoving(null)}
          onRemoved={users.reloadAfterRemoval}
        />
      )}
    </>
  );
}

function RemoveUserDialog({
  user,
  onClose,
  onRemoved,
}: {
  user: UserItem;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function handleConfirm() {
    setPending(true);
    setError(undefined);
    try {
      await removeUser(user.id);
      toast("Usuário excluído.");
      onRemoved();
      onClose();
    } catch (reason) {
      setError(readErrors(reason, USER_ERRORS).form);
      setPending(false);
    }
  }

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Excluir usuário"
      description={`${user.name} perde o acesso na hora. Não dá para desfazer.`}
      confirmLabel="Excluir usuário"
      pending={pending}
      error={error}
    />
  );
}
