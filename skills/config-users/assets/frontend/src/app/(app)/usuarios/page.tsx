import type { Metadata } from "next";
import { UserList } from "./user-list";

export const metadata: Metadata = { title: "Usuários" };

export default function UsersPage() {
  return <UserList />;
}
