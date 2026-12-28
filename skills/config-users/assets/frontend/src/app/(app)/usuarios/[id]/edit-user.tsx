"use client";

import { useCallback } from "react";
import { LoadError } from "@/components/ui/load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { readErrors } from "@/lib/api-errors";
import { useLoad } from "@/lib/use-load";
import { getUser, USER_ERRORS } from "@/lib/users-api";
import { UserForm } from "../user-form";

export function EditUser({ id }: { id: string }) {
  const user = useLoad(useCallback(() => getUser(id), [id]));

  if (user.error) {
    return (
      <LoadError onRetry={user.reload} retrying={user.loading}>
        {readErrors(user.error, USER_ERRORS).form}
      </LoadError>
    );
  }
  if (!user.data) return <Skeleton className="h-96 max-w-xl" />;
  return <UserForm user={user.data} />;
}
