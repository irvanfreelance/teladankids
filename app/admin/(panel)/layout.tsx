export const instant = false;
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdmin } from "@/server/auth";
import { logout } from "@/server/auth/actions";
import { AdminShell } from "./admin-shell";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireAdmin();
  if (!session) redirect("/admin/login");
  return <AdminShell logoutAction={logout.bind(null, "/admin/login")}>{children}</AdminShell>;
}
